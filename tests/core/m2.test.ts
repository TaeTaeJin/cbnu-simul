import { describe, expect, test } from 'vitest';
import { CLUBS, EFFECT, GROUP_STUDY, PLACE } from '../../src/data/balance';
import { COURSES } from '../../src/data/courses';
import {
  assignmentCourse, availableActions, bond, buddyChance, isTeamAssignment, newGame, reduce,
} from '../../src/core';
import type { Action, ClubId, GameEvent, GameState } from '../../src/core';
import { fight, settled } from './helpers';

const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    expect(result, JSON.stringify(a)).not.toBe(state); // 거부된 행동이 섞이면 실패
    return settled(result);
  }, s);

const index = (id: string) => COURSES.findIndex((c) => c.id === id);
const course = (s: GameState, id: string) => s.courses.find((p) => p.course === index(id))!;
const can = (s: GameState, type: Action['type']) => availableActions(s).some((a) => a.type === type);

/** 고정값을 준 1-1 첫 턴 */
function turn1(overrides: Partial<GameState> = {}): GameState {
  return {
    ...act(newGame(1), { type: 'next' }),
    abilities: { ps: 5, log: 5, lrn: 5, com: 5, soc: 5, cre: 5, foc: 5, sta: 5 },
    personality: 'intro',
    ap: 6,
    offer: null,
    ...overrides,
  };
}

/** 원하는 결과가 나오는 난수 상태를 찾는다. */
function roll(s: GameState, action: Action, want: (events: GameEvent[], after: GameState) => boolean) {
  for (let rng = 0; rng < 1000; rng++) {
    const result = reduce({ ...s, rng }, action);
    if (want(result.events, result.state)) return result.state;
  }
  throw new Error('no such roll');
}
const met = (events: GameEvent[]) => events.some((e) => e.type === 'buddy');
const ratio = (s: GameState, action: Action, hit: (events: GameEvent[], after: GameState) => boolean) => {
  let count = 0;
  for (let rng = 0; rng < 4000; rng++) {
    const result = reduce({ ...s, rng }, action);
    if (hit(result.events, result.state)) count++;
  }
  return count / 4000;
};
const net = (s: GameState, network: number) => ({ ...s, exp: { ...s.exp, network } });

/** 학기 시작 상태를 바로 만든다. */
const semesterStart = (semester: number): GameState => ({ ...newGame(5), semester, phase: 'semesterStart' });

describe('자원 (M2-1)', () => {
  test('생활비를 먼저 내고 용돈을 받는다. 미납이면 피로 +10 (D56)', () => {
    const end = (money: number) => act(turn1({ money, fatigue: 30, assignmentDone: 'direct' }), { type: 'next' });
    expect(end(10)).toMatchObject({ money: 20, fatigue: 15 });
    expect(end(9)).toMatchObject({ money: 20, fatigue: 25 });
  });

  test('AP: 체력 3, 피로 80이면 5 (D88)', () => {
    const s = turn1({ phase: 'clubFair', fatigue: 90 });
    s.abilities.sta = 3;
    expect(act(s, { type: 'next' }).ap).toBe(5);
  });

  test('개발 공부: 코딩·태그, 인프라는 해당 직군만', () => {
    const s = turn1({ personality: 'extro' });
    const be = act(s, { type: 'devStudy', job: 'be' });
    expect(be).toMatchObject({ ap: 4, fatigue: 5, exp: { coding: EFFECT.devStudy.coding, infra: EFFECT.devStudy.infra, ai: 10 + EFFECT.devStudy.ai } });
    expect(be.jobTags.be).toBe(EFFECT.devStudy.tag);
    expect(act(s, { type: 'devStudy', job: 'fe' }).exp.infra).toBe(0);
  });

  test('운동·알바·여가', () => {
    const s = turn1({ money: 30, fatigue: 20, mental: 50 });
    expect(act(s, { type: 'exercise' })).toMatchObject({ fatigue: 25, mental: 53 });
    expect(ratio(s, { type: 'exercise' }, (_, after) => after.abilities.sta === 6)).toBeCloseTo(EFFECT.exercise.sta, 1);
    expect(act(s, { type: 'work', work: 'cafe' })).toMatchObject({ money: 60, fatigue: 30 });
    expect(act(s, { type: 'leisure' })).toMatchObject({ money: 20, fatigue: 10, mental: 65, exp: { network: 0 } });
    const club = act({ ...s, clubs: { dept: null, central: 'hobby' } }, { type: 'leisure' });
    expect(club.exp.network).toBe(EFFECT.leisure.network);
  });

  test('멘헤라면 여가의 회복이 절반이고 인맥에는 효율이 붙는다 (D31)', () => {
    const s = turn1({ clubs: { dept: null, central: 'hobby' }, menhera: true, mental: 10, fatigue: 20 });
    const after = act(s, { type: 'leisure' });
    expect(after).toMatchObject({ fatigue: 15, mental: 17.5 });
    expect(after.exp.network).toBeCloseTo(EFFECT.leisure.network * 0.7);
  });

  test('과외는 학습 8 또는 평점 3.5 이상', () => {
    const tutor: Action = { type: 'work', work: 'tutor' };
    const s = turn1();
    expect(reduce(s, tutor).state).toBe(s);
    s.abilities.lrn = 8;
    expect(act(s, tutor).money).toBe(65);
  });
});

