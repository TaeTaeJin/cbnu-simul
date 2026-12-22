import { describe, expect, test } from 'vitest';
import { BATTLE, SHOP, MATCHUP } from '../../src/data/balance';
import { BOSSES, SPECIALS } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { availableActions, decodeSave, dodgeSpec, encodeSave, newGame, reduce } from '../../src/core';
import type { Action, GameEvent, GameState } from '../../src/core';
import { fight } from './helpers';

const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    expect(result, JSON.stringify(a)).not.toBe(state);
    return result.event ? { ...result, event: null } : result; // 랜덤 카드는 치우고 간다
  }, s);
const rejected = (s: GameState, a: Action) => expect(reduce(s, a).state, JSON.stringify(a)).toBe(s);
const load = (raw: string) => {
  const result = decodeSave(raw);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};

const solve: Action = { type: 'battle', command: 'solve' };
const plan: Action = { type: 'battle', command: 'plan' };
const giveUp: Action = { type: 'battle', command: 'giveUp' };
const dodge = (hits = 0, shards = 0): Action => ({ type: 'dodge', hits, shards });
const index = (id: string) => COURSES.findIndex((c) => c.id === id);
const course = (s: GameState, id: string) => s.courses.find((p) => p.course === index(id))!;
const bossName = (s: GameState) => BOSSES[s.battle!.boss].name;

/** 그 학기의 첫 행동 턴. 전선은 앞의 것부터 고른다. */
function turn1(semester: number, overrides: Partial<GameState> = {}): GameState {
  let s = act({ ...newGame(1), semester, phase: 'semesterStart' }, { type: 'next' });
  while (!availableActions(s).some((a) => a.type === 'next')) {
    s = act(s, availableActions(s).find((a) => a.type === 'toggleElective' && !s.courses.some((p) => p.course === a.course))!);
  }
  return { ...act(s, { type: 'next' }), offer: null, ...overrides };
}
/** 중간 보스전 */
const midterm = (semester = 2, overrides: Partial<GameState> = {}) => act(turn1(semester, overrides), { type: 'next' });

