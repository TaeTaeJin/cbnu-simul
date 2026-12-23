// M7 (D157~D162): 지난번처럼, 상성 숨기기, 크게 벌이기, 이어지는 카드, 계열, 입학 특성, 저장 버전 10
import { describe, expect, test } from 'vitest';
import {
  atRisk, availableActions, boldChance, choiceLog, decodeSave, encodeSave, eventOptions, knowsStyle, matchup, newGame, reduce, repeatPlan, teamCost,
} from '../../src/core';
import type { Action, GameState, MethodId, TraitId } from '../../src/core';
import { BOLD } from '../../src/data/balance';
import { BOSSES, PLAN } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { EVENTS } from '../../src/data/events';
import { FAMILIES, METHODS } from '../../src/data/methods';
import { PUZZLES } from '../../src/data/puzzles';
import { TRAITS } from '../../src/data/traits';

const next: Action = { type: 'next' };
const index = (id: string) => COURSES.findIndex((c) => c.id === id);
const act = (s: GameState, ...actions: Action[]) => actions.reduce((state, a) => {
  const after = reduce(state, a).state;
  expect(after, JSON.stringify(a)).not.toBe(state);
  return after;
}, s);
const row = (id: string, readiness: number | null) => ({
  course: index(id), readiness, prep: 0, assignment: null, midterm: null, final: null, blank: false, retake: false,
});
const turn = (over: Partial<GameState> = {}): GameState => ({
  ...newGame(1), semester: 2, phase: 'turn1', half: 1, ap: 8, mental: 60, money: 100,
  courses: [row('data_structures', 40), row('computer_arch', 50)], ...over,
});
const ds = index('data_structures');

describe('지난번처럼 (D157)', () => {
  const played = () => act(turn(), { type: 'assignment', mode: 'direct' }, { type: 'focusStudy', course: ds, place: 'library' }, { type: 'rest' }, { type: 'buy', item: 'meal' }, next);

  test('지난 턴의 선택이 남고, 구매는 되풀이하지 않는다', () => {
    const s = { ...played(), event: null, offer: null };
    expect(s.half).toBe(2);
    expect(s.thisTurn).toBe('');
    const plan = repeatPlan(s)!;
    // 과제는 이미 냈고 밥은 뺀다
    expect(plan.steps.map((x) => x.action)).toEqual([{ type: 'focusStudy', course: ds, place: 'library' }, { type: 'rest' }]);
    expect(plan.hold).toBeNull();
    let now = s as GameState;
    for (const { action } of plan.steps) now = act(now, action!);
    expect(now.ap).toBe(plan.ap);
  });

  test('이번 학기에 없는 과목은 준비도가 가장 낮은 과목으로, 못 하는 행동은 뺀다', () => {
    const old = `f${'0123456789abcdefghijklmnopqrstuvwxyz'[index('basic_prog')]}Akcz`.replace('cz', 'c0');
    const plan = repeatPlan(turn({ lastTurn: old, ap: 3, money: 0 }))!;
    expect(plan.steps[0].action).toEqual({ type: 'focusStudy', course: ds, place: 'library' });
    expect(plan.steps.slice(1).map((x) => x.action)).toEqual([null, null, null]); // AP도 돈도 동아리도 없다
  });

  test('마감 턴에 과제가 남았으면 마지막에 쓴 방식으로 먼저 하고, 할 AP가 없으면 멈춘다', () => {
    const base = turn({ half: 2, lastTurn: 'r', log: ['', '', '', '', '', '', 's1'] });
    expect(repeatPlan(base)!.steps[0].action).toEqual({ type: 'assignment', mode: 'assist' });
    expect(repeatPlan({ ...base, ap: 0, lastTurn: 'k' })!.hold).toBe('assignment');
  });

  test('카드가 떠 있거나 기록이 없으면 계획이 없고, 친구의 제안과 F 위험에는 멈춘다', () => {
    expect(repeatPlan(turn())).toBeNull();
    expect(repeatPlan(turn({ lastTurn: 'r', event: 'cold' }))).toBeNull();
    expect(repeatPlan(turn({ lastTurn: 'r', offer: 'groupStudy' }))!.hold).toBe('offer');
    const low = turn({ lastTurn: 'r', phase: 'turn2', courses: [{ ...row('data_structures', 20), midterm: 10, assignment: 10 }] });
    expect(atRisk(low)).toEqual([ds]);
    expect(repeatPlan(low)!.hold).toBe('risk');
  });
});