describe('동아리 (D58)', () => {
  test('갈래마다 하나, 같은 갈래는 바뀌고 학기 시작에 탈퇴할 수 있다', () => {
    let s = act(semesterStart(1), { type: 'joinClub', club: 'algo' }, { type: 'joinClub', club: 'sports' });
    expect(s.clubs).toEqual({ dept: 'algo', central: 'sports' });
    s = act(s, { type: 'joinClub', club: 'ai' });
    expect(s.clubs).toEqual({ dept: 'ai', central: 'sports' });
    expect(reduce(s, { type: 'joinClub', club: 'ai' }).state).toBe(s);
    s = act(s, { type: 'leaveClub', slot: 'central' });
    expect(s.clubs.central).toBeNull();
    expect(reduce(s, { type: 'leaveClub', slot: 'central' }).state).toBe(s);
  });

  test('박람회에서 잘못 고른 동아리를 바로 취소할 수 있다', () => {
    const s = act(turn1({ phase: 'clubFair' }), { type: 'joinClub', club: 'algo' }, { type: 'leaveClub', slot: 'dept' });
    expect(s).toMatchObject({ phase: 'clubFair', clubs: { dept: null, central: null } });
  });

  test('박람회는 next로 끝낸다', () => {
    const s = act(turn1({ phase: 'clubFair' }), { type: 'joinClub', club: 'webapp' });
    expect(s.phase).toBe('clubFair');
    expect(act(s, { type: 'next' }).phase).toBe('turn2');
  });

  test('동아리 활동: 2AP, 피로 +5, 동아리마다 턴당 1회', () => {
    const s = act(turn1({ clubs: { dept: 'algo', central: 'hobby' }, mental: 50 }), { type: 'clubActivity', slot: 'dept' });
    expect(s).toMatchObject({ ap: 4, fatigue: 5, exp: { network: CLUBS.algo.network, coding: CLUBS.algo.exp![1] } });
    expect(reduce(s, { type: 'clubActivity', slot: 'dept' }).state).toBe(s);
    expect(act(s, { type: 'clubActivity', slot: 'central' })).toMatchObject({ mental: 62, exp: { network: CLUBS.algo.network + CLUBS.hobby.network } });
  });

  test.each(Object.keys(CLUBS) as ClubId[])('%s: 인맥과 확률 능력치', (id) => {
    const { slot, network, ability } = CLUBS[id];
    const s = turn1({ clubs: { dept: null, central: null, [slot]: id } });
    const action: Action = { type: 'clubActivity', slot };
    expect(act(s, action).exp.network).toBe(network);
    for (const [name, chance] of ability) {
      expect(ratio(s, action, (_, after) => after.abilities[name] === 6)).toBeCloseTo(chance, 1);
    }
  });

  test('활동한 학기만 센다. 가입만 해서는 세지 않는다 (D58)', () => {
    const end = (s: GameState) => act({ ...s, phase: 'final', courses: [] }, { type: 'next' });
    const member = turn1({ clubs: { dept: 'algo', central: null } });
    expect(end(member).clubSemesters).toBe(0);
    const active = end(act(member, { type: 'clubActivity', slot: 'dept' }));
    expect(active).toMatchObject({ clubSemesters: 1, clubActive: false });
  });

  test('외향은 동아리·팀 프로젝트에서 경험 +10%, 피로 -3 (D35)', () => {
    const s = act(turn1({ personality: 'extro', clubs: { dept: 'algo', central: null } }), { type: 'clubActivity', slot: 'dept' });
    expect(s.exp).toMatchObject({ network: Math.round(CLUBS.algo.network * 1.1 * 100) / 100, coding: 1.98 });
    expect(s.fatigue).toBe(2);
  });
});

