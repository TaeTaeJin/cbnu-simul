import { describe, expect, test } from 'vitest';
import { EFFECT } from '../../src/data/balance';
import { COURSES } from '../../src/data/courses';
import { availableActions, gpa, letterGrade, newGame, reduce } from '../../src/core';
import type { Action, AssignmentMode, GameState, Phase } from '../../src/core';
import { next } from '../../src/core/rng';
import { settled } from './helpers';

const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    return settled(result);
  }, s);

/** 1-1 첫 행동 턴. 값은 테스트가 계산하기 쉽게 고정한다. */
function turn1(overrides: Partial<GameState> = {}): GameState {
  const s = act(newGame(1), { type: 'next' });
  return {
    ...s,
    abilities: { ps: 5, log: 5, lrn: 5, com: 5, soc: 5, cre: 5, foc: 5, sta: 5 },
    personality: 'extro',
    ap: 6,
    offer: null,
    ...overrides,
  };
}

const course = (s: GameState, id: string) => s.courses.find((p) => COURSES[p.course].id === id)!;
const index = (id: string) => COURSES.findIndex((c) => c.id === id);
const assign = (mode: AssignmentMode): Action => ({ type: 'assignment', mode });

test('난수는 [0, 1)이고 상태에 따라 정해진다', () => {
  let rng = 42;
  for (let i = 0; i < 1000; i++) {
    const [value, following] = next(rng);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
    expect(next(rng)).toEqual([value, following]);
    rng = following;
  }
});

describe('newGame', () => {
  test('같은 시드면 같은 상태, 다른 시드면 다르다', () => {
    expect(newGame(7)).toEqual(newGame(7));
    expect(newGame(7)).not.toEqual(newGame(8));
  });

  test('능력치는 3~7에 성향 보너스 2개', () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 500; seed++) {
      const s = newGame(seed);
      const values = Object.values(s.abilities);
      for (const v of values) expect(v >= 3 && v <= 8).toBe(true);
      expect(values.filter((v) => v === 8).length).toBeLessThanOrEqual(2);
      const base = values.reduce((a, b) => a + b, 0) - 2;
      expect(base >= 24 && base <= 56).toBe(true);
      values.forEach((v) => seen.add(v));
    }
    expect([...seen].sort()).toEqual([3, 4, 5, 6, 7, 8]);
    expect(newGame(0)).toMatchObject({ phase: 'create', mental: 70, money: 30, fatigue: 0 });
  });
});

describe('phase 순서', () => {
  /** 과제만 위임하고 계속 넘긴다. */
  function play(until: number): [number, Phase][] {
    let s = newGame(3);
    const seen: [number, Phase][] = [[s.semester, s.phase]];
    while (s.semester < until && s.phase !== 'finalBoss' && s.phase !== 'ending') {
      const actions = availableActions(s);
      // 세부전공·진로를 고르고, 전선은 넣을 수 있는 만큼 넣는다
      const a = actions.find((x) => x.type === 'chooseTrack' && s.track === null)
        ?? actions.find((x) => x.type === 'setCareer' && s.career === null && s.semester === 6)
        ?? actions.find((x) => x.type === 'event')
        ?? actions.find((x) => x.type === 'pickMethod')
        ?? actions.find((x) => x.type === 'toggleElective' && !s.courses.some((p) => p.course === x.course))
        ?? actions.find((x) => x.type === 'assignment' && x.mode === 'delegate')
        ?? actions.find((x) => x.type === 'battle' && x.command === 'solve')
        ?? actions.find((x) => x.type === 'dodge')
        ?? actions.find((x) => x.type === 'vacation')
        ?? actions.find((x) => x.type === 'focusStudy') // 졸업할 만큼은 공부한다
        ?? actions.find((x) => x.type === 'next')!;
      const before = s.phase;
      s = reduce(s, a).state;
      if (s.phase !== before) seen.push([s.semester, s.phase]);
    }
    return seen;
  }

  test('1-1은 turn1 → midterm → clubFair → turn2 → final → grades → vacation', () => {
    expect(play(1).filter(([sem]) => sem === 0).map(([, p]) => p))
      .toEqual(['create', 'turn1', 'midterm', 'clubFair', 'turn2', 'final', 'grades', 'vacation']);
  });

  test('1-2 이후는 D11 순서, 4-2 성적 뒤에는 finalBoss', () => {
    const all = play(8);
    const phases = (sem: number) => all.filter(([s]) => s === sem).map(([, p]) => p);
    const usual = ['semesterStart', 'register', 'turn1', 'midterm', 'turn2', 'final', 'grades'];
    for (let sem = 1; sem < 7; sem++) expect(phases(sem)).toEqual([...usual, 'vacation']);
    expect(phases(7).filter((p) => p !== 'seasonal')).toEqual([...usual, 'finalBoss']);
  });
});

