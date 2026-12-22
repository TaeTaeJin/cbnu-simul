// 0과 1 스트림: 비트가 줄줄이 이어져 물결치며 지나간다. 줄 사이로 피한다.
import { entry, laneOf, spanOf, DIR, type Pattern } from '../engine';

const LENGTH = 7; // 한 줄의 비트 수
const SWAY = { amp: 9, freq: 5 };

export const bitStream: Pattern = {
  period: 0.13,
  spawn: (c) => {
    const index = c.beat % (LENGTH + 2); // 두 칸은 줄 사이의 빈틈
    if (index === 0) {
      const stream = Math.floor(c.beat / (LENGTH + 2));
      const dir = c.dirs[stream % c.dirs.length];
      c.memory.dir = stream % c.dirs.length;
      if (stream % 3 === 2) c.memory.lane = c.random() * 1.6 - 0.8;
      else {
        // 연필에 닿을 때의 흔들림만큼 미리 비켜서 나와야 겨냥이 맞는다
        const start = entry(dir, 0, c.box, c.speed, '');
        const far = (c.pencil.x - start.x) * DIR[dir].x + (c.pencil.y - start.y) * DIR[dir].y;
        c.memory.lane = laneOf(dir, c.pencil, c.box) - (SWAY.amp * Math.sin((SWAY.freq * far) / (c.speed * 1.05))) / spanOf(dir, c.box);
      }
    }
    if (index >= LENGTH) return [];
    const bullet = entry(c.dirs[c.memory.dir % c.dirs.length], c.memory.lane, c.box, c.speed * 1.05, c.random() < 0.5 ? '0' : '1');
    // 같은 줄의 비트는 같은 궤적을 따라간다(age는 나온 때부터)
    return [{ ...bullet, wave: { ...SWAY, age: 0 } }];
  },
};