describe('보스전 흐름 (D82, D83)', () => {
  test('1-2부터 2-2까지 시험마다 보스 6개가 순서대로 나온다', () => {
    const seen: string[] = [];
    for (const semester of [1, 2, 3]) {
      let s = midterm(semester);
      seen.push(bossName(s));
      expect(s.courses.find((p) => p.course === s.battle!.course)!.midterm).toBeNull();
      s = act(fight(s), { type: 'next' });
      s = act(s, { type: 'next' });
      seen.push(bossName(s));
      s = act(fight(s), { type: 'next' });
      expect(s.phase).toBe('grades');
    }
    expect(seen).toEqual(BOSSES.slice(0, 6).map((b) => b.name));
  });

  test('보스가 없는 학기는 자동 판정만 한다', () => {
    expect(turn1(0).battle).toBeNull();
    expect(act(turn1(0), { type: 'next' }).battle).toBeNull();
    const late = act({ ...newGame(1), semester: 4, phase: 'turn1' }, { type: 'next' });
    expect(late).toMatchObject({ phase: 'midterm', battle: null });
    expect(availableActions(late)).toEqual([{ type: 'next' }]);
  });

  test('(커맨드 → 회피) 3턴. 그동안 next는 없고, 끝나면 점수를 기록한다', () => {
    let s = midterm();
    const id = s.battle!.course;
    const events: GameEvent[] = [];
    for (let turn = 1; turn <= 3; turn++) {
      expect(s.battle).toMatchObject({ turn, step: 'command' });
      expect(availableActions(s).map((a) => a.type)).toEqual(Array(5).fill('battle')); // 풀이·몰아 풀기·검토·전략·백지
      rejected(s, { type: 'next' });
      rejected(s, dodge());
      expect(dodgeSpec(s)).toBeNull();
      s = act(s, solve);
      expect(availableActions(s)).toEqual([dodge()]);
      rejected(s, solve);
      const result = reduce(s, dodge(1, 1));
      events.push(...result.events);
      s = result.state;
    }
    const score = s.courses.find((p) => p.course === id)!.midterm!;
    expect(s.battle).toBeNull();
    expect(events.find((e) => e.type === 'battleEnd')).toEqual({ type: 'battleEnd', course: id, exam: 'midterm', score, reason: 'turns' });
    expect(availableActions(s)).toEqual([{ type: 'next' }]);
  });

  test('dodge는 가능한 범위만 받는다', () => {
    const s = act(midterm(), solve);
    const max = dodgeSpec(s)!.maxHits;
    expect(max).toBe(9);
    for (const [hits, shards] of [[-1, 0], [max + 1, 0], [0.5, 0], [0, -1], [0, 6], [0, 1.5], [NaN, 0]]) {
      rejected(s, dodge(hits, shards));
    }
    act(s, dodge(max, 5));
  });

  test('보스 HP를 다 깎으면 회피 없이 끝나고 100점', () => {
    const s = midterm(2, { abilities: { ...newGame(1).abilities, ps: 20 } });
    const { state, events } = reduce({ ...s, battle: { ...s.battle!, bossHp: 10 } }, solve);
    expect(state.battle).toBeNull();
    expect(course(state, 'data_structures').midterm).toBe(100);
    expect(events.find((e) => e.type === 'battleEnd')).toMatchObject({ reason: 'cleared', score: 100 });
  });

  test('HP = max(30, 멘탈). 잃은 HP의 30%가 멘탈에서 빠지고, 0이면 그 점수로 끝난다', () => {
    const low = midterm(2, { mental: 10 });
    expect(low.battle).toMatchObject({ hp: 30, startHp: 30 });
    const s = midterm(2, { mental: 70 });
    const after = act(s, solve, dodge(2));
    const damage = BOSSES[s.battle!.boss].damage;
    expect(after.battle!.hp).toBe(70 - 2 * damage);
    expect(after.mental).toBe(70); // 끝날 때 반영
    expect(act(after, solve, dodge(), solve, dodge()).mental).toBeCloseTo(70 - 2 * damage * 0.3);
    const dead = act(low, solve);
    const { state, events } = reduce(dead, dodge(9));
    expect(events.find((e) => e.type === 'battleEnd')).toMatchObject({ reason: 'down', score: Math.round((100 - dead.battle!.bossHp) * 100) / 100 });
    expect(state).toMatchObject({ battle: null, mental: 1, menhera: true });
  });

  test('피해 공식: 핵심 능력치·준비도가 높을수록 크다', () => {
    const at = (ability: number, readiness: number) => {
      const s = midterm();
      const state = { ...s, abilities: { ...s.abilities, ps: ability }, battle: { ...s.battle!, readiness } };
      return 100 - act(state, solve).battle!.bossHp;
    };
    const { base, ability, readiness, spread } = BATTLE.damage;
    const { favors, resists } = BOSSES[midterm().battle!.boss];
    const matchup = (favors === 'solve' ? MATCHUP.favored.solve : resists === 'solve' ? MATCHUP.resisted : 1) * MATCHUP.scale;
    const expected = (base + 10 * ability + 50 * readiness) * BATTLE.difficulty[4] * matchup;
    expect(at(10, 50)).toBeGreaterThanOrEqual(expected * (1 - spread) - 0.01);
    expect(at(10, 50)).toBeLessThanOrEqual(expected * (1 + spread) + 0.01);
    expect(at(14, 50)).toBeGreaterThan(at(10, 50));
    expect(at(10, 80)).toBeGreaterThan(at(10, 50));
  });

  test('정답 조각은 다음 풀이를 조각당 8% 키우고 40%에서 멈춘다', () => {
    const s = act(midterm(), solve);
    const second = (shards: number) => {
      const before = act(s, dodge(0, shards));
      return before.battle!.bossHp - act(before, solve).battle!.bossHp;
    };
    expect(second(5) / second(0)).toBeCloseTo(1.4, 2);
    expect(second(2) / second(0)).toBeCloseTo(1.16, 2);
  });

  /** 마지막 회피만 남은 상태 */
  const last = () => act(midterm(2, { mental: 100 }), solve, dodge(), solve, dodge(), solve);
  const ended = (s: GameState, a: Action) => reduce(s, a).events.find((e) => e.type === 'battleEnd');

  test('마지막 회피의 조각은 검산으로 조각당 보스 HP 2를 깎는다', () => {
    const s = last();
    const dealt = 100 - s.battle!.bossHp;
    expect(ended(s, dodge(0, 0))).toMatchObject({ reason: 'turns', score: Math.round(dealt * 100) / 100 });
    expect(ended(s, dodge(0, 5))).toMatchObject({ reason: 'turns', score: Math.round((dealt + 10) * 100) / 100 });
  });

  test('검산으로 HP가 0이 되면 cleared', () => {
    const s = last();
    const nearly = { ...s, battle: { ...s.battle!, bossHp: 4 } };
    expect(ended(nearly, dodge(0, 2))).toMatchObject({ reason: 'cleared', score: 100 });
  });

  test('HP가 0이 되어 끝나면 검산은 없다', () => {
    const s = last();
    const weak = { ...s, battle: { ...s.battle!, hp: 1 } };
    expect(ended(weak, dodge(1, 5))).toMatchObject({ reason: 'down', score: Math.round((100 - s.battle!.bossHp) * 100) / 100 });
  });

  test('백지 제출: 풀이를 한 뒤에 내도 그 시험 0점, 과목 점수는 49 이하(F)', () => {
    const s = act(midterm(2), solve, dodge(0, 3));
    expect(s.battle!.bossHp).toBeLessThan(100);
    const { state, events } = reduce(s, giveUp);
    expect(events.find((e) => e.type === 'battleEnd')).toMatchObject({ reason: 'blank', score: 0 });
    expect(course(state, 'data_structures')).toMatchObject({ midterm: 0, blank: true });
    const done = fight(act(state, { type: 'next' }, { type: 'next' }));
    const perfect = { ...done, courses: done.courses.map((p) => (p.readiness === null ? p : { ...p, prep: 100, assignment: 100, final: 100 })) };
    const grades = act(perfect, { type: 'next' });
    expect(grades.history.find((h) => h.course === index('data_structures'))!.score).toBe(BATTLE.blankCap);
  });

  test('AI에 맡긴 과제의 벌점은 보스전 준비도에도 적용한다 (D68)', () => {
    const at = (assignmentDone: 'direct' | 'delegate') => midterm(2, { assignmentDone, courses: turn1(2).courses.filter((p) => !COURSES[p.course].team) });
    expect(at('direct').battle!.readiness - at('delegate').battle!.readiness).toBe(15);
  });

  test('족보는 준비도 +15와 미리 보기. 보스전이 끝나면 없어진다', () => {
    const plain = midterm();
    const s = midterm(2, { cheatsheets: [index('data_structures')] });
    expect(s.battle!.readiness).toBe(plain.battle!.readiness + 15);
    expect(s.battle!.cheatsheet).toBe(true);
    expect(s.cheatsheets).toHaveLength(1);
    expect(fight(s).cheatsheets).toEqual([]);
  });
});