describe('공부 장소와 족보 (D27)', () => {
  const room: Action = { type: 'studyAll', place: 'clubRoom' };
  const member = turn1({ clubs: { dept: 'algo', central: null }, mental: 50, personality: 'extro' });
  const found = (events: GameEvent[]) => events.some((e) => e.type === 'cheatsheet');

  test('동아리방은 동아리원만', () => {
    const s = turn1();
    expect(reduce(s, room).state).toBe(s);
  });

  test('동아리방: 멘탈 +8, 인맥, 30%는 놀아서 준비도가 덜 오른다', () => {
    const before = course(member, 'discrete_math').readiness!;
    const gain = (after: GameState) => course(after, 'discrete_math').readiness! - before;
    const s = act(member, room);
    expect(s).toMatchObject({ mental: 58, exp: { network: PLACE.clubRoom.network } });
    const gains = [PLACE.clubRoom.slackRate, PLACE.clubRoom.rate].map((rate) => Math.round(EFFECT.studyAll.readiness * rate * 100) / 100);
    expect(gains.some((g) => Math.abs(g - gain(s)) < 0.01)).toBe(true);
    expect(ratio(member, room, (_, after) => Math.abs(gain(after) - gains[0]) < 0.01)).toBeCloseTo(0.3, 1);
  });

  test('동아리방의 인맥에도 내향 +10% (D35)', () => {
    expect(act({ ...member, personality: 'intro' }, room).exp.network).toBe(1.98);
  });

  test('족보 확률 15% + 인맥/4, 중앙만이면 절반', () => {
    // 인맥은 이번 공부의 +3까지 반영된다
    expect(ratio(member, room, found)).toBeCloseTo(0.1575, 1);
    expect(ratio(net(member, 77), room, found)).toBeCloseTo(0.35, 1);
    const central = net({ ...member, clubs: { dept: null, central: 'reading' } }, 77);
    expect(ratio(central, room, found)).toBeCloseTo(0.175, 1);
  });

  test('족보는 그 과목의 다음 시험에서 +15 하고 사라진다', () => {
    const s = turn1({ cheatsheets: [index('discrete_math')], assignmentDone: 'direct' });
    const after = act(s, { type: 'next' });
    const p = course(after, 'discrete_math');
    expect(Math.abs(p.midterm! - p.readiness! - 15)).toBeLessThanOrEqual(5);
    expect(after.cheatsheets).toEqual([]);
  });
});

