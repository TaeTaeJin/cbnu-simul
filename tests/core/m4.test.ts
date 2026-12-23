import { describe, expect, test } from 'vitest';
import { ACTIVITIES } from '../../src/data/activities';
import { BUDDY, EVENT_REWARD, EXP_SOFT, GRADUATION, GRADUATION_CREDITS } from '../../src/data/balance';
import { COURSES } from '../../src/data/courses';
import { assignmentCourse, availableActions, creditPlan, creditsOf, decodeSave, encodeSave, newGame, reduce } from '../../src/core';
import type { Action, CourseRecord, GameEvent, GameState, TrackId } from '../../src/core';
import { settled } from './helpers';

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
const index = (id: string) => COURSES.findIndex((c) => c.id === id);
const ids = (s: GameState) => s.courses.map((p) => COURSES[p.course].id);
const next: Action = { type: 'next' };
const record = (id: string, score: number | null, retake = false): CourseRecord => ({ course: index(id), score, retake });
const at = (semester: number, overrides: Partial<GameState> = {}): GameState =>
  ({ ...newGame(1), semester, phase: 'semesterStart', ...overrides });
/** 수강신청에서 전선 2개를 넣고 턴1로 */
function register(s: GameState): GameState {
  for (const a of availableActions(s).filter((x) => x.type === 'toggleElective').slice(0, 2)) s = act(s, a);
  return act(s, next);
}
/** 합치면 n학점이 넘는 통과 기록 */
const passed = (n: number): CourseRecord[] => {
  const rows: CourseRecord[] = [];
  let credits = 0;
  for (let course = 0; credits < n; course++) {
    rows.push({ course, score: 70, retake: false });
    credits += COURSES[course].credits;
  }
  return rows;
};
/** 성적 화면까지 간 상태 */
const graded = (semester: number, overrides: Partial<GameState> = {}): GameState =>
  ({ ...newGame(1), semester, phase: 'grades', ...overrides });

describe('세부전공과 진로 (D4, D14)', () => {
  test('2-2 성적에서 전공을 골라야 넘어간다', () => {
    const s = graded(3);
    expect(availableActions(s).map((a) => a.type)).toEqual(['chooseTrack', 'chooseTrack']);
    expect(reduce(s, next).state).toBe(s);
    const chosen = act(s, { type: 'chooseTrack', track: 'ai' }, { type: 'chooseTrack', track: 'sw' }, next);
    expect(chosen).toMatchObject({ track: 'sw', phase: 'vacation' });
  });

  test.each<[TrackId, string[], string[]]>([
    ['ai', ['operating_systems', 'artificial_intelligence'], ['machine_learning']],
    ['sw', ['operating_systems', 'system_analysis'], ['software_engineering']],
  ])('%s 전공의 전필', (track, first, second) => {
    expect(ids(act(at(4, { track }), next))).toEqual(first);
    expect(ids(act(at(5, { track }), next))).toEqual(second);
    expect(ids(act(at(6, { track, career: 'job' }), next))).toEqual(['capstone_1']);
  });

  test('타 전공 전필은 전선으로 들을 수 있다. 3학년부터 전선은 21학점까지', () => {
    let s = act(at(4, { track: 'sw' }), next);
    s = act(s, { type: 'toggleElective', course: index('artificial_intelligence') });
    const graded = (x: Action) => x.type === 'toggleElective' && !COURSES[x.course].pass; // P/NP 세미나는 상한에 들지 않는다(D145)
    for (;;) {
      const add = availableActions(s).find((a) => graded(a) && a.type === 'toggleElective' && !s.courses.some((p) => p.course === a.course));
      if (!add) break;
      s = act(s, add);
    }
    expect(s.courses.length).toBe(7); // 전필 2 + 전선 5
    expect(s.courses.reduce((sum, p) => sum + COURSES[p.course].credits, 0)).toBe(21);
  });

  test('진로는 4-1 시작에 선언하고 4-2 첫 턴까지만 바꾼다', () => {
    const s = at(6, { track: 'ai' });
    expect(reduce(s, next).state).toBe(s);
    const job = act(s, { type: 'setCareer', career: 'job' });
    expect(act(job, next).phase).toBe('register');
    const turn = register(act(job, next));
    expect(reduce(turn, { type: 'setCareer', career: 'grad' }).state).toBe(turn);

    let last = register(act(at(7, { track: 'ai', career: 'job' }), next));
    last = act(last, { type: 'setCareer', career: 'grad' });
    let second = act(last, next);
    while (second.battle) second = act(second, second.battle.step === 'command' ? { type: 'battle', command: 'solve' } : { type: 'dodge', hits: 0, shards: 0 });
    second = act(second, next);
    expect(second.phase).toBe('turn2');
    expect(availableActions(second).some((a) => a.type === 'setCareer')).toBe(false);
  });
});

