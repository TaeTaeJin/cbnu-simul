import { describe, expect, test } from 'vitest';
import { AP, MOOD_STAGES, VACATION, WINTER_BONUS } from '../../src/data/balance';
import {
  availableActions, choiceLog, decodeSave, earnedCredits, efficiency, encodeSave, GRADUATION_CREDITS, moodStage,
  newGame, reduce, vacationBlock, vacationPicksLeft,
} from '../../src/core';
import { checksum } from '../../src/core/save';
import { COURSES } from '../../src/data/courses';
import type { Action, GameState, VacationId } from '../../src/core';

const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    expect(result, JSON.stringify(a)).not.toBe(state);
    return result.event ? { ...result, event: null } : result; // 랜덤 카드는 치우고 간다
  }, s);
const load = (raw: string) => {
  const result = decodeSave(raw);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
const turn1 = (overrides: Partial<GameState> = {}): GameState =>
  ({ ...act(newGame(1), { type: 'next' }), offer: null, ...overrides });
const vacation = (semester: number, cards: VacationId[], overrides: Partial<GameState> = {}): GameState => ({
  ...newGame(1), semester, phase: 'vacation', vacationCards: cards, jobTrait: 'be', fatigue: 30, mental: 50, money: 100,
  ...overrides,
});
const pick = (card: VacationId): Action => ({ type: 'vacation', card });

describe('AP (D88)', () => {
  const start = (sta: number, fatigue = 0, mental = 70) => {
    const s = turn1({ phase: 'clubFair', fatigue, mental });
    s.abilities.sta = sta;
    return act(s, { type: 'next' }).ap;
  };
  test('clamp(7 + 체력/4, 7, 11), 피로를 빼도 5 이상', () => {
    expect([start(3), start(4), start(16), start(20)]).toEqual([AP.base, 8, 11, AP.max]);
    expect(start(3, 90)).toBe(AP.floor);
  });
  test('최상이면 턴 시작에 AP +1. 컨디션 좋음은 그대로', () => {
    expect([start(8, 0, 89), start(8, 0, 90)]).toEqual([9, 10]);
  });
});

describe('컨디션 보상 (D89)', () => {
  test('75 이상 ×1.1, 90 이상 ×1.15', () => {
    const at = (mental: number) => [moodStage(turn1({ mental }))?.id ?? null, efficiency(turn1({ mental }))];
    expect(at(74)).toEqual([null, 1]);
    expect(at(75)).toEqual(['good', MOOD_STAGES[0].efficiency]);
    expect(at(90)).toEqual(['best', MOOD_STAGES[1].efficiency]);
  });
  test('피로 효율과 곱하고, 성장에 지금 멘탈이 적용된다', () => {
    expect(efficiency(turn1({ mental: 80, fatigue: 40 }))).toBeCloseTo(0.9 * 1.1);
    const gain = (mental: number) => act(turn1({ mental }), { type: 'project', job: 'be' }).jobTags.be;
    expect(gain(90)).toBeCloseTo(gain(70) * 1.15);
  });
});

describe('방학 (D90)', () => {
  test('여름은 2장, 겨울은 1장. 같은 카드는 한 번', () => {
    const summer = vacation(0, ['rest', 'work', 'project', 'paper', 'volunteer']);
    expect(vacationPicksLeft(summer)).toBe(2);
    const one = act(summer, pick('work'));
    expect(one).toMatchObject({ phase: 'vacation', semester: 0, vacationPicked: ['work'], money: 140 });
    expect(vacationBlock(one, 'work')).toBe('picked');
    expect(reduce(one, pick('work')).state).toBe(one);
    expect(act(one, pick('rest'))).toMatchObject({ semester: 1, vacationCards: [], vacationPicked: [] });
    const winter = vacation(1, ['work', 'rest']);
    expect(vacationPicksLeft(winter)).toBe(1);
    expect(act(winter, pick('work')).semester).toBe(2);
  });

  test('고를 때마다 금전과 조건을 다시 본다. 모자라면 고른 만큼으로 끝난다', () => {
    const s = vacation(0, ['travel', 'cert', 'opensource'], { money: 40 });
    expect(vacationBlock(s, 'opensource')).toBe('coding');
    expect(act(s, pick('travel'))).toMatchObject({ semester: 1, money: 0 }); // cert는 돈, opensource는 코딩 미달
    // 첫 장으로 코딩 조건을 채우면 두 번째로 고를 수 있다
    const coder = vacation(0, ['cert', 'opensource'], { exp: { ...newGame(1).exp, coding: 15 } });
    const after = act(coder, pick('cert'));
    expect(vacationBlock(after, 'opensource')).toBeNull();
    expect(act(after, pick('opensource')).semester).toBe(1);
    const poor = vacation(0, ['travel', 'bootcamp'], { money: 1 });
    expect(vacationBlock(poor, 'travel')).toBe('money');
    expect(availableActions(poor)).toEqual([{ type: 'next' }]);
    expect(act(poor, { type: 'next' }).semester).toBe(1);
  });

  test('모든 카드의 겨울 값은 여름의 2/3 이하이고 적용된다', () => {
    for (const card of Object.keys(VACATION) as VacationId[]) {
      const s = vacation(1, [card], { exp: { ...newGame(1).exp, coding: 30 } });
      expect(act(s, pick(card)).semester).toBe(2);
    }
    for (const card of ['hackathon', 'networking', 'opensource', 'contest', 'cert', 'travel', 'volunteer', 'paper'] as const) {
      const { summer, winter } = VACATION[card];
      for (const [key, value] of Object.entries(summer)) {
        if (typeof value !== 'number') continue;
        const ability = ['lrn', 'com', 'soc', 'cre', 'foc'].includes(key);
        expect(winter[key as keyof typeof winter], `${card}.${key}`).toBe(ability ? value : Math.round((value * 2) / 3));
      }
    }
    expect(WINTER_BONUS).toEqual({ mental: 10, fatigue: -10 });
  });

  test('확률 보상은 정해진 비율로 나온다', () => {
    let wins = 0;
    for (let rng = 0; rng < 2000; rng++) {
      const { state, events } = reduce(vacation(0, ['hackathon'], { rng }), pick('hackathon'));
      const won = events.some((e) => e.type === 'award');
      expect(state.money).toBe(won ? 130 : 100);
      if (won) wins++;
    }
    expect(wins / 2000).toBeCloseTo(0.4, 1);
  });

  test('첫 장을 고르고 저장했다 불러와도 이어진다', () => {
    const one = act(vacation(0, ['work', 'rest', 'paper']), pick('work'));
    const loaded = load(encodeSave(one));
    expect(loaded).toEqual(one);
    expect(act(loaded, pick('paper'))).toEqual(act(one, pick('paper')));
  });
});

describe('선택 기록 (D91)', () => {
  test('행동 턴과 방학의 선택만 종류와 대상으로 남는다', () => {
    let s = turn1({ money: 100, offer: 'groupStudy' });
    s.clubs.central = 'hobby';
    const actions: Action[] = [
      { type: 'focusStudy', course: s.courses[0].course, place: 'clubRoom' },
      { type: 'buy', item: 'lecture', job: 'ai' },
      { type: 'buy', item: 'book' },
      { type: 'acceptOffer', course: s.courses[0].course },
      { type: 'clubActivity', slot: 'central' },
      { type: 'assignment', mode: 'delegate' },
      { type: 'caffeine' },
    ];
    s = act(s, ...actions);
    expect(choiceLog(s)).toEqual([{
      semester: 0,
      slot: 'turn1',
      choices: actions.map((a) => (a.type === 'clubActivity' ? { type: 'clubActivity', club: 'hobby' } : a)),
    }]);
    const before = s.log;
    expect(act(s, { type: 'next' }).log).toEqual(before); // next는 남지 않는다
    expect(load(encodeSave(s))).toEqual(s);

    const v = act(vacation(2, ['work', 'rest']), pick('rest'), pick('work'));
    expect(choiceLog(v)).toEqual([{ semester: 2, slot: 'vacation', choices: [pick('rest'), pick('work')] }]);
  });
});

test('이수 학점은 F를 빼고 같은 과목은 한 번 센다 (D98)', () => {
  const credits = (i: number) => COURSES[i].credits;
  expect(earnedCredits([
    { course: 0, score: 90, retake: false },
    { course: 1, score: null, retake: false },
    { course: 2, score: 49, retake: false },
    { course: 3, score: 40, retake: false },
    { course: 3, score: 70, retake: true },
  ])).toBe(credits(0) + credits(1) + credits(3));
  expect(GRADUATION_CREDITS).toBe(130);
});

test('저장 버전 3 → 5: 기록과 고른 카드 없이 이어진다. 방학 후보 3장은 그대로', () => {
  // 버전 3은 vp와 lg가 없다
  const s = vacation(0, ['work', 'rest', 'books']);
  const data = JSON.parse(atob(encodeSave(s).split('.')[2].replace(/-/g, '+').replace(/_/g, '/')));
  delete data.vp;
  delete data.lg;
  delete data.md;
  data.cu = data.cu.map((row: unknown[]) => row.slice(0, 7)); // 8번째(재수강)는 버전 6부터
  const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const loaded = load(`3.${checksum(`cbnu-simul3.${body}`)}.${body}`);
  expect(loaded).toEqual(s);
  expect(vacationPicksLeft(loaded)).toBe(2);
});
