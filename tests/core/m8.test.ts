// M6: 플레이 피드백 3 (D140~D152)
import { describe, expect, test } from 'vitest';
import {
  availableActions, canJoinEarly, creditCap, creditPlan, creditsTaken, decodeSave, dodgeSpec, encodeSave, newGame, reduce, studyCost,
  matchup,
} from '../../src/core';
import { checksum } from '../../src/core/save';
import { EARLY_JOB, EFFECT, ELECTIVE_EASE, ELECTIVES, GEAR, GRADUATION, GRADUATION_CREDITS, OVERLOAD, READINESS, SHOP, TIMING, TOLERANCE, TURN } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import type { Action, CourseProgress, CourseRecord, GameEvent, GameState } from '../../src/core';
import { settled, v8Data } from './helpers';

const next: Action = { type: 'next' };
const run = (s: GameState, a: Action) => {
  const result = reduce(s, a);
  expect(result.state, JSON.stringify(a)).not.toBe(s);
  return { events: result.events, state: result.state.event ? { ...result.state, event: null } : result.state };
};
const act = (s: GameState, ...actions: Action[]) => actions.reduce((state, a) => run(state, a).state, s);
const index = (id: string) => COURSES.findIndex((c) => c.id === id);
const progress = (id: string, readiness: number | null = 40): CourseProgress => ({
  course: index(id), readiness, prep: 0, assignment: null, midterm: null, final: null, blank: false, retake: false,
});
const turn = (over: Partial<GameState> = {}): GameState =>
  ({ ...newGame(1), semester: 2, phase: 'turn1', ap: 7, money: 300, personality: 'extro', mental: 60, courses: [progress('data_structures'), progress('oop_cpp')], ...over });
