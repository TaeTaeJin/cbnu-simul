import { MENHERA } from '../data/balance';
import { EXP_MAX, EXP_SOFT } from '../data/balance';
import type { ExpId, GameState } from './types';

/** 멘탈을 바꾸고 멘헤라를 켜거나 끈다(D31). */
export function changeMental(s: GameState, delta: number) {
  s.mental = Math.min(100, Math.max(0, s.mental + delta));
  if (s.mental <= MENHERA.on) s.menhera = true;
  else if (s.mental >= MENHERA.off) s.menhera = false;
}

/** 경험 지표를 올린다. EXP_SOFT를 넘은 분량은 덜 오른다(D114). */
export function gainExp(s: GameState, id: ExpId, amount: number) {
  const free = Math.min(amount, Math.max(0, EXP_SOFT.from - s.exp[id]));
  s.exp[id] = Math.min(EXP_MAX, s.exp[id] + free + (amount - free) * EXP_SOFT.rate);
}