describe('재수강 (D20, D41, D109)', () => {
  const failed = [record('discrete_math', 30), record('computer_systems', 40)];

  test('다음 해 같은 학기에 자동 신청되고, 옛 줄을 바꾸며 최고 B+', () => {
    const s = act(at(2, { history: [...failed] }), next);
    expect(s.courses.filter((p) => p.retake).map((p) => p.course)).toEqual([index('discrete_math')]);
    expect(reduce(s, { type: 'toggleElective', course: index('discrete_math') }).state).toBe(s);
    const exams = { ...s, phase: 'final' as const, courses: s.courses.map((p) =>
      (p.readiness === null ? p : { ...p, prep: 100, assignment: 100, midterm: 100, final: 100 })) };
    const after = act(exams, next);
    const rows = after.history.filter((h) => h.course === index('discrete_math'));
    expect(rows).toEqual([record('discrete_math', GRADUATION.retakeCap, true)]);
  });

  test('재수강 과목은 보스전 없이 자동 판정한다', () => {
    let s = act(at(3, { history: [...failed] }), next);
    expect(s.courses.find((p) => p.retake)!.course).toBe(index('computer_systems'));
    s = register(s);
    const fight = () => {
      while (s.battle) s = act(s, s.battle.step === 'command' ? { type: 'battle', command: 'solve' } : { type: 'dodge', hits: 0, shards: 0 });
    };
    s = act(s, next); // 중간
    fight();
    s = act(s, next, next); // 턴2 → 기말
    fight();
    expect(s.courses.find((p) => p.retake)!.final).not.toBeNull();
  });
});

describe('계절학기와 졸업 (D99, D108)', () => {
  const vacation = (overrides: Partial<GameState>): GameState =>
    ({ ...newGame(1), semester: 2, phase: 'vacation', vacationCards: ['rest', 'work'], money: 100, ...overrides });

  test('방학의 계절학기: 30머니, 피로 +10(2학년 내성 ×0.9). F가 없으면 교양 6학점, 있으면 2개까지 재수강', () => {
    const none = act(vacation({ fatigue: 0 }), { type: 'vacation', card: 'seasonal' });
    expect(none).toMatchObject({ money: 70, fatigue: 9, seasonalCredits: 6, vacationPicked: ['seasonal'] });
    const history = [record('discrete_math', 10), record('data_structures', 20), record('computer_arch', 30)];
    const { state, events } = reduce(vacation({ history }), { type: 'vacation', card: 'seasonal' });
    expect(state.seasonalCredits).toBe(0);
    expect(state.history.map((h) => h.retake)).toEqual([true, true, false]);
    expect(state.history[0].score).toBeGreaterThanOrEqual(GRADUATION.retake.min);
    expect(state.history[0].score).toBeLessThanOrEqual(GRADUATION.retakeCap);
    expect(events.find((e: GameEvent) => e.type === 'seasonal')).toMatchObject({ credits: 0 });
  });

  test('4-2 뒤: 9학점 이하가 모자라면 마지막 계절학기로 졸업, 더 모자라면 유예', () => {
    const enough = act(graded(7, { history: passed(GRADUATION_CREDITS) }), next);
    expect(enough).toMatchObject({ phase: 'finalBoss', ending: null });
    const short = graded(7, { history: passed(GRADUATION_CREDITS - 9), seasonalCredits: 0 });
    const seasonal = act(short, next);
    expect(seasonal.phase).toBe('seasonal');
    expect(creditsOf(seasonal)).toBeGreaterThanOrEqual(GRADUATION_CREDITS);
    expect(act(seasonal, next).phase).toBe('finalBoss');
    const far = act(graded(7, { history: passed(100) }), next);
    expect(far).toMatchObject({ phase: 'ending', ending: 'deferred' });
    expect(availableActions(far)).toEqual([]);
    expect(load(encodeSave(far))).toEqual(far);
  });

  test('남은 학점 안내', () => {
    const s = at(4, { history: passed(66) });
    const plan = creditPlan(s);
    expect(plan.remaining).toBe(GRADUATION_CREDITS - creditsOf(s));
    expect(plan).toMatchObject({ semestersLeft: 4, perSemester: Math.ceil((plan.remaining - GRADUATION.lastSeasonal) / 4), reachable: true, bySeasonal: false });
  });

  test('캡스톤Ⅰ이 F면 여름방학은 보완 발표로 고정되고 C+로 통과한다 (D44)', () => {
    const s = act(graded(6, { history: [record('capstone_1', 20)] }), next);
    expect(s.vacationCards).toEqual(['capstoneFix']);
    expect(availableActions(s)).toEqual([{ type: 'vacation', card: 'capstoneFix' }]);
    const after = act(s, { type: 'vacation', card: 'capstoneFix' });
    expect(after).toMatchObject({ semester: 7, history: [record('capstone_1', GRADUATION.supplement, true)] });
  });
});

