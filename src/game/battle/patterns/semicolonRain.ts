// 세미콜론 비: 낱개 기호가 흩뿌려진다. 두 번에 한 번은 연필을 겨냥한다.
import { entry, laneOf, type Pattern } from '../engine';

const GLYPHS = [';', ';', ';', '{', '}'];

export const semicolonRain: Pattern = {
  period: 0.09,
  spawn: (c) => {
    const dir = c.dirs[c.beat % c.dirs.length];
    const aimed = c.beat % 2 === 1;
    const lane = aimed ? laneOf(dir, c.pencil, c.box) : c.random() * 2 - 1;
    const red = c.random() < 0.15;
    const bullet = entry(dir, lane, c.box, c.speed * (0.85 + c.random() * 0.3), red ? '*' : GLYPHS[Math.floor(c.random() * GLYPHS.length)]);
    return [{ ...bullet, red }];
  },
};