const load = (raw: string) => {
  const result = decodeSave(raw);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
const encode = (version: number, data: unknown) => {
  const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${version}.${checksum(`cbnu-simul${version}.${body}`)}.${body}`;
};

describe('시험마다 2턴 (D140)', () => {
  test('첫 턴의 next는 둘째 턴으로, 둘째 턴의 next는 시험으로 간다', () => {
    const first = turn();
    const { state, events } = run(first, next);
    expect(state).toMatchObject({ phase: 'turn1', half: 2 });
    expect(events.some((e) => e.type === 'turn')).toBe(true);
    expect(events.some((e) => e.type === 'phase')).toBe(false);
    expect(state.ap).toBeGreaterThan(0);
    expect(load(encodeSave(state))).toEqual(state);
    expect(act(state, next).phase).toBe('midterm');
  });

  test('과제는 구간에 하나, 마감은 둘째 턴의 끝이다', () => {
    const late = run(turn(), next);
    expect(late.events.some((e) => e.type === 'missedAssignment')).toBe(false);
    expect(run(late.state, next).events.some((e) => e.type === 'missedAssignment')).toBe(true);
    const done = act(turn(), { type: 'assignment', mode: 'direct' }, next);
    expect(done.assignmentDone).toBe('direct');
    expect(availableActions(done).some((a) => a.type === 'assignment')).toBe(false);
    expect(run(done, next).events.some((e) => e.type === 'missedAssignment')).toBe(false);
  });

  test('카페인·동아리·상점의 턴당 제한은 둘째 턴에 풀린다', () => {
    const used = act(turn({ clubs: { dept: 'algo', central: null } }),
      { type: 'caffeine' }, { type: 'clubActivity', slot: 'dept' }, { type: 'buy', item: 'meal' }, next);
    expect(used).toMatchObject({ usedCaffeine: false, clubDone: { dept: false }, bought: { meal: false } });
  });
});

describe('회복과 내성 (D141, D142)', () => {
  test('턴이 끝나면 피로가 줄고 멘탈이 오른다', () => {
    const s = act(turn({ fatigue: 40, assignmentDone: 'direct' }), next);
    expect(s).toMatchObject({ fatigue: 40 - TURN.fatigueRecovery, mental: 60 + TURN.mentalRecovery });
  });

  test('학년이 오르면 같은 일에 덜 지치고 덜 상처받는다', () => {
    const cost = (semester: number) => {
      const s = act(turn({ semester, fatigue: 0 }), { type: 'studyAll', place: 'library' });
      return [s.fatigue, 60 - s.mental];
    };
    TOLERANCE.forEach((rate, year) => {
      const [fatigue, mental] = cost(year * 2);
      expect(fatigue).toBeCloseTo(EFFECT.studyAll.fatigue * rate);
      expect(mental).toBeCloseTo(8 * rate);
    });
  });
});

describe('공부와 학점 (D143~D145)', () => {
  test('핵심 능력치가 높으면 집중 공부가, 학습 능력이 높으면 전 과목 공부가 싸다', () => {
    const s = turn({ ap: 1, abilities: { ...newGame(1).abilities, ps: 5, lrn: 5 } });
    const ability = COURSES[index('data_structures')].ability;
    expect([studyCost(s, index('data_structures')), studyCost(s, null)]).toEqual([2, 4]);
    const able = { ...s, abilities: { ...s.abilities, [ability]: 14 } };
    expect(studyCost(able, index('data_structures'))).toBe(1);
    expect(act(able, { type: 'focusStudy', course: index('data_structures'), place: 'library' }).ap).toBe(0);
    expect(studyCost({ ...s, abilities: { ...s.abilities, lrn: 14 } }, null)).toBe(3);
  });

  test('전선은 시작 준비도가 높고, 전필을 공부할 때 더 따라 오른다', () => {
    const s = act(turn(), { type: 'focusStudy', course: index('data_structures'), place: 'library' });
    expect(s.courses[0].readiness).toBe(40 + EFFECT.focusStudy.main);
    expect(s.courses[1].readiness).toBe(40 + EFFECT.focusStudy.other * ELECTIVE_EASE.other);
    const fresh = act({ ...newGame(1), semester: 2, phase: 'semesterStart' }, next, { type: 'toggleElective', course: index('oop_cpp') });
    const p = fresh.courses.find((x) => x.course === index('oop_cpp'))!;
    expect(p.readiness).toBe(20 + 2 * fresh.abilities[COURSES[p.course].ability] + READINESS.start[2] + ELECTIVE_EASE.start);
  });

  test('2-1부터 전선 최소에 온라인 교양만 더해도 마지막 계절학기까지 졸업 학점에 닿는다(D156)', () => {
    const online = COURSES.filter((c) => c.id.startsWith('online_'));
    expect(online.map((c) => c.semester)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(online.every((c) => c.pass && c.credits === 3)).toBe(true);
    // 전필·교양 + 학기마다 전선 2과목 + P/NP 전부
    for (const track of ['ai', 'sw']) {
      const sum = COURSES.filter((c) => c.kind !== 'elec' || c.pass || c.reqFor === track).reduce((n, c) => n + c.credits, 0);
      expect(sum + 6 * ELECTIVES.min * 3 + GRADUATION.lastSeasonal).toBeGreaterThanOrEqual(GRADUATION_CREDITS);
    }
  });

  test('인턴과 학부연구생은 결과와 상관없이 끝나면 3학점을 인정받는다(D156)', () => {
    for (const id of ['intern', 'researcher'] as const) {
      const s = act({ ...turn(), offer: null, activities: [{ id, turns: 1 }] }, next);
      expect(s.activities).toHaveLength(0);
      expect(s.seasonalCredits).toBe(3);
    }
  });

  test('P/NP 세미나는 상한과 전선 최소 개수에 들지 않고, 시험 없이 학점만 준다', () => {
    const seminar: Action = { type: 'toggleElective', course: index('major_seminar_1') };
    let s = act({ ...newGame(1), semester: 2, phase: 'semesterStart' }, next);
    const before = creditsTaken(s);
    s = act(s, seminar);
    expect(creditsTaken(s)).toBe(before);
    expect(availableActions(s).some((a) => a.type === 'next')).toBe(false);
    expect(s.courses.find((p) => p.course === index('major_seminar_1'))!.readiness).toBeNull();
    const graded = act({ ...s, phase: 'final', courses: [progress('major_seminar_1', null)] }, next);
    expect(graded.history).toEqual([{ course: index('major_seminar_1'), score: null, retake: false }]);
    expect(creditPlan(graded).earned).toBe(1);
  });

  test('직전 학기 평점 3.5 이상이면 24학점까지 듣는다', () => {
    const last = (score: number): CourseRecord[] => [{ course: index('operating_systems'), score, retake: false }];
    const s: GameState = { ...newGame(1), semester: 5, phase: 'semesterStart', track: 'sw' };
    expect(creditCap({ ...s, history: last(90) })).toBe(OVERLOAD.credits);
    expect(creditCap({ ...s, history: last(75) })).toBe(21);
    let full = act({ ...s, history: last(90) }, next);
    for (;;) {
      const add = availableActions(full).find((a) => a.type === 'toggleElective' && !COURSES[a.course].pass && !full.courses.some((p) => p.course === a.course));
      if (!add) break;
      full = act(full, add);
    }
    expect(creditsTaken(full)).toBe(24);
  });

  test('22학점이 모자란 4-2는 21학점과 계절학기로 졸업할 수 있다고 알린다', () => {
    const history: CourseRecord[] = [];
    let credits = 0;
    COURSES.forEach((c, course) => { if (credits + c.credits <= 108) { history.push({ course, score: 70, retake: false }); credits += c.credits; } });
    const plan = creditPlan({ ...newGame(1), semester: 7, phase: 'semesterStart', history });
    expect(plan).toMatchObject({ remaining: 22, semestersLeft: 1, perSemester: 13, reachable: true });
    expect(creditPlan({ ...newGame(1), semester: 7, phase: 'semesterStart', history: history.slice(0, 20) }).reachable).toBe(false);
  });
});

describe('장비 (D147)', () => {
  const buy = (item: 'homelab' | 'laptop' | 'arduino' | 'credit'): Action => ({ type: 'buy', item });
  test('홈랩은 인프라와 백엔드·DevOps·클라우드 태그를 키운다', () => {
    const s = act(turn(), buy('homelab'), { type: 'devStudy', job: 'cloud' });
    expect(s.exp.infra).toBeCloseTo(EFFECT.devStudy.infra * GEAR.homelab.infra);
    expect(s.jobTags.cloud).toBeCloseTo(EFFECT.devStudy.tag * GEAR.homelab.tag);
    expect(act(turn(), buy('homelab'), { type: 'devStudy', job: 'fe' }).jobTags.fe).toBeCloseTo(EFFECT.devStudy.tag);
  });
  test('노트북은 AI 활용과 맡긴 과제의 점수를, 아두이노는 임베디드를 키운다', () => {
    const bought = act(turn(), buy('laptop'));
    expect(bought.exp.ai).toBe(10 + GEAR.laptop.aiNow);
    const score = (s: GameState) => act(s, { type: 'assignment', mode: 'assist' }).courses[0].assignment!;
    expect(score(bought) - score({ ...bought, items: [] })).toBeCloseTo(GEAR.laptop.assignment);
    const board = act(turn(), buy('arduino'));
    expect(board.jobTags.emb).toBe(GEAR.arduino.tagNow);
    expect(act(board, { type: 'devStudy', job: 'emb' }).exp.coding).toBeCloseTo(EFFECT.devStudy.coding * GEAR.arduino.growth);
  });
  test('클라우드 크레딧은 턴마다 한 번 산다', () => {
    const s = act(turn(), buy('credit'));
    expect(s).toMatchObject({ jobTags: { cloud: SHOP.credit.tag }, exp: { infra: SHOP.credit.infra } });
    expect(reduce(s, buy('credit')).state).toBe(s);
    expect(act(s, next, buy('credit')).jobTags.cloud).toBe(2 * SHOP.credit.tag!);
  });
});

describe('시험 방식 (D148, D149)', () => {
  const inExam = (pattern: string, over: Partial<GameState> = {}) => {
    const boss = BOSSES.find((b) => b.pattern === pattern)!;
    const course = COURSES.find((c) => c.id === boss.course)!;
    return act({
      ...turn(), semester: course.semester, track: course.reqFor ?? 'sw', half: 2, assignmentDone: 'direct', mental: 100,
      phase: boss.exam === 'midterm' ? 'turn1' : 'turn2', courses: [progress(course.id, 60)], ...over,
    }, next);
  };
  const solve: Action = { type: 'battle', command: 'solve' };
  const plan: Action = { type: 'battle', command: 'plan' };

  test('같은 학기에 탄막은 한 번 이하다', () => {
    for (const track of ['ai', 'sw'] as const) {
      for (let semester = 1; semester < 8; semester++) {
        const modes = BOSSES.filter((b) => b.course).filter((b) => {
          const c = COURSES.find((x) => x.id === b.course)!;
          return c.semester === semester && (!c.reqFor || c.reqFor === track);
        }).map((b) => b.mode);
        expect(modes.length).toBeGreaterThan(0);
        expect(modes.filter((m) => m === 'dodge').length, `${track} ${semester}`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('타이밍: 준비도가 높으면 칸이 넓고, 포워딩은 막대를 늦춘다', () => {
    const at = (readiness: number, a = solve) => dodgeSpec(act(inExam('pipeline', { courses: [progress('computer_arch', readiness)] }), a))!;
    expect(at(40)).toMatchObject({ mode: 'timing', maxHits: 5, sweepMs: TIMING.sweepMs[0] });
    expect(at(80).zone).toBeGreaterThan(at(40).zone);
    expect(at(40, plan).sweepMs).toBeGreaterThan(at(40).sweepMs);
  });

  test('순서: 준비도가 높으면 시간이 길고, 디버깅은 한 줄을 놓아 준다', () => {
    const at = (readiness: number, a = solve) => dodgeSpec(act(inExam('semicolonRain', { courses: [progress('applied_prog', readiness)] }), a))!;
    expect(at(40)).toMatchObject({ mode: 'order', hint: 0 });
    expect(at(80).limitMs).toBeGreaterThan(at(40).limitMs);
    expect(at(40, plan).hint).toBe(1);
  });

  test('방식마다 받을 수 있는 틀린 수가 다르다', () => {
    const s = act(inExam('pipeline'), solve);
    expect(reduce(s, { type: 'dodge', hits: 6, shards: 0 }).state).toBe(s);
    act(s, { type: 'dodge', hits: 5, shards: 0 });
  });
});

describe('저장 9 (D151)', () => {
  test('버전 8: 둘째 턴으로 이어지고, 없앤 소지품은 산 값으로 돌아온다', () => {
    const s = turn({ money: 50, items: ['book'], jobTags: { ...newGame(1).jobTags, ai: 12 } });
    const data = v8Data(s);
    data.iv = [0, 1, 2, 3];
    data.lg = ['b3b4b5'];
    const loaded = load(encode(8, data));
    expect(loaded).toMatchObject({ half: 2, items: ['book'], money: 50 + 8 + 10 + 15, jobTags: { ai: 12, cloud: 0 }, jobPrep: false });
    expect(load(encodeSave(loaded))).toEqual(loaded);
    data.iv = [9];
    expect(decodeSave(encode(8, data)).ok).toBe(false);
  });
});

describe('상반기 공채 (D152)', () => {
  const passed = (credits: number): CourseRecord[] => {
    const rows: CourseRecord[] = [];
    let sum = 0;
    COURSES.forEach((c, course) => { if (c.semester < 7 && sum + c.credits <= credits) { rows.push({ course, score: 92, retake: false }); sum += c.credits; } });
    return rows;
  };
  const strong: Partial<GameState> = {
    abilities: { ps: 25, log: 25, lrn: 25, com: 25, soc: 25, cre: 25, foc: 25, sta: 25 },
    exp: { coding: 180, project: 180, teamwork: 100, research: 40, infra: 100, network: 0, ai: 80 },
    jobTags: { fe: 0, be: 100, devops: 0, sys: 0, emb: 0, ai: 0, cloud: 0 }, mental: 100,
  };
  const graded = (over: Partial<GameState> = {}): GameState => ({
    ...newGame(1), semester: EARLY_JOB.recruit, phase: 'grades', track: 'sw', career: 'job', jobPrep: true, history: passed(112), ...strong, ...over,
  });
  /** 전형을 모두 치른다. 회피는 정해 둔 결과로 */
  const rounds = (s: GameState, hits: number, shards: number) => {
    const events: GameEvent[] = [];
    for (let i = 0; i < 60 && (s.battle || s.finalRun?.step === 'papers' || s.finalRun?.step === 'ready'); i++) {
      const a: Action = !s.battle ? next : s.battle.step === 'command'
        ? { type: 'battle', command: matchup(s, s.battle.boss).favors } : { type: 'dodge', hits: Math.min(hits, dodgeSpec(s)!.maxHits), shards };
      const result = run(s, a);
      events.push(...result.events);
      s = result.state;
    }
    return { s, events };
  };
  const apply: Action = { type: 'applyJob', job: 'be', size: 'mid' };

  test('3-2 시작에 취업 준비를 시작할 수 있고, 하지 않아도 넘어간다', () => {
    const s: GameState = { ...newGame(1), semester: EARLY_JOB.prep, phase: 'semesterStart', track: 'sw' };
    expect(availableActions(s).filter((a) => a.type === 'setCareer')).toEqual([{ type: 'setCareer', career: 'job' }]);
    expect(availableActions(s)).toContainEqual(next);
    const prep = act(s, { type: 'setCareer', career: 'job' });
    expect(prep).toMatchObject({ career: 'job', jobPrep: true });
    expect(availableActions(prep).some((a) => a.type === 'setCareer')).toBe(false);
    expect(load(encodeSave(prep))).toEqual(prep);
  });

  test('준비했으면 4-1 성적 뒤에 열린다. 준비하지 않았거나 대학원이면 방학이다', () => {
    expect(act(graded(), next)).toMatchObject({ phase: 'finalBoss', finalRun: { step: 'apply', spring: true } });
    expect(act(graded({ jobPrep: false }), next).phase).toBe('vacation');
    expect(act(graded({ career: 'grad' }), next).phase).toBe('vacation');
  });

  test('붙으면 조기 취업: 4-2를 취업계로 인정받고 졸업한다', () => {
    const { s } = rounds(act(graded(), next, apply), 0, 5);
    expect(s.finalRun).toMatchObject({ step: 'hired', spring: true });
    expect(load(encodeSave(s))).toEqual(s);
    let done = act(s, { type: 'acceptHire' });
    if (done.phase === 'seasonal') done = act(done, next);
    expect(done).toMatchObject({ phase: 'ending', ending: 'jobEarly', semester: 7 });
    expect(load(encodeSave(done))).toEqual(done);
  });

  test('학점이 모자라면 합격해도 입사할 수 없고, 사양하면 하반기로 간다', () => {
    const { s } = rounds(act(graded({ history: passed(90) }), next, apply), 0, 5);
    expect(canJoinEarly(s)).toBe(false);
    expect(availableActions(s)).toEqual([{ type: 'skipRecruit' }]);
    expect(act(s, { type: 'skipRecruit' })).toMatchObject({ phase: 'vacation', finalRun: null });
  });

  test('떨어져도 끝나지 않고, 4-2 뒤의 하반기 공채는 그대로 본다', () => {
    const { s } = rounds(act(graded({ mental: 30 }), next, apply), 9, 0);
    expect(s).toMatchObject({ phase: 'finalBoss', ending: null, finalRun: { step: 'missed' } });
    const after = act(s, next);
    expect(after).toMatchObject({ phase: 'vacation', finalRun: null });
    const autumn = act({ ...after, semester: 7, phase: 'grades', history: passed(130).concat(passed(0)), seasonalCredits: 30 }, next);
    expect(autumn.finalRun).toMatchObject({ step: 'apply', spring: false });
  });

  test('지원하지 않고 넘길 수 있다', () => {
    expect(act(act(graded(), next), { type: 'skipRecruit' }).phase).toBe('vacation');
  });
});

test('settled는 둘째 턴으로만 맞춘다', () => {
  expect(settled(turn()).half).toBe(2);
});