describe('번아웃 휴학 (D31)', () => {
  const tired = (burnout: number, fatigue = 90): GameState => ({
    ...newGame(1), semester: 2, phase: 'final', menhera: true, mental: 10, fatigue, burnout, courses: [],
  });

  test('과부하 + 피로 80으로 끝난 학기가 두 번 이어지면 성적 뒤에 끝난다', () => {
    const first = act(tired(0), next);
    expect(first.burnout).toBe(1);
    expect(act(first, next).phase).toBe('vacation');
    const second = act(tired(1), next);
    expect(act(second, next)).toMatchObject({ phase: 'ending', ending: 'burnout' });
    expect(act(tired(1, 50), next).burnout).toBe(0);
  });
});

describe('M4 리뷰', () => {
  const failed = (...rows: [string, number][]) => rows.map(([id, score]) => record(id, score));

  test('마지막 계절학기는 전필 F부터 재수강하고, 전필 F가 남으면 학점과 관계없이 유예', () => {
    const history = [...passed(GRADUATION_CREDITS), ...failed(['discrete_math', 20], ['data_structures', 20])];
    const two = [...failed(['oss_intro', 20]), ...passed(GRADUATION_CREDITS), record('capstone_2', 20)];
    const after = act(graded(7, { track: 'sw', history: two }), next);
    expect(after.phase).toBe('seasonal');
    expect(after.history.find((h) => h.course === index('capstone_2'))!.retake).toBe(true);
    const three = [...history.filter((h) => h.course > index('writing_speech')), ...failed(['capstone_2', 20], ['capstone_1', 20], ['algorithms', 20])];
    expect(act(graded(7, { track: 'sw', history: [...passed(GRADUATION_CREDITS).slice(30), ...three] }), next).ending).toBe('deferred');
  });

  test('SW 3-1의 턴1 과제는 운영체제, 턴2는 시스템분석및설계', () => {
    const s = register(act(at(4, { track: 'sw' }), next));
    const without = { ...s, courses: s.courses.filter((p) => !COURSES[p.course].team || COURSES[p.course].reqFor === 'sw') };
    expect(COURSES[assignmentCourse(without)!].id).toBe('operating_systems');
    expect(COURSES[assignmentCourse({ ...without, phase: 'turn2' })!].id).toBe('system_analysis');
  });

  test('선택 보스의 프로젝트 보상도 160 위에서는 덜 오른다', () => {
    let s = act({ ...newGame(1), personality: 'intro', semester: 2, phase: 'turn1', exp: { ...newGame(1).exp, project: 170 }, activities: [{ id: 'hackathon', turns: 1 }] }, next);
    while (s.battle) s = act(s, s.battle.step === 'command' ? { type: 'battle', command: 'solve' } : { type: 'dodge', hits: 0, shards: 5 });
    expect(s.exp.project).toBeCloseTo(170 + EVENT_REWARD.project * EXP_SOFT.rate);
  });

  test('공모전·해커톤·외부 프로젝트는 좋은 동료를 만나면 피로 절반, 성장 +30%', () => {
    const base: GameState = { ...newGame(1), personality: 'intro', semester: 2, phase: 'semesterStart', postings: ['externalProject'], exp: { ...newGame(1).exp, project: 100, network: 100 } };
    let buddy: GameState | undefined;
    for (let rng = 0; !buddy; rng++) {
      const s = act({ ...base, rng }, { type: 'joinActivity', activity: 'externalProject' });
      if (s.activities[0].buddy) buddy = s;
    }
    expect(load(encodeSave(buddy))).toEqual(buddy);
    const done = act({ ...buddy, phase: 'turn1', activities: [{ id: 'externalProject', turns: 1, buddy: true }] }, next);
    expect(done.exp.project).toBeCloseTo(100 + ACTIVITIES.externalProject.reward!.exp!.project! * BUDDY.growthRate);
  });
});
