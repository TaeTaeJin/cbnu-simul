import { describe, expect, test } from 'vitest';
import { EXP_MAX, MATCHUP, MOMENTUM, STYLES } from '../../src/data/balance';
import { BOSSES, SPECIALS } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { decodeSave, dodgeSpec, encodeSave, matchup, newGame, reduce } from '../../src/core';
import type { Action, CourseProgress, GameState } from '../../src/core';
import { settled } from './helpers';

const act = (s: GameState, ...actions: Action[]) => actions.reduce((state, a) => {
  const result = reduce(state, a).state;
  return settled(result);
}, s);
const solve: Action = { type: 'battle', command: 'solve' };
const plan: Action = { type: 'battle', command: 'plan' };
const next: Action = { type: 'next' };
const progress = (id: string, readiness: number): CourseProgress => ({
  course: COURSES.findIndex((c) => c.id === id), readiness,
  prep: 0, assignment: null, midterm: null, final: null, blank: false, retake: false,
});
/** 그 보스의 시험 직전에서 보스전을 연다 */
function battle(pattern: string, extra: Partial<GameState> = {}): GameState {
  const boss = BOSSES.find((b) => b.pattern === pattern)!;
  const course = COURSES.find((c) => c.id === boss.course)!;
  const s: GameState = {
    ...newGame(5), semester: course.semester, track: course.reqFor ?? 'sw', phase: boss.exam === 'midterm' ? 'turn1' : 'turn2', half: 2,
    courses: [progress(course.id, 60)], ...extra,
  };
  const opened = act(s, next);
  expect(BOSSES[opened.battle!.boss].pattern).toBe(pattern);
  return opened;
}

describe('풀이 방식 (D110)', () => {
  test('몰아 풀기는 피해와 탄막이 크고, 검토는 작으며 잃은 HP를 되찾는다', () => {
    const s = battle('stackQueue', { mental: 80 });
    // 상성(D158)을 빼고 방식만 견준다
    const pure = (command: 'solve' | 'rush' | 'check', state: GameState) => {
      const { favors, resists } = matchup(state, state.battle!.boss);
      const after = 100 - act(state, { type: 'battle', command }).battle!.bossHp;
      return after / (command === favors ? MATCHUP.favored[command] / STYLES[command].damage : command === resists ? MATCHUP.resisted : 1);
    };
    const [a, rush, check] = (['solve', 'rush', 'check'] as const).map((command) => act(s, { type: 'battle', command }));
    expect(pure('rush', s)).toBeGreaterThan(pure('solve', s));
    expect(pure('check', s)).toBeLessThan(pure('solve', s));
    expect(dodgeSpec(rush)!.bulletRate).toBe(STYLES.rush.bulletRate);
    expect(dodgeSpec(check)!.bulletRate).toBe(STYLES.check.bulletRate);
    expect(dodgeSpec(rush)!.bulletSpeed).toBeGreaterThan(dodgeSpec(a)!.bulletSpeed);
    const hurt = act(a, { type: 'dodge', hits: 3, shards: 0 });
    const healed = act(hurt, { type: 'battle', command: 'check' });
    expect(healed.battle!.hp).toBe(Math.min(85, hurt.battle!.hp + STYLES.check.heal));
  });
});

describe('특수 규칙', () => {
  test('조기 종료는 회피를 건너뛰고, 백업 영상은 첫 피격을 막는다', () => {
    const skipped = act(battle('overfitSpiral'), plan);
    expect(skipped.battle).toMatchObject({ step: 'command', turn: 2 });
    const backup = act(battle('errorFall'), plan);
    expect(dodgeSpec(backup)!.shield).toBe(1);
    const after = act(backup, { type: 'dodge', hits: 2, shards: 0 });
    expect(after.battle!.hp).toBe(backup.battle!.hp - BOSSES[backup.battle!.boss].damage);
  });

  test('선점은 회피가 짧고, 데모는 협업 경험만큼 더 깎는다', () => {
    expect(dodgeSpec(act(battle('deadlockWalls'), plan))!.durationMs).toBe(14000);
    const none = act(battle('questionVolley'), plan);
    const team = act(battle('questionVolley', { exp: { ...newGame(5).exp, teamwork: 150 } }), plan);
    expect(none.battle!.bossHp - team.battle!.bossHp).toBeCloseTo(150 * SPECIALS.demo.bonus!.per);
  });
});

describe('기세 (D112)', () => {
  test('보스 점수와 준비도의 차이가 같은 시험의 다른 과목에 붙는다', () => {
    const courses = [progress('data_structures', 40), progress('computer_systems', 50)];
    let s = act({ ...newGame(2), semester: 2, phase: 'turn1', half: 2, courses }, next);
    const other = () => s.courses.find((p) => p.course === courses[1].course)!.midterm!;
    const before = other();
    while (s.battle) s = act(s, s.battle.step === 'command' ? solve : { type: 'dodge', hits: 0, shards: 5 });
    const score = s.courses.find((p) => p.course === courses[0].course)!.midterm!;
    expect(score).toBeGreaterThan(40);
    expect(other()).toBeCloseTo(Math.min(100, before + Math.min(MOMENTUM.max, (score - 40) * MOMENTUM.rate)), 1);
  });
});

test('경험은 200까지 오르고 저장된다 (D114)', () => {
  const s: GameState = { ...newGame(1), semester: 2, phase: 'turn1', half: 2, ap: 7, exp: { ...newGame(1).exp, project: 199 } };
  const after = act(s, { type: 'project', job: 'be' });
  expect(after.exp.project).toBeGreaterThan(199);
  expect(after.exp.project).toBeLessThanOrEqual(EXP_MAX);
  const loaded = decodeSave(encodeSave(after));
  expect(loaded.ok && loaded.state.exp.project).toBe(after.exp.project);
});