describe('dodgeSpec (D1, D64)', () => {
  const spec = (s: GameState) => dodgeSpec(act(s, solve))!;
  const ready = (readiness: number) => {
    const s = midterm();
    return { ...s, battle: { ...s.battle!, readiness } };
  };

  test('준비도가 높으면 박스는 넓고 탄은 느리다', () => {
    const [low, high] = [spec(ready(30)), spec(ready(90))];
    expect(high.boxWidth).toBeGreaterThan(low.boxWidth);
    expect(high.boxHeight).toBeGreaterThan(low.boxHeight);
    expect(high.bulletSpeed).toBeLessThan(low.bulletSpeed);
    expect(low).toMatchObject({ durationMs: 7000, bulletRate: 1, preview: false, pattern: 'stackQueue' });
  });

  test('박스는 150+준비도×1.1, 110+준비도×0.3이고 넓혀도 340×250을 넘지 않는다', () => {
    expect(spec(ready(50))).toMatchObject({ boxWidth: 205, boxHeight: 125 });
    const s = midterm(3, { mental: 100 });
    const wide = dodgeSpec(act({ ...s, battle: { ...s.battle!, readiness: 100 } }, plan))!;
    expect(wide).toMatchObject({ boxWidth: 325, boxHeight: 175 });
  });

  test.each([[1, [1, 1, 2]], [2, [1, 2, 2]], [3, [1, 2, 3]]])('학기 %i의 방향 단계', (semester, expected) => {
    let s = midterm(semester, { mental: 100 });
    const seen: number[] = [];
    while (s.battle) {
      s = act(s, solve);
      if (!s.battle) break;
      seen.push(dodgeSpec(s)!.directions);
      s = act(s, dodge());
    }
    expect(seen).toEqual(expected);
  });
});

