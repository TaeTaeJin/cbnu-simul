import { expect } from 'vitest';
import { availableActions, decodeSave, encodeSave, newGame, reduce } from '../../src/core';
import { next } from '../../src/core/rng';
import type { Action, GameState } from '../../src/core';

// random-*.test.ts가 나눠 돌린다. 한 파일이면 1분이 넘는다.
const ENDS = ['jobStartup', 'jobMid', 'jobBig', 'grad', 'founder', 'professor', 'clubLegend', 'jobFail', 'gradFail', 'burnout', 'deferred'];

/** 키 순서에 상관없이 견주기 위한 정렬 */
const sorted = (x: unknown): unknown => (Array.isArray(x) ? x.map(sorted)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)]))
  : x);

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
    if (s.phase === 'ending') return { s, longest };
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
    if (result.events.some((e) => e.type === 'phase' && (e.phase === 'semesterStart' || e.phase === 'grades'))) longest = Math.max(longest, `cbnu_save=${encodeSave(s)}`.length);
    // 단계가 바뀔 때마다 저장했다 불러온 상태가 원래와 같다. 보스전은 처음부터 다시 열리므로,
    // 이미 진행한 보스전은 빼고 견준다. expect는 느려서 문자열로 먼저 본다
    if (result.events.some((e) => e.type === 'phase') || step % 97 === 0) {
      const loaded = decodeSave(encodeSave(s));
      const b = s.battle;
      const fresh = !b || (b.turn === 1 && b.step === 'command' && !b.used.length);
      const want = fresh ? s : { ...s, battle: null };
      const got = loaded.ok && !fresh ? { ...loaded.state, battle: null } : loaded.ok ? loaded.state : null;
      if (JSON.stringify(sorted(got)) !== JSON.stringify(sorted(want))) expect(got).toEqual(want);
    }
  }
  throw new Error(`시드 ${seed}: 끝나지 않는다 (${s.semester} ${s.phase})`);
}

/** from부터 count개의 시드가 끝까지 가는지, 저장이 한도 안인지 */
export function checkRandom(from: number, count: number) {
  let longest = 0;
  for (let seed = from; seed < from + count; seed++) {
    const result = playRandom(seed);
    expect(ENDS).toContain(result.s.ending ?? result.s.phase);
    longest = Math.max(longest, result.longest);
  }
  expect(longest).toBeLessThanOrEqual(3500);
}

/** 평소에는 파일당 50판(모두 200판), FULL=1이면 250판(모두 1000판) */
export const COUNT = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.FULL ? 250 : 50;