describe('좋은 동료와 제안 (D59)', () => {
  const team: Action = { type: 'teamProject', job: 'be' };
  const s = turn1({ personality: 'intro', mental: 60 });

  test('인연 = 인맥×0.6 + 사회성×2, 동료 확률 10% + 인연×0.6%p', () => {
    expect(bond(net(s, 50))).toBe(40);
    expect(ratio(net(s, 50), team, met)).toBeCloseTo(0.34, 1);
    expect(ratio(net(s, 0), team, met)).toBeCloseTo(0.16, 1);
    expect(buddyChance(net(s, 50))).toBeCloseTo(0.34);
  });

  test('팀 프로젝트: 혼자면 멘탈 -6, 동료를 만나면 절반에 성장 +30%', () => {
    const alone = roll(s, team, (e) => !met(e) && !e.some((x) => x.type === 'freeRider'));
    const together = roll(s, team, met);
    expect(alone).toMatchObject({ ap: 3, mental: 54, fatigue: 10 });
    expect(alone.exp).toMatchObject({ project: 3, teamwork: 4.8, coding: 1.2, network: 2.4 });
    expect(together).toMatchObject({ mental: 57, fatigue: 5 });
    expect(together.exp).toMatchObject({ project: 3.9, teamwork: 6.24 });
    expect(together.jobTags.be).toBe(3.12);
  });

  test('팀 과목 과제에서 동료를 만나면 점수 +5, 팀 과목이 아니면 없다', () => {
    // 과제 대상은 보스 과목이라, 팀 과목이 대상인 캡스톤으로 확인한다
    const p = { course: index('capstone_1'), readiness: 40, prep: 0, assignment: null, midterm: null, final: null, blank: false, retake: false };
    const t: GameState = { ...s, semester: 6, courses: [p] };
    const direct: Action = { type: 'assignment', mode: 'direct' };
    expect(course(roll(t, direct, met), 'capstone_1')).toMatchObject({ assignment: 81, readiness: 59.5 });
    expect(course(roll(t, direct, (e) => !met(e) && !e.some((x) => x.type === 'freeRider')), 'capstone_1')).toMatchObject({ assignment: 76, readiness: 55 });
    expect(ratio(s, direct, met)).toBe(0);
    expect(isTeamAssignment(t)).toBe(true);
    expect(isTeamAssignment(s)).toBe(false);
  });

  test('제안은 턴 시작에 10% + 인연×0.6%p (D61)', () => {
    const fair = net(turn1({ phase: 'clubFair' }), 50);
    const offered = (e: GameEvent[]) => e.some((x) => x.type === 'offer');
    expect(ratio(fair, { type: 'next' }, offered)).toBeCloseTo(0.34, 1);
  });

  test('팀 프로젝트 제안: 2AP, 동료 확정', () => {
    const offered = { ...s, offer: 'teamProject' as const };
    const after = act(offered, { type: 'acceptOffer', job: 'be' });
    expect(after).toMatchObject({ ap: 4, mental: 57, offer: null });
    expect(after.exp.project).toBe(3.9);
    expect(reduce(offered, { type: 'acceptOffer', course: 0 }).state).toBe(offered);
  });

  test('그룹 스터디 제안: 1AP, 준비도 +15, 멘탈 +5, 인맥 +3', () => {
    const offered = { ...s, offer: 'groupStudy' as const };
    const id = index('discrete_math');
    const after = act(offered, { type: 'acceptOffer', course: id });
    expect(course(after, 'discrete_math').readiness).toBe(course(s, 'discrete_math').readiness! + 15);
    expect(after).toMatchObject({ ap: 5, mental: 65, exp: { network: GROUP_STUDY.network } });
    // 동료 보너스가 없는 활동이라 buddy 알림도 없다(D62)
    expect(reduce(offered, { type: 'acceptOffer', course: id }).events).toEqual([]);
  });

  test('거절은 손해가 없고, 턴이 끝나면 제안이 사라진다', () => {
    const offered = { ...s, offer: 'groupStudy' as const };
    expect(act(offered, { type: 'declineOffer' })).toEqual(s);
    expect(act({ ...offered, assignmentDone: 'direct' }, { type: 'next' }).offer).toBeNull();
    expect(reduce(s, { type: 'declineOffer' }).state).toBe(s);
  });
});

describe('AI에 맡긴 과제의 시험 벌점 (D68)', () => {
  test.each([['direct', 0], ['assist', 5], ['delegate', 15]] as const)('%s: 과제 과목만 -%i', (mode, penalty) => {
    // 같은 난수 상태로 방식 표시만 바꿔 비교한다. 1-1 턴1의 과제 과목은 기초컴퓨터프로그래밍
    const end = (done: 'direct' | typeof mode) => act(turn1({ assignmentDone: done }), { type: 'next' });
    const [base, after] = [end('direct'), end(mode)];
    expect(course(base, 'basic_prog').midterm! - course(after, 'basic_prog').midterm!).toBeCloseTo(penalty, 1);
    expect(course(after, 'discrete_math').midterm).toBe(course(base, 'discrete_math').midterm);
  });

  test('기말에도 이번 턴의 과제 과목에 적용하고, 평소 점수는 그대로다', () => {
    const end = (done: 'direct' | 'delegate') =>
      act(turn1({ phase: 'turn2', assignmentDone: done }), { type: 'next' });
    const [base, after] = [end('direct'), end('delegate')];
    expect(course(base, 'discrete_math').final! - course(after, 'discrete_math').final!).toBeCloseTo(15, 1);
    expect(course(after, 'discrete_math').prep).toBe(course(base, 'discrete_math').prep);
    expect(course(after, 'basic_prog').final).toBe(course(base, 'basic_prog').final);
  });
});