describe('전략 6종 (D63, D82)', () => {
  const specOf = (semester: number, final = false) => {
    let s = midterm(semester, { mental: 100 });
    if (final) s = act(act(fight(s), { type: 'next' }), { type: 'next' });
    return s;
  };
  const planned = (s: GameState) => dodgeSpec(act(s, plan))!;
  const normal = (s: GameState) => dodgeSpec(act(s, solve))!;
  /** 같은 난수에서 그 커맨드가 깎는 보스 HP */
  const damage = (s: GameState, a: Action) => s.battle!.bossHp - act(s, a).battle!.bossHp;
  const boosted = (s: GameState) => damage(s, solve) / damage({ ...s, battle: { ...s.battle!, boost: 1 } }, solve);

  test('풀이의 60% 피해이고 보스전당 한 번', () => {
    const s = midterm();
    expect(damage(s, plan) / damage(s, solve)).toBeCloseTo(0.6, 2);
    rejected(act(s, plan, dodge()), plan);
  });

  test('모든 전략: 다음 풀이 1.5배, 족보가 있으면 2배. 한 번만', () => {
    for (const [sheet, times] of [[[], 1.5], [[index('data_structures')], 2]] as const) {
      const before = act(midterm(2, { cheatsheets: [...sheet] }), plan, dodge());
      expect(boosted(before)).toBeCloseTo(times, 2);
      expect(act(before, solve).battle!.boost).toBe(1);
    }
  });

  test('진법 변환은 족보가 없어도 2배', () => {
    expect(boosted(act(specOf(1, true), plan, dodge()))).toBeCloseTo(2, 2);
  });

  test('전략에도 조각 보너스가 붙고 그때 없어진다. 배수는 곱한다', () => {
    const s = act(midterm(), solve, dodge(0, 5));
    expect(damage(s, plan) / damage({ ...s, battle: { ...s.battle!, shards: 0 } }, plan)).toBeCloseTo(1.4, 2);
    expect(act(s, plan).battle!.shards).toBe(0);
    const after = act(s, plan, dodge(0, 5));
    expect(damage(after, solve) / damage({ ...after, battle: { ...after.battle!, shards: 0, boost: 1 } }, solve))
      .toBeCloseTo(1.4 * 1.5, 2);
  });

  test('디버깅(탄 30% 감소)·손으로 추적·분할 정복', () => {
    expect(planned(specOf(1)).bulletRate).toBe(0.7);
    expect(planned(specOf(2)).preview).toBe(true);
    const s = specOf(3);
    expect(planned(s).boxWidth / normal(s).boxWidth).toBeCloseTo(1.25, 2);
    expect(planned(s).boxHeight / normal(s).boxHeight).toBeCloseTo(1.25, 2);
  });

  test('포워딩: 다음 회피의 탄만 느려진다', () => {
    const s = specOf(2, true);
    expect(planned(s).bulletSpeed / normal(s).bulletSpeed).toBeCloseTo(0.8, 2);
    expect(dodgeSpec(act(s, plan, dodge(), solve))!.bulletSpeed).toBe(normal(s).bulletSpeed);
  });

  test('메모이제이션: 2턴부터, 직전 탄막을 그대로', () => {
    const s = specOf(3, true);
    rejected(s, plan);
    const first = act(s, solve);
    const second = act(first, dodge(), plan);
    expect(dodgeSpec(second)).toMatchObject({ seed: dodgeSpec(first)!.seed, directions: dodgeSpec(first)!.directions });
  });
});

