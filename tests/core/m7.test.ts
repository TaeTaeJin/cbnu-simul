import { describe, expect, test } from 'vitest';
import { assignmentCourse, atRisk, newGame, reduce, seenThrough } from '../../src/core';
import { next } from '../../src/core/rng';
import { MATCHUP, SEEN } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import type { GameState, SolveStyle } from '../../src/core';

const STYLE_IDS: SolveStyle[] = ['solve', 'rush', 'check'];

/** 시험 보스전의 명령 화면. 값은 rng에서 뽑는다 */
function fight(seed: number, over: Partial<GameState> = {}): GameState {
  let rng = seed + 1;
  const roll = (min: number, max: number) => {
    const [value, after] = next(rng);
    rng = after;
    return min + Math.floor(value * (max - min + 1));
  };
  const base = newGame(seed);
  const abilities = Object.fromEntries(Object.keys(base.abilities).map((k) => [k, roll(3, 25)])) as GameState['abilities'];
  const boss = roll(0, BOSSES.length - 1);
  return {
    ...base, abilities, semester: 4, phase: 'turn1',
    methods: roll(0, 1) ? ['sharpSolver'] : [],
    battle: {
      boss, course: COURSES.findIndex((c) => c.id === BOSSES[boss].course), exam: 'midterm', turn: 2, step: 'command',
      bossHp: 100, hp: 100, startHp: 100, readiness: roll(40, 100), cheatsheet: false,
      rng: roll(0, 1_000_000), seed: 0, directions: 1, shards: roll(0, 5), boost: roll(0, 1) ? 1.5 : 1,
      planUsed: true, plans: 1, revived: false, style: 'solve', last: null, errorBoost: roll(0, 2) / 10,
      special: null, earplugs: 0, used: [], practice: false,
    },
    ...over,
  };
}
const damage = (s: GameState, command: SolveStyle | 'plan') => {
  const { events } = reduce(s, { type: 'battle', command });
  const hit = events.find((e) => e.type === 'attack');
  if (hit?.type !== 'attack') throw new Error('공격이 없다');
  return hit.damage;
};

test('잘 먹히는 방식은 어느 상태에서도 예상 피해가 가장 크다 (D127, 간파 제외)', () => {
  for (let seed = 0; seed < 600; seed++) {
    const s = fight(seed);
    const { favors } = BOSSES[s.battle!.boss];
    const best = damage(s, favors);
    for (const style of STYLE_IDS.filter((x) => x !== favors)) {
      const other = damage(s, style);
      if (best < 100) expect(Math.round(best), `seed ${seed} ${favors} > ${style}`).toBeGreaterThan(Math.round(other));
    }
  }
});

describe('간파 (D135)', () => {
  test('3학년부터 직전 턴과 같은 방식이면 피해가 줄고 다른 방식은 그대로', () => {
    const s = fight(1);
    const seen: GameState = { ...s, battle: { ...s.battle!, last: 'solve' } };
    expect(seenThrough(seen, 'solve')).toBe(true);
    expect(seenThrough(seen, 'rush')).toBe(false);
    expect(damage(seen, 'solve')).toBeCloseTo(damage(s, 'solve') * SEEN.damage, 1);
    expect(damage(seen, 'rush')).toBe(damage(s, 'rush'));
    expect(MATCHUP.favored.solve).toBeGreaterThan(1);
  });

  test('2학년까지와 모의시험에는 없다', () => {
    const early = fight(1, { semester: 3 });
    const s: GameState = { ...early, battle: { ...early.battle!, last: 'solve' } };
    expect(seenThrough(s, 'solve')).toBe(false);
    expect(damage(s, 'solve')).toBe(damage(early, 'solve'));
    const late = fight(1);
    expect(seenThrough({ ...late, battle: { ...late.battle!, last: 'solve', practice: true } }, 'solve')).toBe(false);
  });

  test('풀이는 방식을 기억하고 전략 턴은 이어짐을 끊는다', () => {
    const s = fight(3, {});
    expect(reduce(s, { type: 'battle', command: 'check' }).state.battle?.last ?? 'check').toBe('check');
    const planable: GameState = { ...s, battle: { ...s.battle!, planUsed: false, plans: 0, last: 'check' } };
    expect(reduce(planable, { type: 'battle', command: 'plan' }).state.battle?.last ?? null).toBeNull();
  });
});

test('이대로면 F가 될 과목은 중간 점수가 나온 뒤에 알려 준다 (D138)', () => {
  const row = { prep: 0, assignment: null, final: null, blank: false, retake: false };
  const s: GameState = { ...newGame(1), semester: 2, phase: 'turn2', assignmentDone: 'direct', courses: [
    { ...row, course: 10, readiness: 40, midterm: 35 },
    { ...row, course: 11, readiness: 70, midterm: 60 },
    { ...row, course: 12, readiness: 45, midterm: 45, assignment: 90 }, // 과제 덕에 54
    { ...row, course: 13, readiness: null, midterm: null },
  ] };
  expect(atRisk(s)).toEqual([10]); // 11번은 안 낸 과제를 낸 과목의 평균으로 친다
  expect(atRisk({ ...s, phase: 'turn1' })).toEqual([]);
});

test('이번 턴의 과제를 안 냈으면 0점으로 치고, 내면 경고가 사라진다 (D80, D138)', () => {
  const row = { prep: 0, final: null, blank: false, retake: false };
  const start = newGame(1);
  const base: GameState = { ...start, semester: 2, phase: 'turn2', ap: 6, courses: [] };
  // 이번 턴의 과제가 붙는 과목을 먼저 알아낸다
  const probe = { ...base, courses: COURSES.map((_, i) => i).filter((i) => COURSES[i].semester === 2)
    .map((i) => ({ ...row, course: i, readiness: 45, midterm: 45, assignment: null })) };
  const due = assignmentCourse(probe)!;
  const s: GameState = { ...base, courses: [{ ...row, course: due, readiness: 55, midterm: 55, assignment: null }] };
  expect(atRisk(s)).toEqual([due]); // 0.75×55 = 41.25
  const done = reduce(s, { type: 'assignment', mode: 'direct' }).state;
  expect(done.courses[0].assignment).not.toBeNull();
  expect(atRisk(done)).toEqual([]);
});
