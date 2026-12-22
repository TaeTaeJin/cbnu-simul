import { describe, expect, test } from 'vitest';
import { SPECIAL_CARDS, VACATION } from '../../src/data/balance';
import { availableActions, decodeSave, encodeSave, newGame, reduce } from '../../src/core';
import type { Action, GameState, VacationId } from '../../src/core';

const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    expect(result, JSON.stringify(a)).not.toBe(state);
    return result.event ? { ...result, event: null } : result; // 랜덤 카드는 치우고 간다
  }, s);

/** 고정값을 준 방학 상태 */
const vacation = (semester: number, cards: VacationId[], overrides: Partial<GameState> = {}): GameState => ({
  ...newGame(1),
  semester,
  phase: 'vacation',
  vacationCards: cards,
  jobTrait: 'be',
  fatigue: 50,
  mental: 50,
  money: 100,
  ...overrides,
});
const take = (s: GameState, card: VacationId) => act(s, { type: 'vacation', card });

describe('성별 (D74)', () => {
  test('create에서만 고르고 규칙에는 영향이 없다', () => {
    const s = newGame(3);
    const f = act(s, { type: 'setGender', gender: 'f' });
    expect(f).toEqual({ ...s, gender: 'f' });
    const started = act(f, { type: 'next' });
    expect(started).toEqual({ ...act(s, { type: 'next' }), gender: 'f' });
    expect(reduce(started, { type: 'setGender', gender: 'm' }).state).toBe(started);
  });
});

describe('방학 (D79, D90)', () => {
  test('성적 뒤에 서로 다른 5장을 뽑고, 고를 수 있는 카드가 항상 있다', () => {
    const seen = new Set<VacationId>();
    for (let rng = 0; rng < 800; rng++) {
      const s = act({ ...newGame(1), rng, phase: 'grades', money: 0 }, { type: 'next' });
      expect(s.phase).toBe('vacation');
      expect(new Set(s.vacationCards).size).toBe(5);
      expect(availableActions(s).length).toBeGreaterThan(0);
      s.vacationCards.forEach((c) => seen.add(c));
    }
    expect([...seen].sort()).toEqual(Object.keys(VACATION).filter((id) => !SPECIAL_CARDS.includes(id as VacationId)).sort());
  });

  test('카드를 골라야 다음 학기로 간다. 돈이 모자라거나 후보에 없는 카드는 거부', () => {
    const s = vacation(0, ['project', 'bootcamp', 'books'], { money: 59 });
    for (const a of [{ type: 'next' }, { type: 'vacation', card: 'bootcamp' }, { type: 'vacation', card: 'rest' }] as Action[]) {
      expect(reduce(s, a).state).toBe(s);
    }
    expect(take(s, 'books')).toMatchObject({ semester: 0, phase: 'vacation', vacationPicked: ['books'], money: 49 });
  });

  test('여름(1-1 뒤): 프로젝트 집중', () => {
    const s = take(vacation(0, ['project']), 'project');
    expect(s).toMatchObject({ fatigue: 65, mental: 45, exp: { project: 18, coding: 12 }, jobTags: { be: 15 } });
  });

  test('겨울(1-2 뒤): 겨울 값에 공통 회복이 더해진다', () => {
    expect(take(vacation(1, ['rest']), 'rest')).toMatchObject({ fatigue: 0, mental: 90 });
    const s = take(vacation(1, ['work']), 'work');
    expect(s).toMatchObject({ money: 130, fatigue: 45, mental: 60 });
  });

  test('겨울의 멘탈·피로는 카드와 공통 회복을 합산해 한 번에 적용한다', () => {
    // 멘탈 22: -3 + 10 = 29. 중간값 19로 멘헤라가 켜지지 않는다
    expect(take(vacation(1, ['project'], { mental: 22 }), 'project')).toMatchObject({ mental: 29, menhera: false });
    // 피로 95: +10 - 10 = 95. 중간값이 100에서 잘리지 않는다
    expect(take(vacation(1, ['project'], { fatigue: 95 }), 'project').fatigue).toBe(95);
  });

  test('기술 서적은 학습 +1, 부트캠프는 60머니', () => {
    const before = vacation(0, ['books', 'bootcamp']);
    expect(take(before, 'books').abilities.lrn).toBe(before.abilities.lrn + 1);
    expect(take(before, 'bootcamp')).toMatchObject({ money: 40, exp: { coding: 15, infra: 10 }, jobTags: { be: 18 } });
  });
});