describe('저장과 보스전 (D83)', () => {
  test('시작은 state.rng를 쓰지 않고, 불러오면 같은 보스전이 처음부터', () => {
    const start = midterm(2, { money: 50, items: ['energyBar', 'earplugs'], cheatsheets: [index('data_structures')] });
    expect(load(encodeSave(start))).toEqual(start);
    let s = act(start, { type: 'battleItem', item: 'energyBar' }, plan, dodge(3, 2), solve);
    expect(load(encodeSave(s))).toEqual(start);
    // 다시 해도 같은 결과
    expect(act(load(encodeSave(s)), { type: 'battleItem', item: 'energyBar' }, plan, dodge(3, 2), solve)).toEqual(s);
    s = fight(s);
    expect(s.rng).not.toBe(start.rng);
    expect(load(encodeSave(s))).toEqual(s);
  });
});

describe('상점 (D84)', () => {
  const buy = (item: 'meal' | 'book' | 'energyBar' | 'earplugs' | 'summary'): Action => ({ type: 'buy', item });
  const rich = (overrides: Partial<GameState> = {}) => turn1(2, { money: 200, fatigue: 50, ap: 6, ...overrides });

  test('행동 턴에 AP 없이 산다. 돈이 모자라면 못 산다', () => {
    const s = act(rich({ ap: 0 }), buy('meal'));
    expect(s).toMatchObject({ ap: 0, money: 192, fatigue: 40 });
    rejected(rich({ money: 7 }), buy('meal'));
    rejected(midterm(), buy('meal'));
    rejected({ ...newGame(1), money: 100 }, buy('meal'));
  });

  test('식사·강의는 턴당 한 번, 서적·보스 아이템은 하나씩', () => {
    const lecture: Action = { type: 'buy', item: 'lecture', job: 'be' };
    const s = act(rich(), buy('meal'), lecture, buy('summary'), buy('book'), buy('earplugs'), buy('energyBar'));
    expect(s.items).toEqual(['book', 'energyBar', 'earplugs', 'summary']);
    expect(s.money).toBe(200 - Object.values(SHOP).reduce((sum, item) => sum + item.price, 0));
    for (const a of [buy('meal'), lecture, buy('book'), buy('summary')]) rejected({ ...s, money: 200 }, a);
    const later = act(fight(act(s, { type: 'next' })), { type: 'next' });
    expect(later.bought).toEqual({ meal: false, lecture: false });
    act({ ...later, money: 200 }, buy('meal'), lecture);
    rejected({ ...later, money: 200 }, buy('book'));
  });

  test('유료 강의: 태그 +8, 코딩 +4 (성장 효율 적용)', () => {
    const lecture: Action = { type: 'buy', item: 'lecture', job: 'ai' };
    expect(act(rich({ fatigue: 0 }), lecture)).toMatchObject({ jobTags: { ai: 8 }, exp: { coding: 4 } });
    expect(act(rich({ fatigue: 80 }), lecture).jobTags.ai).toBe(6);
  });

  test('개발 서적: 다음 개발 공부 한 번만 +50%', () => {
    const dev: Action = { type: 'devStudy', job: 'be' };
    const s = act(rich({ fatigue: 0, items: ['book'] }), dev);
    expect(s).toMatchObject({ exp: { coding: 6 }, jobTags: { be: 6 }, items: [] });
    expect(act(s, dev).jobTags.be).toBe(10);
  });

  test('보스 아이템: 턴을 쓰지 않고 보스전당 한 번, 끝나면 없어진다', () => {
    const start = midterm(2, { mental: 60, items: ['book', 'energyBar', 'earplugs', 'summary'] });
    const use = (item: 'energyBar' | 'earplugs' | 'summary'): Action => ({ type: 'battleItem', item });
    let s = act(start, use('energyBar'), use('earplugs'), use('summary'));
    expect(s.battle).toMatchObject({ turn: 1, step: 'command', hp: 80, readiness: start.battle!.readiness + 5 });
    for (const item of ['energyBar', 'earplugs', 'summary'] as const) rejected(s, use(item));
    const damage = BOSSES[s.battle!.boss].damage;
    s = act(s, solve);
    expect(dodgeSpec(s)!.hitDamage).toBeCloseTo(damage * 0.7);
    s = act(s, dodge(), solve);
    expect(dodgeSpec(s)!.hitDamage).toBeCloseTo(damage * 0.7);
    s = act(s, dodge(), solve);
    expect(dodgeSpec(s)!.hitDamage).toBe(damage);
    expect(fight(s).items).toEqual(['book']);
  });
});

