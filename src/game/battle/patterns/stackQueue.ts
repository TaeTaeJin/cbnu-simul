// 스택 낙하·큐 행렬: 세 물결마다 첫째·셋째는 블록이 떨어져 쌓여 남았다가 사라지고,
// 둘째는 한 줄로 선 무리가 차례로 지나간다.
import { entry, laneOf, type Pattern, type PatternContext } from '../engine';

const SLOTS = 5;

function stack(c: PatternContext) {
  if (c.beat % 3 !== 0) return [];
  const count = c.beat / 3;
  const dir = c.dirs[count % c.dirs.length];
  const slot = count % 2 === 0
    ? Math.round(((laneOf(dir, c.pencil, c.box) + 0.8) / 1.6) * (SLOTS - 1))
    : Math.floor(c.random() * SLOTS);
  const lane = -0.8 + (Math.max(0, Math.min(SLOTS - 1, slot)) * 1.6) / (SLOTS - 1);
  const block = entry(dir, lane, c.box, c.speed * 1.2, '▣');
  // 건너편 가까이에 멈춘다. 뒤에 온 블록일수록 덜 내려가 쌓인 모양이 된다
  const depth = Math.abs(block.vx) > Math.abs(block.vy) ? c.box.w : c.box.h;
  const travel = depth * (0.85 - (count % 3) * 0.2) + 10;
  return [{ ...block, stop: { after: travel / (c.speed * 1.2), hold: 0.7 } }];
}

function queue(c: PatternContext) {
  const index = c.beat % 9; // 다섯 개가 붙어 오고 잠깐 쉰다
  if (index === 0) {
    const line = Math.floor(c.beat / 9);
    c.memory.queueDir = line % c.dirs.length;
    c.memory.queueLane = line % 2 === 0 ? laneOf(c.dirs[line % c.dirs.length], c.pencil, c.box) : c.random() * 1.6 - 0.8;
  }
  if (index >= 5) return [];
  return [entry(c.dirs[c.memory.queueDir % c.dirs.length], c.memory.queueLane, c.box, c.speed * 1.15, '▶')];
}

export const stackQueue: Pattern = {
  period: 0.08,
  spawn: (c) => (c.wave % 3 === 1 ? queue(c) : stack(c)),
};
