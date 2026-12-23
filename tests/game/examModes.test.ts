// 타이밍·순서 시험의 규칙과 문제 데이터(D148)
import { describe, expect, it } from 'vitest';
import type { DodgeSpec } from '../../src/core/types';
import { ORDER, TIMING } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { PUZZLES, puzzleFor } from '../../src/data/puzzles';
import { choose, createOrder, stepOrder } from '../../src/game/battle/order';
import { createTiming, judge, press, stepTiming, sweepNow } from '../../src/game/battle/timing';
import { specFor } from './bot';

const timing = (over: Partial<DodgeSpec> = {}): DodgeSpec =>
  ({ ...specFor('pipeline', 1, 60, 3), mode: 'timing', zone: 0.15, sweepMs: 1400, maxHits: 5, ...over });
const order = (over: Partial<DodgeSpec> = {}): DodgeSpec =>
  ({ ...specFor('semicolonRain', 1, 60, 3), mode: 'order', limitMs: 29200, maxHits: ORDER.maxHits, ...over });
const puzzle = PUZZLES.semicolonRain[0];

describe('타이밍', () => {
  /** 칸 안에 들어온 지 wait ms 뒤에 누른다 */
  const play = (spec: DodgeSpec, wait: number) => {
    const t = createTiming(spec);
    let inside = 0;
    for (let i = 0; i < 20000 && !t.done; i++) {
      stepTiming(t, 10);
      inside = !t.pause && judge(t) === 'good' ? inside + 10 : inside && !t.pause ? inside + 10 : 0;
      if (inside > wait) press(t);
    }
    return t;
  };

  it('칸 안에서 누르면 맞히고, 다섯 번이면 끝난다', () => {
    const t = play(timing(), 0);
    expect(t).toMatchObject({ done: true, shards: 5, hits: 0, tries: 5 });
  });

  it('누르지 않으면 정한 만큼 오간 뒤 틀린다', () => {
    const t = play(timing(), Infinity);
    expect(t).toMatchObject({ done: true, shards: 0, hits: 5 });
  });

  it('늦게 누르면 좁은 칸에서 틀리고 넓은 칸에서 맞힌다', () => {
    const late = (zone: number) => Array.from({ length: 30 }, (_, seed) => play(timing({ zone, seed }), 180).shards).reduce((a, b) => a + b, 0) / 30;
    expect(late(0.1)).toBeLessThan(late(0.3));
    expect(late(0.3)).toBeGreaterThan(4);
  });

  it('맞힐수록 빨라지고, 정규화면 그대로다', () => {
    const t = createTiming(timing());
    t.shards = 3;
    expect(sweepNow(t)).toBeCloseTo(1400 / TIMING.faster ** 3);
    expect(sweepNow({ ...t, spec: timing({ calm: true }) })).toBe(1400);
  });

  it('스치기는 조금 빗나간 것을 봐준다', () => {
    const near = (graze?: true) => {
      const t = createTiming(timing({ graze }));
      t.pos = t.zone + t.spec.zone / 2 + TIMING.near / 2;
      press(t);
      return [t.hits, t.shards];
    };
    expect(near(true)).toEqual([0, 0]);
    expect(near()).toEqual([1, 0]);
  });

  it('같은 시드면 같은 자리에 칸이 나오고 막대를 벗어나지 않는다', () => {
    for (let seed = 0; seed < 50; seed++) {
      const t = createTiming(timing({ seed }));
      expect(t.zone).toBe(createTiming(timing({ seed })).zone);
      expect(t.zone - t.spec.zone / 2).toBeGreaterThanOrEqual(0);
      expect(t.zone + t.spec.zone / 2).toBeLessThanOrEqual(1);
    }
  });
});

describe('순서', () => {
  it('차례대로 고르면 조각 다섯 개로 끝난다. 늘어난 상한은 실수가 없을 때 채운다', () => {
    const solve = (spec: DodgeSpec, slip: boolean) => {
      const o = createOrder(spec, puzzle);
      if (slip) {
        choose(o, 4);
        stepOrder(o, ORDER.lockMs);
      }
      for (let line = o.placed; line < 5; line++) choose(o, line);
      return o;
    };
    expect(solve(order(), false)).toMatchObject({ done: true, hits: 0, shards: 5 });
    expect(solve(order({ maxShards: 7 }), false).shards).toBe(7);
    expect(solve(order({ maxShards: 7 }), true)).toMatchObject({ done: true, hits: 1, shards: 4 });
    expect(solve(order({ eraser: true }), true)).toMatchObject({ hits: 0, shards: 4 });
    expect(createOrder(order({ hint: 1 }), puzzle)).toMatchObject({ placed: 1, shards: 1 });
  });

  it('틀린 직후에는 잠깐 못 누르고, 시간이 다 되면 한 번 틀린 것으로 끝난다', () => {
    const o = createOrder(order(), puzzle);
    expect(choose(o, 3)).toBe('miss');
    expect(choose(o, 0)).toBeNull();
    stepOrder(o, ORDER.lockMs);
    expect(choose(o, 0)).toBe('good');
    expect(choose(o, 0)).toBeNull(); // 이미 놓은 줄
    stepOrder(o, 60000);
    expect(o).toMatchObject({ done: true, hits: 2, left: 0 });
  });

  it('처음부터 맞는 순서로 보이지 않는다', () => {
    for (let seed = 0; seed < 300; seed++) {
      expect(createOrder(order({ seed }), puzzle).shown).not.toEqual([0, 1, 2, 3, 4]);
    }
  });

  it('순서 보스마다 문제가 셋 이상이고, 한 보스전에서 턴마다 다르다', () => {
    const bosses = BOSSES.filter((b) => b.mode === 'order');
    expect(Object.keys(PUZZLES).sort()).toEqual([...new Set(bosses.map((b) => b.pattern))].sort());
    for (const { pattern } of bosses) {
      const list = PUZZLES[pattern];
      expect(list.length, pattern).toBeGreaterThanOrEqual(3);
      for (const p of list) {
        expect(new Set(p.lines).size, p.title).toBe(5); // 같은 줄이 두 번이면 답이 둘이다
        for (const line of p.lines) expect(line.length, line).toBeLessThanOrEqual(34);
      }
      expect(new Set([1, 2, 3].map((turn) => puzzleFor(pattern, 7, turn))).size).toBe(3);
    }
  });
});
