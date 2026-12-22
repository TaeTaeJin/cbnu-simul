import { describe, expect, test } from 'vitest';
import { ACTIVITIES } from '../../src/data/activities';
import { AP } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { METHODS } from '../../src/data/methods';
import { activityBlock, availableActions, decodeSave, encodeSave, newGame, reduce, reservedAp } from '../../src/core';
import type { Action, GameEvent, GameState } from '../../src/core';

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
const next: Action = { type: 'next' };
/** 2-1 성적 뒤 방학을 지나 2-2 학기 시작 */
function semesterStart(overrides: Partial<GameState> = {}): GameState {
  let s: GameState = { ...newGame(1), semester: 2, phase: 'vacation', vacationCards: ['rest', 'work'], ...overrides };
  while (s.phase === 'vacation') s = act(s, availableActions(s).find((a) => a.type === 'vacation')!);
  return s;
}
const turn = (overrides: Partial<GameState>): GameState =>
  ({ ...newGame(1), semester: 2, phase: 'turn1', ap: 7, ...overrides });
const finishBattle = (s: GameState) => {
  const events: GameEvent[] = [];
  while (s.battle) {
    const result = reduce(s, s.battle.step === 'command' ? { type: 'battle', command: 'solve' } : { type: 'dodge', hits: 0, shards: 0 });
    events.push(...result.events);
    s = result.state;
  }
  return { s, events };
};

describe('공부법 (D111)', () => {
  test('학기 시작에 3장 중 1장을 고르고, 고르기 전에는 넘어가지 않는다', () => {
    const s = semesterStart();
    expect(new Set(s.methodCards).size).toBe(3);
    expect(reduce(s, next).state).toBe(s);
    const picked = act(s, { type: 'pickMethod', method: s.methodCards[0] });
    expect(picked).toMatchObject({ methods: [s.methodCards[0]], methodCards: [] });
    expect(load(encodeSave(picked))).toEqual(picked);
    act(picked, next);
  });

  test('이미 가진 것은 다시 나오지 않고, 12종 이상이다', () => {
    const methods = Object.keys(METHODS) as GameState['methods'];
    expect(methods.length).toBeGreaterThanOrEqual(12);
    const s = semesterStart({ methods: methods.slice(0, -2) });
    expect(s.methodCards).toHaveLength(2);
    expect(s.methodCards.every((id) => methods.slice(-2).includes(id))).toBe(true);
  });
});

describe('대외활동 (D25)', () => {
  test('학기 시작에 공고 1장, 인맥 40이면 2장. 조건이 모자라면 참여할 수 없다', () => {
    expect(semesterStart().postings).toHaveLength(1);
    const many = semesterStart({ exp: { ...newGame(1).exp, network: 50 } });
    expect(many.postings).toHaveLength(2);
    expect(activityBlock({ ...newGame(1), semester: 5 }, 'intern')).not.toBeNull();
  });

  test('선점 AP는 턴 시작에 빠지고 0 아래로 가지 않는다', () => {
    let s = turn({ activities: [{ id: 'openSource', turns: 3 }] });
    s = act(s, next); // 중간
    while (s.battle) s = finishBattle(s).s;
    s = act(s, next);
    expect(s.phase).toBe('turn2');
    expect(reservedAp(s)).toBe(ACTIVITIES.openSource.ap);
    expect(s.ap).toBeLessThanOrEqual(AP.max - ACTIVITIES.openSource.ap);
    expect(s.activities[0].turns).toBe(2);
    expect(load(encodeSave(s))).toEqual(s);
  });

  test('다 한 활동은 판정한다', () => {
    const s = turn({ activities: [{ id: 'academic', turns: 1 }] });
    const { state, events } = reduce(s, next);
    expect(state.activities).toEqual([]);
    expect(events.find((e) => e.type === 'activityEnd')).toMatchObject({ activity: 'academic' });
  });

  test.each(['hackathon', 'contest'] as const)('%s는 마지막 턴에 선택 보스전이 열리고, 저장해도 다시 열린다', (id) => {
    const s = act(turn({ activities: [{ id, turns: 1 }] }), next);
    expect(s.phase).toBe('turn1');
    expect(BOSSES[s.battle!.boss].event).toBe(id);
    expect(load(encodeSave(s))).toEqual(s);
    const done = finishBattle(s);
    expect(done.s.activities).toEqual([]);
    expect(done.events.find((e) => e.type === 'activityEnd')).toMatchObject({ activity: id });
    expect(act(done.s, next).phase).toBe('midterm');
  });
});