describe('행동', () => {
  test('1-1 시간표와 시작 준비도 45 + 능력치×2(1-1), P 교양은 null', () => {
    const s = act(newGame(1), { type: 'next' });
    expect(s.courses).toHaveLength(6);
    expect(course(s, 'discrete_math').readiness).toBe(45 + 2 * s.abilities.log);
    expect(course(s, 'basic_prog').readiness).toBe(45 + 2 * s.abilities.ps);
    expect(course(s, 'math_1').readiness).toBeNull();
    expect(s.ap).toBeGreaterThanOrEqual(5);
  });

  test('집중 공부: 고른 과목과 나머지의 준비도, 능력치는 60%로 +1, 도서관 멘탈 -8', () => {
    const low = turn1(); // 문턱(80) 아래에서 잰다
    for (const c of low.courses) if (c.readiness !== null) c.readiness = 40;
    const s = act(low, { type: 'focusStudy', course: index('discrete_math'), place: 'library' });
    expect(course(s, 'discrete_math').readiness).toBe(course(low, 'discrete_math').readiness! + EFFECT.focusStudy.main);
    expect(course(s, 'basic_prog').readiness).toBe(course(low, 'basic_prog').readiness! + EFFECT.focusStudy.other);
    expect(course(s, 'math_1').readiness).toBeNull();
    expect(s).toMatchObject({ ap: 4, fatigue: 5, mental: 62 });
    const raised = Array.from({ length: 1000 }, (_, rng) => act({ ...low, rng }, { type: 'focusStudy', course: index('discrete_math'), place: 'library' }).abilities.log);
    expect(new Set(raised)).toEqual(new Set([5, 6]));
    expect(raised.filter((v) => v === 6).length / 1000).toBeCloseTo(EFFECT.focusStudy.ability, 1);
    expect(s.exp.ai).toBeCloseTo(10 + EFFECT.focusStudy.ai);
  });

  test('전 과목 공부: 4AP로 전공 전부 (D107)', () => {
    const s = act(turn1(), { type: 'studyAll', place: 'library' });
    expect(course(s, 'basic_prog').readiness).toBe(course(turn1(), 'basic_prog').readiness! + EFFECT.studyAll.readiness);
    expect(s).toMatchObject({ ap: 2, fatigue: 10, mental: 62 });
  });

  test('개인 프로젝트: 경험·태그, 태그가 맞는 과목의 준비도', () => {
    const before = turn1();
    const s = act(before, { type: 'project', job: 'ai' });
    expect(s.exp).toMatchObject({ project: EFFECT.project.project, coding: EFFECT.project.coding, infra: EFFECT.project.infra });
    expect(s.jobTags.ai).toBe(EFFECT.project.tag);
    expect(course(s, 'discrete_math').readiness).toBe(course(before, 'discrete_math').readiness! + EFFECT.project.readiness);
    expect(s).toMatchObject({ ap: 3, fatigue: 10 });
  });

  test('내향은 피로 -3, 경험 +10% (D35)', () => {
    const s = act(turn1({ personality: 'intro' }), { type: 'project', job: 'ai' });
    expect(s.fatigue).toBe(7);
    expect(s.exp.project).toBeCloseTo(EFFECT.project.project * 1.1);
    expect(s.jobTags.ai).toBe(EFFECT.project.tag);
  });

  test('피로·멘헤라는 성장을 줄인다', () => {
    const s = act(turn1({ fatigue: 70, menhera: true, mental: 15 }), { type: 'project', job: 'fe' });
    expect(s.exp.project).toBeCloseTo(EFFECT.project.project * 0.85 * 0.7, 1);
  });

  test('휴식: 피로 -20, 멘탈 +20', () => {
    const s = act(turn1({ fatigue: 30, mental: 90 }), { type: 'rest' });
    expect(s).toMatchObject({ fatigue: 10, mental: 100, ap: 4 });
  });

  test('카페인: 3머니, AP +2, 피로 +18, 턴당 1회', () => {
    const s = act(turn1(), { type: 'caffeine' });
    expect(s).toMatchObject({ money: 27, ap: 8, fatigue: 18 });
    expect(reduce(s, { type: 'caffeine' }).state).toBe(s);
  });

  test('멘헤라는 20 이하에서 들어가고 50 이상에서 풀린다', () => {
    const entered = reduce(turn1({ mental: 28 }), { type: 'studyAll', place: 'library' });
    expect(entered.state.menhera).toBe(true);
    expect(entered.events).toContainEqual({ type: 'menhera', on: true });
    const still = act(turn1({ mental: 29, menhera: true }), { type: 'rest' });
    expect(still.menhera).toBe(true);
    expect(act(turn1({ mental: 30, menhera: true }), { type: 'rest' }).menhera).toBe(false);
  });

  test('AP: 체력 16이면 11, 피로 85면 -2 (D30, D88, D141)', () => {
    const ap = (sta: number, fatigue: number) => {
      const s = turn1({ phase: 'clubFair', fatigue });
      s.abilities.sta = sta;
      return act(s, { type: 'next' }).ap;
    };
    expect([ap(5, 0), ap(16, 0), ap(20, 0), ap(5, 70), ap(5, 85)]).toEqual([8, 11, 11, 7, 6]);
  });
});

