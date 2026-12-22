import { expect } from 'vitest';
import { availableActions, decodeSave, encodeSave, newGame, reduce } from '../../src/core';
import { next } from '../../src/core/rng';
import type { Action, GameState } from '../../src/core';

// random-*.test.ts가 나눠 돌린다. 한 파일이면 1분이 넘는다.

/** 아무 행동이나 골라 끝까지 간다. next는 가끔만 골라 다른 행동도 많이 하게 한다. */
export function playRandom(seed: number) {
  let rng = seed + 1;
  const roll = (n: number) => {
    const [value, after] = next(rng);
    rng = after;
    return Math.floor(value * n);
  };
  let s: GameState = newGame(seed);
  let longest = 0;
  for (let step = 0; step < 4000; step++) {
    if (s.phase === 'ending' || s.phase === 'finalBoss') return { s, longest };
    const actions = availableActions(s);
    if (!actions.length) throw new Error(`시드 ${seed}: 고를 것이 없다 (${s.semester} ${s.phase})`);
    const busy = actions.filter((a) => a.type !== 'next');
    const pool: Action[] = busy.length && roll(12) ? busy : actions;
    let action = pool[roll(pool.length)];
    if (action.type === 'dodge') action = { type: 'dodge', hits: roll(6), shards: roll(6) };
    const result = reduce(s, action);
    // 바뀌지 않는 선택(같은 동아리 다시 가입 등)은 없어야 한다
    if (result.state === s) throw new Error(`시드 ${seed}: 거부된 선택 ${JSON.stringify(action)}`);
    s = result.state;
    if (s.ap < 0) throw new Error(`시드 ${seed}: AP ${s.ap}`);
    if (s.phase === 'semesterStart' || s.phase === 'grades') longest = Math.max(longest, `cbnu_save=${encodeSave(s)}`.length);
    if (step % 97 === 0 && !s.battle) {
      const loaded = decodeSave(encodeSave(s));
      expect(loaded).toEqual({ ok: true, state: s });
    }
  }
  throw new Error(`시드 ${seed}: 끝나지 않는다 (${s.semester} ${s.phase})`);
}

/** from부터 count개의 시드가 끝까지 가는지, 저장이 한도 안인지 */
export function checkRandom(from: number, count: number) {
  let longest = 0;
  for (let seed = from; seed < from + count; seed++) {
    const result = playRandom(seed);
    expect(['finalBoss', 'deferred', 'burnout']).toContain(result.s.ending ?? result.s.phase);
    longest = Math.max(longest, result.longest);
  }
  expect(longest).toBeLessThanOrEqual(3500);
}
