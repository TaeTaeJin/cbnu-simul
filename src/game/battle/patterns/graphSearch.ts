// 그래프 탐색 추적탄: 노드가 연필을 따라 돌다가 곧게 빠진다. 세 번에 한 번은 자식 노드로 갈라진다.
import { entry, laneOf, type Bullet, type Pattern } from '../engine';

export const graphSearch: Pattern = {
  period: 0.26,
  spawn: (c) => {
    const dir = c.dirs[c.beat % c.dirs.length];
    const lane = c.random() * 1.6 - 0.8;
    const tracer = (b: Bullet, turn: number): Bullet => ({ ...b, home: { turn, time: 1.1 }, red: true });
    if (c.beat % 3 !== 2) {
      const start = entry(dir, lane, c.box, c.speed * 0.8, '●');
      const angle = Math.atan2(c.pencil.y - start.y, c.pencil.x - start.x);
      return [tracer({ ...start, vx: Math.cos(angle) * c.speed * 0.8, vy: Math.sin(angle) * c.speed * 0.8 }, 1.7)];
    }
    // 너비 우선: 겨냥한 가운데와 양옆으로 벌어지는 셋
    const start = entry(dir, laneOf(dir, c.pencil, c.box), c.box, c.speed * 0.75, '○');
    const angle = Math.atan2(start.vy, start.vx);
    return [-0.45, 0, 0.45].map((spread) => ({
      ...start,
      vx: Math.cos(angle + spread) * c.speed * 0.75,
      vy: Math.sin(angle + spread) * c.speed * 0.75,
    }));
  },
};