describe('과제', () => {
  test('직접: 2AP, 점수 60 + 준비도×0.4, 준비도 +15, 능력치 +1 (D46)', () => {
    const before = turn1();
    const s = act(before, assign('direct'));
    const r = course(before, 'basic_prog').readiness!;
    expect(course(s, 'basic_prog')).toMatchObject({ assignment: 60 + r * 0.4, readiness: r + 15 });
    expect(s).toMatchObject({ ap: 4, fatigue: 3, assignmentDone: 'direct' });
    expect(s.abilities.ps).toBe(6);
    expect(s.exp).toMatchObject({ coding: 3, ai: 11 });
  });

  test('AI 보조: 1AP, 성장 30%', () => {
    const before = turn1();
    const s = act(before, assign('assist'));
    const r = course(before, 'basic_prog').readiness!;
    expect(course(s, 'basic_prog')).toMatchObject({ assignment: 60 + r * 0.2 + 2, readiness: r + 4.5 });
    expect(s).toMatchObject({ ap: 5, exp: { coding: 0.9, ai: 13 } });
  });

  test('전적 위임: 0AP, 55 + 준비도×0.1 + AI×0.2, 성장 10~20%', () => {
    const before = turn1({ ap: 0 });
    const s = act(before, assign('delegate'));
    const r = course(before, 'basic_prog').readiness!;
    expect(course(s, 'basic_prog').assignment).toBeCloseTo(45 + r * 0.1 + 2);
    const gain = course(s, 'basic_prog').readiness! - r;
    expect(gain >= 1.5 && gain <= 3).toBe(true);
    expect(s.exp.ai).toBe(14);
  });

  test('피로·멘헤라면 AI 활용 증가도 줄어든다 (D55)', () => {
    const s = act(turn1({ fatigue: 85, menhera: true, mental: 15 }), assign('delegate'));
    expect(s.exp.ai).toBeCloseTo(10 + 4 * 0.75 * 0.7);
  });

  test('턴마다 1개. 턴2는 이산수학', () => {
    const s = turn1();
    const done = act(s, assign('delegate'));
    expect(reduce(done, assign('delegate')).state).toBe(done);
    const second = act(done, { type: 'next' }, { type: 'next' }, { type: 'next' }, assign('direct'));
    expect(course(second, 'discrete_math').assignment).not.toBeNull();
  });
});

