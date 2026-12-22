// 파이프라인 5열: 다섯 열 가운데 한 열만 비운 벽이 온다. 빈 열은 한 칸씩 옮겨 간다.
import { entry, type Pattern } from '../engine';

const LANES = 5;
const STAGE = ['IF', 'ID', 'EX', 'MEM', 'WB'];

export const pipeline: Pattern = {
  period: 0.4,
  spawn: (c) => {
    const gap = c.memory.gap ?? Math.floor(c.random() * LANES);
    const shift = c.random() < 0.6 ? 2 : 1; // 두 칸까지는 다음 벽 전에 옮겨 갈 수 있다
    let next = gap + (c.random() < 0.5 ? -shift : shift);
    if (next < 0 || next >= LANES) next = gap + (next < 0 ? shift : -shift);
    c.memory.gap = next;
    const dir = c.dirs[c.beat % c.dirs.length];
    return Array.from({ length: LANES }, (_, i) => i)
      .filter((i) => i !== next)
      .map((i) => entry(dir, -0.8 + i * 0.4, c.box, c.speed * 1.6, STAGE[i]));
  },
};
