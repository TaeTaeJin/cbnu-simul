// 정렬 막대: 한쪽에 붙은 막대가 점점 길어지며 온다(버블 정렬). 네 개마다 붙는 쪽이 바뀐다.
import { entry, type Bullet, type Pattern } from '../engine';

const HEIGHTS = [0.3, 0.45, 0.6, 0.7]; // 열린 폭이 30% 이상 남는다

export const sortBars: Pattern = {
  period: 0.26,
  spawn: (c) => {
    const pass = Math.floor(c.beat / 4);
    const dir = c.dirs[pass % c.dirs.length];
    const side = (pass + c.wave) % 2 === 0 ? -1 : 1;
    const length = HEIGHTS[c.beat % 4] * 2; // lane 전체는 2
    const across = Math.abs(entry(dir, 1, c.box, 1, '').x - entry(dir, -1, c.box, 1, '').x)
      + Math.abs(entry(dir, 1, c.box, 1, '').y - entry(dir, -1, c.box, 1, '').y);
    const count = Math.max(2, Math.ceil((across * length) / 2 / 10) + 1); // 점 간격 10px 이하라 틈이 없다
    return Array.from({ length: count }, (_, i): Bullet =>
      entry(dir, side * (1 - (length * i) / (count - 1)), c.box, c.speed * 1.15, '▮'));
  },
};