describe('저장 버전 2 → 3', () => {
  // 버전 2 코어(커밋 b555f59)의 encodeSave가 만든 문자열. 고치지 않는다.
  const TURN1 = '2.4bda9a6f.eyJzZCI6MjAyNjEyMjIsInJzIjoxMDI4MTY3Nzc0LCJzbSI6MSwic3QiOjMsImFiIjpbNSw5LDgsOSw3LDcsNSw1XSwiZXgiOls0LjksMCwwLDAsMCwwLDIxXSwidGciOlswLDAsMCwwLDAsMF0sImp0IjowLCJnbiI6MSwidmMiOltdLCJwcyI6MCwiY2IiOlswLC0xXSwiY2QiOlswLDBdLCJjYSI6MCwiY24iOjAsImZ0IjoxNSwibW4iOjQ2LCJnZCI6OTAsIm1oIjowLCJhcCI6NCwiY2YiOjAsImFkIjozLCJvZiI6LTEsImNzIjpbXSwiY3UiOltbNiw1OSwwLG51bGwsbnVsbCxudWxsXSxbOCxudWxsLDAsbnVsbCxudWxsLG51bGxdLFs5LDM3LjAxLDAsNTEuOSxudWxsLG51bGxdLFsxMCxudWxsLDAsbnVsbCxudWxsLG51bGxdLFsxMSxudWxsLDAsbnVsbCxudWxsLG51bGxdXSwiaHMiOltbMCw5My4wOCwwXSxbMSxudWxsLDBdLFsyLG51bGwsMF0sWzMsbnVsbCwwXSxbNCw2Mi41OCwwXSxbNSxudWxsLDBdXX0';
  const MIDTERM = '2.87ab1b70.eyJzZCI6MjAyNjEyMjIsInJzIjozOTYzMzIxMDQsInNtIjoxLCJzdCI6NSwiYWIiOls1LDksOCw5LDcsNyw1LDVdLCJleCI6WzQuOSwwLDAsMCwwLDAsMjFdLCJ0ZyI6WzAsMCwwLDAsMCwwXSwianQiOjAsImduIjoxLCJ2YyI6W10sInBzIjowLCJjYiI6WzAsLTFdLCJjZCI6WzAsMF0sImNhIjowLCJjbiI6MCwiZnQiOjUsIm1uIjo0NiwiZ2QiOjEwMCwibWgiOjAsImFwIjowLCJjZiI6MCwiYWQiOjMsIm9mIjotMSwiY3MiOltdLCJjdSI6W1s2LDU5LDAsbnVsbCw1Ni40LG51bGxdLFs4LG51bGwsMCxudWxsLG51bGwsbnVsbF0sWzksMzcuMDEsMCw1MS45LDIyLjk5LG51bGxdLFsxMCxudWxsLDAsbnVsbCxudWxsLG51bGxdLFsxMSxudWxsLDAsbnVsbCxudWxsLG51bGxdXSwiaHMiOltbMCw5My4wOCwwXSxbMSxudWxsLDBdLFsyLG51bGwsMF0sWzMsbnVsbCwwXSxbNCw2Mi41OCwwXSxbNSxudWxsLDBdXX0';

  test('행동 턴 저장이 이어지고, 다음 시험부터 보스전이 열린다', () => {
    const s = load(TURN1);
    expect(s).toMatchObject({ phase: 'turn1', gender: 'f', items: [], bought: { meal: false, lecture: false }, battle: null });
    expect(s.courses.every((p) => !p.blank)).toBe(true);
    expect(act(s, { type: 'next' }).battle).not.toBeNull();
    expect(load(encodeSave(s))).toEqual(s);
    expect(encodeSave(s).startsWith('8.')).toBe(true);
  });

  test('이미 판정한 시험 단계의 저장은 보스전 없이 이어진다', () => {
    const s = load(MIDTERM);
    expect(s).toMatchObject({ phase: 'midterm', battle: null });
    expect(course(s, 'applied_prog').midterm).toBe(22.99);
    expect(act(s, { type: 'next' }).phase).toBe('turn2');
  });
});