describe('과제 미제출 (D80)', () => {
  const turn1 = () => ({ ...act(newGame(1), { type: 'next' }), offer: null });
  const assigned = (s: GameState) => s.courses[4]; // 1-1 턴1 과제: 기초컴퓨터프로그래밍

  test('안 내고 끝내면 0점, 알림 하나, 시험 벌점 없음', () => {
    const s = turn1();
    const { state, events } = reduce(s, { type: 'next' });
    expect(assigned(state).assignment).toBe(0);
    expect(events.filter((e) => e.type === 'missedAssignment')).toEqual([{ type: 'missedAssignment', course: assigned(s).course }]);
    const direct = reduce({ ...s, assignmentDone: 'direct' }, { type: 'next' });
    expect(assigned(state).midterm).toBe(assigned(direct.state).midterm);
    expect(direct.events.some((e) => e.type === 'missedAssignment')).toBe(false);
  });

  test('같은 과목의 두 번째 과제면 평균', () => {
    const s = turn1();
    assigned(s).assignment = 80;
    expect(assigned(act(s, { type: 'next' })).assignment).toBe(40);
  });
});

test('1-1 전공만 시작 준비도 +15 (D78)', () => {
  const first = act(newGame(1), { type: 'next' });
  expect(first.courses[0].readiness).toBe(45 + 2 * first.abilities.log);
  const second = act({ ...newGame(1), semester: 1, phase: 'semesterStart' }, { type: 'next' });
  const systems = second.courses.find((p) => p.readiness !== null)!;
  expect(systems.readiness).toBe(20 + 2 * second.abilities.lrn);
});

describe('저장 버전 1 → 2', () => {
  // 버전 1 코어(커밋 154755f)의 encodeSave가 만든 문자열. 고치지 않는다.
  const TURN1 = '1.660ac060.eyJzZCI6MjAyNjEyMjIsInJzIjo1MjQyMTQ0OTgsInNtIjowLCJzdCI6MywiYWIiOls1LDcsNyw4LDYsNyw1LDVdLCJleCI6WzEuNSwwLDAsMCwwLDAsMTRdLCJ0ZyI6WzAsMCwwLDAsMCwwXSwianQiOjAsInBzIjowLCJjYiI6Wy0xLC0xXSwiY2QiOlswLDBdLCJjYSI6MCwiY24iOjAsImZ0Ijo3LCJtbiI6NjIsImdkIjozMCwibWgiOjAsImFwIjozLCJjZiI6MCwiYWQiOjIsIm9mIjotMSwiY3MiOltdLCJjdSI6W1swLDU3LDAsbnVsbCxudWxsLG51bGxdLFsxLG51bGwsMCxudWxsLG51bGwsbnVsbF0sWzIsbnVsbCwwLG51bGwsbnVsbCxudWxsXSxbMyxudWxsLDAsbnVsbCxudWxsLG51bGxdLFs0LDQyLjUsMCw2OS4yLG51bGwsbnVsbF0sWzUsbnVsbCwwLG51bGwsbnVsbCxudWxsXV0sImhzIjpbXX0';
  const VACATION_V1 = '1.6352022a.eyJzZCI6MjAyNjEyMjIsInJzIjoyOTIzNjc0Nzg0LCJzbSI6MCwic3QiOjksImFiIjpbNSw4LDcsOSw3LDcsNSw1XSwiZXgiOls0LjUsMCwwLDAsMCwwLDE1XSwidGciOlswLDAsMCwwLDAsMF0sImp0IjowLCJwcyI6MCwiY2IiOlswLC0xXSwiY2QiOlswLDBdLCJjYSI6MCwiY24iOjAsImZ0IjowLCJtbiI6NjIsImdkIjo1MCwibWgiOjAsImFwIjowLCJjZiI6MCwiYWQiOjEsIm9mIjotMSwiY3MiOltdLCJjdSI6W10sImhzIjpbWzAsNzEuMzEsMF0sWzEsbnVsbCwwXSxbMixudWxsLDBdLFszLG51bGwsMF0sWzQsNDcuMjMsMF0sWzUsbnVsbCwwXV19';
  const load = (raw: string) => {
    const result = decodeSave(raw);
    if (!result.ok) throw new Error(result.reason);
    return result.state;
  };

  test('행동 턴 저장이 이어진다', () => {
    const s = load(TURN1);
    expect(s).toMatchObject({ phase: 'turn1', gender: 'm', vacationCards: [], ap: 3, assignmentDone: 'assist' });
    expect(s.courses[4]).toMatchObject({ readiness: 42.5, assignment: 69.2 });
    expect(act(s, { type: 'next' }, { type: 'next' }).phase).toBe('clubFair');
    expect(load(encodeSave(s))).toEqual(s);
    expect(encodeSave(s).startsWith('8.')).toBe(true);
  });

  test('방학 중이던 저장은 후보를 뽑아 다음 학기로 갈 수 있다', () => {
    const s = load(VACATION_V1);
    expect(s).toMatchObject({ phase: 'vacation', money: 50 });
    expect(s.vacationCards).toHaveLength(5);
    expect(load(VACATION_V1)).toEqual(s);
    const first = act(s, availableActions(s)[0]);
    expect(act(first, availableActions(first)[0]).semester).toBe(1);
  });
});
