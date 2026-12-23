// 페르소나 2차 반영: 진로 공고(D126), 풀이 방식 상성(D127), 규칙을 바꾸는 공부법(D128)
import { describe, expect, test } from 'vitest';
import { BATTLE, MATCHUP, STYLES } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { METHODS } from '../../src/data/methods';
import { activityNeeds, availableActions, bossOutlook, decodeSave, dodgeSpec, encodeSave, matchup, newGame, reduce } from '../../src/core';
import type { Action, GameEvent, GameState, MethodId, SolveStyle } from '../../src/core';

const run = (s: GameState, action: Action): { state: GameState; events: GameEvent[] } => {
  const result = reduce(s, action);
  expect(result.state, JSON.stringify(action)).not.toBe(s);
  if (result.state.event) result.state = { ...result.state, event: null }; // 랜덤 카드는 치우고 간다
  return result;
};
const act = (s: GameState, action: Action) => run(s, action).state;
/** 학기 시작까지 넘긴 그 학기의 상태 */
const semesterStart = (semester: number, over: Partial<GameState> = {}): GameState => {
  let s: GameState = { ...newGame(7), semester: semester - 1, phase: 'grades', track: 'sw', ...over };
  for (let k = 0; k < 10 && s.phase !== 'semesterStart'; k++) {
    const actions = availableActions(s);
    s = act(s, actions.find((a) => a.type === 'vacation') ?? { type: 'next' });
  }
  expect(s).toMatchObject({ phase: 'semesterStart', semester });
  return s;
};
/** 선택 보스(해커톤) 앞 */
const inBattle = (methods: MethodId[] = [], over: Partial<GameState> = {}): GameState => {
  const s: GameState = { ...newGame(3), semester: 2, phase: 'turn1', half: 2, methods, mental: 80, ...over };
  s.activities = [{ id: 'hackathon', turns: 1 }];
  let now = act(s, { type: 'next' });
  if (!now.battle) now = act(now, { type: 'next' });
  expect(now.battle).not.toBeNull();
  return now;
};

describe('D126 공고', () => {
  test('3-1부터 첫 장은 인턴이나 학부연구생이고 2장이다. 진로를 정하면 그쪽을 따른다', () => {
    expect(semesterStart(3).postings.length).toBe(1);
    expect(semesterStart(4).postings).toMatchObject({ 0: 'intern', length: 2 });
    expect(semesterStart(5).postings[0]).toBe('researcher');
    expect(semesterStart(5, { career: 'job' }).postings[0]).toBe('intern');
    expect(semesterStart(4, { failed: ['intern'] }).postings[0]).toBe('researcher');
  });

  test('4-1에 진로를 정하면 그 자리의 공고가 바뀐다', () => {
    const s = semesterStart(6);
    expect(s.postings[0]).toBe('intern');
    expect(act(s, { type: 'setCareer', career: 'grad' }).postings[0]).toBe('researcher');
  });

  test('조건과 지금 값, 선택 보스의 예상 준비도를 알려 준다', () => {
    const s = newGame(1);
    s.exp.coding = 12;
    expect(activityNeeds(s, 'intern')[0]).toEqual({ id: 'coding', need: 50, now: 12 });
    s.exp.project = 20;
    expect(bossOutlook(s, 'contest')).toEqual({ pass: 60, readiness: 44 });
    s.exp.project = 150;
    expect(bossOutlook(s, 'contest')!.readiness).toBe(100);
    expect(bossOutlook(s, 'intern')).toBeNull();
  });
});

describe('D127 상성', () => {
  test('판마다 바뀌고, 같은 판에서는 같고, 여섯 조합이 고르다 (D158)', () => {
    const count: Record<string, number> = {};
    for (let seed = 0; seed < 600; seed++) {
      BOSSES.forEach((_, boss) => {
        const { favors, resists } = matchup({ seed }, boss);
        expect(favors).not.toBe(resists);
        expect(matchup({ seed }, boss)).toEqual({ favors, resists });
        count[favors + resists] = (count[favors + resists] ?? 0) + 1;
      });
    }
    const expected = (600 * BOSSES.length) / 6;
    expect(Object.keys(count)).toHaveLength(6);
    for (const n of Object.values(count)) expect(Math.abs(n - expected)).toBeLessThan(expected * 0.1);
  });

  test('풀이 피해에 상성 배율이 붙는다', () => {
    const s = inBattle();
    const boss = matchup(s, s.battle!.boss);
    const damage = (command: SolveStyle) => {
      const e = run(s, { type: 'battle', command }).events.find((x) => x.type === 'attack');
      return (e as { damage: number }).damage / STYLES[command].damage;
    };
    const plain = (['solve', 'rush', 'check'] as const).find((c) => c !== boss.favors && c !== boss.resists)!;
    expect(damage(boss.favors) / damage(plain))
      .toBeCloseTo(MATCHUP.favored[boss.favors] / STYLES[boss.favors].damage, 2);
    expect(damage(boss.resists) / damage(plain)).toBeCloseTo(MATCHUP.resisted, 2);
  });
});

describe('D128 공부법', () => {
  const dodge = (s: GameState) => act(s, { type: 'battle', command: 'solve' });

  test('스치기와 지우개는 화면에 표시를 넘기고, 넓은 책상은 칸을 키운다', () => {
    const plain = dodgeSpec(dodge(inBattle()))!;
    expect(plain.graze).toBeUndefined();
    expect(plain.eraser).toBeUndefined();
    const spec = dodgeSpec(dodge(inBattle(['graze', 'eraser', 'bigDesk'])))!;
    expect(spec).toMatchObject({ graze: true, eraser: true, maxShards: BATTLE.shard.max });
    expect(spec.boxWidth).toBeCloseTo(plain.boxWidth * METHODS.bigDesk.value, 1);
    expect(spec.boxHeight).toBeCloseTo(plain.boxHeight * METHODS.bigDesk.value, 1);
  });

  test('스치기가 있으면 조각을 상한의 두 배까지 보내도 받고 상한에서 자른다', () => {
    const over: Action = { type: 'dodge', hits: 0, shards: BATTLE.shard.max + 2 };
    const s = dodge(inBattle());
    expect(reduce(s, over).state).toBe(s);
    expect(act(dodge(inBattle(['graze'])), over).battle!.shards).toBe(BATTLE.shard.max);
  });

  test('기사회생은 보스전마다 한 번 25로 버틴다', () => {
    const down: Action = { type: 'dodge', hits: 5, shards: 0 }; // 해커톤은 타이밍이라 다섯 번까지 틀린다
    const weak = (methods: MethodId[]) => {
      const s = dodge(inBattle(methods));
      s.battle!.hp = 3;
      return s;
    };
    expect(act(weak([]), down).battle).toBeNull();
    const first = run(weak(['secondWind']), down);
    expect(first.events).toContainEqual({ type: 'revived', hp: 25 });
    expect(first.state.battle).toMatchObject({ hp: 25, revived: true });
    const again = dodge(first.state);
    again.battle!.hp = 3;
    expect(act(again, down).battle).toBeNull();
  });

  test('새 공부법은 저장에 남는다', () => {
    const s = { ...newGame(1), methods: ['graze', 'eraser', 'bigDesk', 'secondWind'] as MethodId[] };
    const loaded = decodeSave(encodeSave(s));
    expect(loaded.ok && loaded.state.methods).toEqual(s.methods);
  });
});
