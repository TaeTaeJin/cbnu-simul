// 순서 시험(D148). 섞인 다섯 줄을 맞는 순서로 고른다. Phaser·DOM 없이 시간만 받아 움직인다.
import { next } from '../../core/rng';
import type { DodgeSpec } from '../../core/types';
import { ORDER } from '../../data/balance';
import type { Puzzle } from '../../data/puzzles';

export interface Order {
  spec: DodgeSpec;
  puzzle: Puzzle;
  shown: number[]; // 화면 순서. 값은 puzzle.lines의 번호
  placed: number; // 맞게 놓은 줄 수. 다음 답은 이 번호의 줄이다
  left: number; // 남은 ms
  lock: number; // 틀린 뒤 못 누르는 ms
  wrong: number | null; // 방금 틀린 줄(그림용)
  slipped: boolean; // 이번 줄에서 틀렸다. 맞혀도 조각이 없다
  forgiven: boolean; // 지우개를 썼다
  hits: number;
  shards: number;
  done: boolean;
}

export function createOrder(spec: DodgeSpec, puzzle: Puzzle): Order {
  const shown = puzzle.lines.map((_, i) => i);
  let rng = spec.seed >>> 0;
  const roll = (n: number) => {
    const [value, after] = next(rng);
    rng = after;
    return Math.floor(value * n);
  };
  // 처음부터 맞는 순서로 보이지 않을 때까지 섞는다
  do {
    for (let i = shown.length - 1; i > 0; i--) {
      const j = roll(i + 1);
      [shown[i], shown[j]] = [shown[j], shown[i]];
    }
  } while (shown.every((line, i) => line === i));
  return {
    spec, puzzle, shown, placed: spec.hint, left: spec.limitMs, lock: 0, wrong: null, slipped: false, forgiven: false,
    hits: 0, shards: spec.hint, done: false,
  };
}

export function stepOrder(o: Order, ms: number): void {
  if (o.done) return;
  if (o.lock > 0) {
    o.lock -= ms;
    if (o.lock <= 0) o.wrong = null;
  }
  o.left -= ms;
  if (o.left <= 0) {
    o.left = 0;
    o.hits += 1; // 시간 안에 못 끝냈다
    o.done = true;
  }
}

/** line은 puzzle.lines의 번호 */
export function choose(o: Order, line: number): 'good' | 'miss' | null {
  if (o.done || o.lock > 0 || line < o.placed) return null;
  if (line !== o.placed) {
    o.wrong = line;
    o.lock = ORDER.lockMs;
    o.slipped = true;
    if (o.spec.eraser && !o.forgiven) o.forgiven = true; // 지우개: 처음 한 번은 멘탈이 깎이지 않는다
    else o.hits += 1;
    if (o.hits >= o.spec.maxHits) o.done = true;
    return 'miss';
  }
  o.placed += 1;
  if (!o.slipped) o.shards += 1;
  o.slipped = false;
  if (o.placed === o.puzzle.lines.length) {
    // 모범 답안: 한 번도 안 틀리면 늘어난 상한까지 채운다
    if (o.shards === o.puzzle.lines.length) o.shards = o.spec.maxShards;
    o.done = true;
  }
  return 'good';
}