describe('규칙 위반은 상태를 바꾸지 않는다', () => {
  test.each<[string, Partial<GameState>, Action]>([
    ['AP 부족 집중 공부', { ap: 1 }, { type: 'focusStudy', course: 0, place: 'library' }],
    ['AP 부족 전 과목', { ap: 3 }, { type: 'studyAll', place: 'library' }],
    ['AP 부족 프로젝트', { ap: 2 }, { type: 'project', job: 'fe' }],
    ['AP 부족 휴식', { ap: 1 }, { type: 'rest' }],
    ['AP 부족 직접 과제', { ap: 1 }, assign('direct')],
    ['돈 부족 카페인', { money: 2 }, { type: 'caffeine' }],
    ['P 교양 공부', {}, { type: 'focusStudy', course: index('math_1'), place: 'library' }],
    ['수강하지 않는 과목', {}, { type: 'focusStudy', course: index('algorithms'), place: 'library' }],
    ['턴 중 동아리 가입', {}, { type: 'joinClub', club: 'ai' }],
    ['박람회 중 휴식', { phase: 'clubFair' }, { type: 'rest' }],
  ])('%s', (_, overrides, action) => {
    const s = turn1(overrides);
    const copy = structuredClone(s);
    const result = reduce(s, action);
    expect(result.state).toBe(s);
    expect(result.events).toEqual([]);
    expect(s).toEqual(copy);
  });

  test('reduce는 입력 상태를 건드리지 않는다', () => {
    const s = turn1();
    const copy = structuredClone(s);
    act(s, { type: 'studyAll', place: 'library' });
    expect(s).toEqual(copy);
  });
});

describe('1-1 성적', () => {
  function toGrades(club: boolean) {
    const s = act(turn1(), assign('direct'), { type: 'next' },
      { type: 'next' }, ...(club ? [{ type: 'joinClub', club: 'algo' } as const] : []), { type: 'next' },
      assign('direct'), { type: 'next' }, { type: 'skipPractice' }, { type: 'next' });
    expect(s.phase).toBe('grades');
    return s;
  }

  test('30/20/25/25, 과제 없는 과목은 평균, P 교양은 null', () => {
    const s = toGrades(true);
    for (const p of s.courses) {
      const record = s.history.find((h) => h.course === p.course)!;
      if (p.readiness === null) {
        expect(record.score).toBeNull();
        continue;
      }
      expect(p.prep).toBe(p.readiness);
      expect(Math.abs(p.final! - p.prep)).toBeLessThanOrEqual(5);
      expect(record.score).toBeCloseTo(0.3 * p.prep + 0.2 * p.assignment! + 0.25 * p.midterm! + 0.25 * p.final!);
    }
    expect(s.history).toHaveLength(6);
    expect(s).toMatchObject({ clubs: { dept: 'algo', central: null }, clubSemesters: 0, money: 50 });
    expect(s.abilities).toMatchObject({ com: 6, soc: 6 });
    expect(toGrades(false).clubSemesters).toBe(0);
  });

  test('학기가 끝나면 준비도가 사라진다', () => {
    expect(act(toGrades(false), { type: 'next' }).courses).toEqual([]);
  });

  test('등급과 학점 가중 평점', () => {
    expect([90, 89.9, 50, 49.9].map(letterGrade)).toEqual(['A+', 'A0', 'D0', 'F']);
    const record = (id: string, score: number | null) => ({ course: index(id), score, retake: false });
    expect(gpa([record('discrete_math', 90), record('capstone_1', 80), record('math_1', null)]))
      .toBeCloseTo((4.5 * 3 + 3.5 * 2) / 5);
    expect(gpa([])).toBe(0);
  });
});