describe('수강신청과 성적 (M2-3)', () => {
  const register = (semester: number) => act(semesterStart(semester), { type: 'next' });
  const toggle = (id: string): Action => ({ type: 'toggleElective', course: index(id) });
  const ids = (s: GameState) => s.courses.map((p) => COURSES[p.course].id);

  test('전필·교양은 자동, 1-2는 전선 0~1개', () => {
    const s = register(1);
    expect(ids(s)).toEqual(['computer_systems', 'math_2', 'applied_prog', 'history_critical', 'gened_1_2']);
    expect(course(s, 'computer_systems').readiness).toBe(20 + 2 * s.abilities.lrn);
    expect(course(s, 'math_2').readiness).toBeNull();
    expect(can(s, 'next')).toBe(true);
    expect(ids(act(s, toggle('oss_intro')))).toContain('oss_intro');
  });

  test('2-1은 전선 2~4개, 21학점까지. P/NP 세미나는 따로다(D145)', () => {
    let s = register(2);
    expect(can(s, 'next')).toBe(false);
    s = act(s, toggle('oop_cpp'));
    expect(can(s, 'next')).toBe(false);
    s = act(s, toggle('oop_java'), toggle('linear_algebra'), toggle('creative_design'));
    expect(can(s, 'next')).toBe(true);
    expect(s.courses.reduce((sum, p) => sum + COURSES[p.course].credits, 0)).toBe(21);
    // 5개째는 거부, 빼는 것은 가능
    expect(availableActions(s).filter((a) => a.type === 'toggleElective' && !COURSES[a.course].pass)).toHaveLength(4);
    expect(ids(act(s, toggle('oop_cpp')))).not.toContain('oop_cpp');
  });

  test('다른 학기 과목은 신청할 수 없다', () => {
    const s = register(2);
    expect(reduce(s, toggle('graphics')).state).toBe(s);
  });

  test.each([
    [1, ['applied_prog', 'computer_systems']],
    [2, ['data_structures', 'computer_arch']],
    [3, ['algorithms', 'algorithms']],
  ])('학기 %i의 과제 대상은 중간·기말 보스 과목 (D42)', (semester, expected) => {
    let s = register(semester);
    // 팀 과목이 아닌 전선을 고른다(D60은 아래에서 따로 확인)
    const plain = availableActions(s)
      .filter((x) => x.type === 'toggleElective' && !COURSES[x.course].team)
      .slice(0, semester === 1 ? 0 : 2);
    for (const a of plain) s = act(s, a);
    const targets: string[] = [];
    s = act(s, { type: 'next' });
    targets.push(COURSES[assignmentCourse(s)!].id);
    s = act(fight(act(s, { type: 'assignment', mode: 'delegate' }, { type: 'next' })), { type: 'next' });
    targets.push(COURSES[assignmentCourse(s)!].id);
    expect(targets).toEqual(expected);

    s = act(fight(act(s, { type: 'assignment', mode: 'delegate' }, { type: 'next' })), { type: 'next' });
    expect(s.phase).toBe('grades');
    const scores = s.history.filter((h) => h.score !== null);
    expect(scores).toHaveLength(s.courses.filter((p) => p.readiness !== null).length);
  });

  test.each<[number, string[], string, string]>([
    [1, ['oss_intro'], 'oss_intro', 'computer_systems'],
    [1, [], 'applied_prog', 'computer_systems'],
    [2, ['oop_cpp', 'creative_design'], 'creative_design', 'computer_arch'],
  ])('학기 %i, 전선 %j: 턴1 과제 %s, 턴2 %s (D60)', (semester, electives, first, second) => {
    let s = act(register(semester), ...electives.map(toggle), { type: 'next' });
    expect(COURSES[assignmentCourse(s)!].id).toBe(first);
    expect(isTeamAssignment(s)).toBe(COURSES[index(first)].team === true);
    s = act(fight(act(s, { type: 'assignment', mode: 'delegate' }, { type: 'next' })), { type: 'next' });
    expect(COURSES[assignmentCourse(s)!].id).toBe(second);
  });

  test('전선을 이수하면 직무 태그가 평점만큼 오른다', () => {
    const p = { course: index('graphics'), readiness: 100, prep: 100, assignment: 100, midterm: 100, final: 100, blank: false, retake: false };
    const s: GameState = { ...newGame(1), semester: 3, phase: 'final', courses: [p] };
    expect(act(s, { type: 'next' }).jobTags.fe).toBe(4);
  });
});
