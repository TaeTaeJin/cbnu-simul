import { encodeSave, reduce } from '../../src/core';
import type { GameState } from '../../src/core';

/** 진행 중인 보스전을 풀이만으로, 맞지 않고 끝낸다. */
export function fight(s: GameState): GameState {
  while (s.battle) {
    s = reduce(s, s.battle.step === 'command' ? { type: 'battle', command: 'solve' } : { type: 'dodge', hits: 0, shards: 0 }).state;
  }
  return s;
}

/**
 * 랜덤 카드는 치우고, 시험 구간의 둘째(마지막) 턴으로 맞춘다. 그래야 next 한 번에 시험이 온다.
 * 턴이 두 번인 구조(D140) 자체는 m8.test.ts가 본다.
 */
export function settled(s: GameState): GameState {
  const half = s.phase === 'turn1' || s.phase === 'turn2' ? 2 : s.half;
  return s.event || s.half !== half ? { ...s, event: null, half } : s;
}

/** 저장의 JSON을 버전 8의 꼴로 되돌린 것. 옛 버전의 저장을 만드는 시험에 쓴다. */
export function v8Data(s: GameState): Record<string, any> {
  const data = JSON.parse(atob(encodeSave(s).split('.')[2].replace(/-/g, '+').replace(/_/g, '/')));
  delete data.hf;
  delete data.jp;
  data.tg = data.tg.slice(0, 6);
  data.bt = data.bt.slice(0, 2);
  if (data.fr) data.fr = data.fr.slice(0, 7);
  return data;
}
