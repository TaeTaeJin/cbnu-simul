import { MENHERA } from '../data/balance';
import type { GameState } from './types';

/** 멘탈을 바꾸고 멘헤라를 켜거나 끈다(D31). */
export function changeMental(s: GameState, delta: number) {
  s.mental = Math.min(100, Math.max(0, s.mental + delta));
  if (s.mental <= MENHERA.on) s.menhera = true;
  else if (s.mental >= MENHERA.off) s.menhera = false;
}
