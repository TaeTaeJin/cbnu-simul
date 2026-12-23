// 보스의 풀이 방식 상성 (D127, D158). 판의 seed와 보스 번호로 정해 저장하지 않는다.
import { next } from './rng';
import type { Battle, GameState, SolveStyle } from './types';

const STYLE_IDS: SolveStyle[] = ['solve', 'rush', 'check'];

/** 이 판에서 그 보스에게 잘 먹히는 방식과 안 먹히는 방식 */
export function matchup(s: Pick<GameState, 'seed'>, boss: number): { favors: SolveStyle; resists: SolveStyle } {
  const [value] = next((s.seed ^ Math.imul(boss + 1, 0x9e3779b1)) >>> 0);
  const pair = Math.floor(value * 6);
  const favors = Math.floor(pair / 2);
  return { favors: STYLE_IDS[favors], resists: STYLE_IDS[(favors + 1 + (pair % 2)) % 3] };
}

/** 그 방식의 상성을 아는가. 족보가 있거나 이번 보스전에서 써 봤다 */
export const knowsStyle = (b: Battle, style: SolveStyle): boolean => b.cheatsheet || b.tried.includes(style);