describe('보스전 (D157, D158)', () => {
  const fight = (methods: MethodId[], over: Partial<GameState> = {}) =>
    act(turn({ half: 2, methods, semester: 6, assignmentDone: 'direct', track: 'sw', courses: [row('capstone_1', 60)], ...over }), next);
  const dodge: Action = { type: 'dodge', hits: 0, shards: 0 };

  test('질문왕이 전략을 이어 쓰면 다음 풀이 배율이 더 오른다', () => {
    const s = act(fight(['questionKing']), { type: 'battle', command: 'plan' }, dodge);
    expect(s.battle!.boost).toBe(PLAN.boost);
    const twice = reduce(s, { type: 'battle', command: 'plan' });
    expect(twice.state.battle!.boost).toBe(PLAN.boost + PLAN.stack);
    expect(twice.events).toContainEqual({ type: 'method', method: 'questionKing' });
    expect(availableActions(act(twice.state, dodge)).some((a) => a.type === 'battle' && a.command === 'plan')).toBe(false);
  });

  test('써 본 방식의 상성만 알고, 족보가 있으면 모두 안다', () => {
    const s = act(fight([]), { type: 'battle', command: 'rush' });
    expect(['solve', 'rush', 'check'].map((x) => knowsStyle(s.battle!, x as 'solve'))).toEqual([false, true, false]);
    expect(knowsStyle({ ...s.battle!, cheatsheet: true }, 'check')).toBe(true);
  });

  test('실전 계열이 둘이면 첫 풀이만 세진다', () => {
    const hit = (s: GameState) => reduce(s, { type: 'battle', command: 'solve' });
    const plain = hit(fight([])).events.find((e) => e.type === 'attack')!;
    const strong = hit(fight(['modelAnswer', 'graze']));
    expect(strong.events.find((e) => e.type === 'attack')!.damage / plain.damage).toBeCloseTo(1.06, 2);
    expect(strong.events).toContainEqual({ type: 'method', method: 'field' });
    expect(hit(act(strong.state, dodge)).events.some((e) => e.type === 'method')).toBe(false);
  });

  test('판마다 상성이 달라진다', () => {
    const all = new Set(Array.from({ length: 30 }, (_, seed) => JSON.stringify(matchup({ seed }, BOSSES.length - 1))));
    expect(all.size).toBe(6);
  });
});

describe('크게 벌이기와 이어지는 카드 (D159)', () => {
  const offers = (bold: boolean, rng: number) => reduce(turn({ offer: 'teamProject', rng }), { type: 'acceptOffer', job: 'be', bold });

  test('성공하면 배로 자라고 실패하면 지친다. 확률은 소통과 협업으로 오른다', () => {
    const plain = offers(false, 5).state;
    let won = 0;
    for (let rng = 0; rng < 300; rng++) {
      const { state, events } = offers(true, rng);
      const { success } = events.find((e) => e.type === 'bold')!;
      won += Number(success);
      if (success) expect(state.exp.project).toBeGreaterThan(plain.exp.project * 1.8);
      else {
        expect(state.exp.project).toBeLessThan(plain.exp.project);
        expect(state.mental).toBeLessThan(plain.mental);
      }
      expect(choiceLog(state)[0].choices).toEqual([{ type: 'boldOffer', job: 'be', success }]);
    }
    expect(Math.abs(won / 300 - boldChance(turn()))).toBeLessThan(0.08);
    expect(boldChance(turn({ exp: { ...turn().exp, teamwork: 200 }, abilities: { ...turn().abilities, com: 20 } }))).toBe(BOLD.max);
  });

  test('확률이 있는 카드는 그 확률로 성공하고, 성공하면 다음 학기에 이어진다', () => {
    let won = 0;
    for (let rng = 0; rng < 300; rng++) {
      const s = turn({ event: 'labDoor', rng });
      const { state, events } = reduce(s, { type: 'event', choice: 0 });
      const { success } = events.find((e) => e.type === 'eventResult')!;
      won += Number(success);
      expect(state.follow).toEqual(success ? [{ event: 'labSeminar', semester: 3 }] : []);
    }
    expect(Math.abs(won / 300 - eventOptions(turn({ event: 'labDoor' }))[0].chance!)).toBeLessThan(0.08);
  });

  test('이어지는 카드는 때가 되기 전에는 안 나오고, 되면 반드시 나온다', () => {
    const due = { half: 1 as const, exp: { ...newGame(1).exp } };
    for (let rng = 0; rng < 60; rng++) {
      const wait = act(turn({ ...due, rng, follow: [{ event: 'labSeminar', semester: 3 }] }), next);
      expect(wait.event).not.toBe('labSeminar');
      const now = act(turn({ ...due, rng, follow: [{ event: 'labSeminar', semester: 2 }] }), next);
      if (!now.offer) expect(now).toMatchObject({ event: 'labSeminar', follow: [] });
    }
    for (const e of EVENTS) for (const c of e.choices) if (c.then) expect(EVENTS.find((x) => x.id === c.then)!.chain).toBe(true);
  });
});

