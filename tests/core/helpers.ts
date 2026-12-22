import { reduce } from '../../src/core';
import type { GameState } from '../../src/core';

/** 진행 중인 보스전을 풀이만으로, 맞지 않고 끝낸다. */
export function fight(s: GameState): GameState {
  while (s.battle) {
    s = reduce(s, s.battle.step === 'command' ? { type: 'battle', command: 'solve' } : { type: 'dodge', hits: 0, shards: 0 }).state;
  }
  return s;
}
