import { describe, expect, test } from 'vitest';
import { EFFECT, PLACE, READINESS, START } from '../../src/data/balance';
import { PRACTICE } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { availableActions, choiceLog, decodeSave, dodgeSpec, encodeSave, newGame, reduce } from '../../src/core';
import { ABILITIES } from '../../src/core/game';
import { checksum } from '../../src/core/save';
import type { Action, GameEvent, GameState } from '../../src/core';
import { settled, v8Data } from './helpers';

const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    expect(result, JSON.stringify(a)).not.toBe(state);
    return settled(result);
  }, s);
const load = (raw: string) => {
  const result = decodeSave(raw);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
const next: Action = { type: 'next' };
const solve: Action = { type: 'battle', command: 'solve' };
const hit: Action = { type: 'dodge', hits: 9, shards: 5 };
const turn1 = (): GameState => ({ ...act(newGame(1), next), offer: null });
/** 1-1 기말 직전의 모의시험 */
const mock = (): GameState => act({ ...turn1(), items: ['book', 'homelab'], cheatsheets: [0], mental: 40 }, next, next, next, next);

test('1-1: turn1 → 중간 결과 → 박람회 → turn2 → 모의시험 → 기말 결과 → 성적 (D100)', () => {
  const mid = act(turn1(), next);
  expect(mid).toMatchObject({ phase: 'midterm', battle: null });
  expect(mid.courses.find((p) => p.readiness !== null)!.midterm).not.toBeNull();
  expect(availableActions(mid)).toEqual([next]);
  expect(act(mid, next).phase).toBe('clubFair');
  const s = mock();
  expect(s).toMatchObject({ phase: 'final', mockDone: false, battle: { practice: true, turn: 1 } });
});

describe('모의시험 (D101)', () => {
  test('1턴으로 끝나고, 피격은 피해가 없고, 탄은 65px/s', () => {
    const s = mock();
    expect(COURSES[s.battle!.course].id).toBe(PRACTICE.course);
    const dodging = act(s, solve);
    expect(dodgeSpec(dodging)).toMatchObject({ pattern: 'semicolonRain', bulletSpeed: 65, hitDamage: 0 });
    const { state, events } = reduce(dodging, hit);
    expect(state.battle).toBeNull();
    expect(events.map((e: GameEvent) => e.type)).toEqual(['practiceEnd']);
    expect(availableActions(state)).toEqual([next]);
  });

  test('건너뛰기는 명령·회피 어느 단계에서도 된다. 백지 제출은 없다', () => {
    const s = mock();
    expect(availableActions(s).map((a) => a.type)).toEqual(['battle', 'battle', 'skipPractice']);
    expect(reduce(s, { type: 'battle', command: 'giveUp' }).state).toBe(s);
    expect(act(act(s, solve), { type: 'skipPractice' }).battle).toBeNull();
  });

  test('치르든 건너뛰든 점수·멘탈·소지품·족보·기록·rng와 성적이 같다', () => {
    const s = mock();
    const skipped = act(s, { type: 'skipPractice' });
    const fought = act(s, { type: 'battle', command: 'plan' }, hit);
    expect(fought).toEqual(skipped);
    expect(skipped).toEqual({ ...s, battle: null, mockDone: true });
    expect(choiceLog(skipped)).toEqual(choiceLog(s));
    expect(act(fought, next).history).toEqual(act(skipped, next).history);
  });

  test('저장: 치르기 전이면 다시 열리고, 끝낸 뒤에는 열리지 않는다', () => {
    const s = mock();
    expect(load(encodeSave(s))).toEqual(s);
    const done = act(s, { type: 'skipPractice' });
    expect(load(encodeSave(done))).toEqual(done);
  });

  test('저장 버전 4의 1-1 판도 이어진다 (D100)', () => {
    const s = act(turn1(), next, next);
    const data = v8Data(s);
    delete data.md;
  data.cu = data.cu.map((row: unknown[]) => row.slice(0, 7)); // 8번째(재수강)는 버전 6부터
    const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const loaded = load(`4.${checksum(`cbnu-simul4.${body}`)}.${body}`);
    expect(loaded).toEqual(s);
    expect(act(loaded, next, next).battle?.practice).toBe(true);
  });
});

describe('공부 선택지 (D107)', () => {
  test('짧은 복습: 1AP, 고른 과목만 +10, 능력치·멘탈 없음, 기록에 남는다', () => {
    const s = turn1();
    const target = s.courses.find((p) => p.readiness !== null)!;
    target.readiness = 40;
    const after = act(s, { type: 'review', course: target.course });
    expect(after.courses.find((p) => p.course === target.course)!.readiness).toBe(40 + EFFECT.review.readiness);
    expect(after).toMatchObject({ ap: s.ap - 1, mental: s.mental, abilities: s.abilities });
    expect(choiceLog(after)[0].choices).toEqual([{ type: 'review', course: target.course }]);
    expect(load(encodeSave(after))).toEqual(after);
  });

  test('시작 능력치의 합은 고정이고 배분만 다르다', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      const s = newGame(seed);
      const sum = ABILITIES.reduce((a, id) => a + s.abilities[id], 0);
      expect(sum).toBe(START.abilitySum + 2); // 성향 보너스 +1 두 개
      for (const id of ABILITIES) expect(s.abilities[id]).toBeGreaterThanOrEqual(START.abilityMin);
      for (const id of ABILITIES) expect(s.abilities[id]).toBeLessThanOrEqual(START.abilityMax + 1);
      seen.add(ABILITIES.map((id) => s.abilities[id]).join());
    }
    expect(seen.size).toBeGreaterThan(250);
  });
});

test('문턱을 넘은 준비도는 덜 오른다. 2학년부터의 문턱은 D114', () => {
  const study = (semester: number, readiness: number) => {
    const s = turn1();
    s.semester = semester;
    const target = s.courses.find((p) => p.readiness !== null)!;
    target.readiness = readiness;
    return act(s, { type: 'review', course: target.course }).courses.find((p) => p.course === target.course)!.readiness;
  };
  const { from, rate } = READINESS.soft[0];
  const { readiness } = EFFECT.review;
  expect(study(0, from - 4)).toBeCloseTo(from + (readiness - 4) * rate);
  expect(study(0, from + 2)).toBeCloseTo(from + 2 + readiness * rate);
  const later = READINESS.soft[2];
  expect(study(2, 90)).toBeCloseTo(90 + readiness * later.rate);
});

test('도서관 공부는 2-1부터 문턱 위에서도 더 오른다. 1학년은 장소와 상관없다', () => {
  const study = (semester: number) => {
    const s = turn1();
    s.semester = semester;
    const target = s.courses.find((p) => p.readiness !== null)!;
    target.readiness = 80;
    const after = act(s, { type: 'focusStudy', course: target.course, place: 'library' });
    return after.courses.find((p) => p.course === target.course)!.readiness!;
  };
  const over = (rate: number) => 80 + EFFECT.focusStudy.main * rate;
  expect(study(0)).toBeCloseTo(over(READINESS.soft[0].rate));
  expect(study(1)).toBeCloseTo(over(READINESS.soft[1].rate));
  expect(study(2)).toBeCloseTo(over(PLACE.library.softRate));
});