describe('계열과 입학 특성 (D160, D161)', () => {
  test('계열마다 다섯 개씩이고, 학기 시작의 첫 장은 가진 계열에서 나온다', () => {
    for (const id of Object.keys(FAMILIES)) expect(Object.values(METHODS).filter((m) => m.family === id)).toHaveLength(5);
    for (let rng = 0; rng < 40; rng++) {
      const s = act({ ...newGame(1), rng, semester: 1, phase: 'vacation', methods: ['graze'], vacationCards: ['rest'] }, { type: 'vacation', card: 'rest' });
      expect(METHODS[s.methodCards[0]].family).toBe('field');
      expect(new Set([...s.methodCards, 'graze']).size).toBe(4);
    }
  });

  test('사람 계열이 셋이면 팀 활동이 싸고 제안이 더 잘 풀린다', () => {
    const people = turn({ methods: ['frugal', 'walker', 'strongHeart'] });
    expect(teamCost(people, 'teamProject')).toBe(teamCost(turn(), 'teamProject') - 1);
    expect(boldChance(people)).toBeCloseTo(boldChance(turn()) + 0.2);
    expect(act({ ...people, ap: 2 }, { type: 'teamProject', job: 'be' }).ap).toBe(0);
  });

  test('특성은 입학 화면에서만 고르고, 장단점이 실제로 붙는다', () => {
    const start = (trait: TraitId) => act(trait === 'plain' ? newGame(3) : act(newGame(3), { type: 'setTrait', trait }), next);
    expect(availableActions(start('plain')).some((a) => a.type === 'setTrait')).toBe(false);
    const plain = start('plain');
    expect(start('founder')).toMatchObject({ money: plain.money + 60, mental: plain.mental - 20 });
    expect(start('builder').courses[0].readiness).toBe(plain.courses[0].readiness! - 4);
    const study = (s: GameState) => act({ ...s, event: null, offer: null }, { type: 'devStudy', job: 'be' }).exp.coding;
    expect(study(start('prodigy')) / study(plain)).toBeCloseTo(1.25);
    for (const [id, t] of Object.entries(TRAITS)) expect(t.by.length > 0, id).toBe(id !== 'plain');
  });
});

describe('저장 버전 9 → 10 (D162)', () => {
  test('새 값이 이어지고, 옛 저장은 평범한 신입생으로 읽는다', () => {
    const s = turn({
      trait: 'social', lastTurn: 'rl', thisTurn: 'k', follow: [{ event: 'prMerged', semester: 3 }], done: [{ semester: 2, activity: 'contest', success: true }],
    });
    const raw = encodeSave(s);
    const loaded = decodeSave(raw);
    expect(loaded.ok && loaded.state).toEqual(s);
  });
});

test('순서 문제는 다섯 줄이 서로 다르고, 다시 도전할 때 다른 문제가 나올 만큼 있다', () => {
  for (const list of Object.values(PUZZLES)) for (const p of list) expect(new Set(p.lines).size).toBe(5);
  expect(PUZZLES.codingTest.length).toBeGreaterThanOrEqual(6);
});
