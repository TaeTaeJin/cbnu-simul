// 3학년 보스의 탄막(03 §4의 7~10번). 보스마다 피하는 방법이 다르다.
import { entry, laneOf, spanOf, DIR, type Bullet, type Dir, type Pattern, type PatternContext } from '../engine';

const dirOf = (c: PatternContext, n: number): Dir => c.dirs[n % c.dirs.length];
const clampLane = (lane: number, max = 0.8): number => Math.max(-max, Math.min(max, lane));

/** 상자를 가로지르는 점 벽. open(lane)인 곳만 비운다. 점 간격은 12px 이하라 틈으로 빠지지 않는다. */
function wall(c: PatternContext, dir: Dir, speed: number, glyph: string, open: (px: number) => boolean): Bullet[] {
  const span = spanOf(dir, c.box);
  const count = Math.ceil((span * 2) / 12) + 1;
  return Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1))
    .filter((lane) => !open(lane * span))
    .map((lane) => entry(dir, lane, c.box, speed, glyph));
}

/** 7 운영체제: 벽이 들어와 가운데쯤에서 붙들고 선다. 다음 벽이 다른 쪽에서 오므로 빠져나갈 순서를 본다. */
export const deadlockWalls: Pattern = {
  period: 0.85,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const span = spanOf(dir, c.box);
    const at = laneOf(dir, c.pencil, c.box) * span + (c.random() < 0.5 ? -1 : 1) * 54;
    const gap = Math.max(-span + 30, Math.min(span - 30, at));
    const depth = Math.abs(DIR[dir].x) * c.box.w + Math.abs(DIR[dir].y) * c.box.h;
    const speed = c.speed * 0.5;
    const travel = depth * (0.35 + c.random() * 0.3) + 10;
    return wall(c, dir, speed, '▮', (px) => Math.abs(px - gap) < 46)
      .map((b) => ({ ...b, stop: { after: travel / speed, hold: 0.4 } }));
  },
};

const FORK = 0.5; // 탐색 트리의 가지가 벌어지는 각(rad)

/** 8a 인공지능: 뿌리 하나가 둘로, 다시 넷으로 갈라진다. 갈라지기 전에 가지 사이를 고른다. */
export const searchTree: Pattern = {
  period: 0.75,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    // 갈라진 뒤 곧게 가는 손주는 뿌리에서 옆으로 SIDE만큼 비켜 간다. 그 손주가 연필을 지나게 겨눈다
    const side = (Math.sin(FORK) * c.speed * 0.8 * 0.4) / spanOf(dir, c.box);
    const lane = c.beat % 3 ? clampLane(laneOf(dir, c.pencil, c.box) + (c.random() < 0.5 ? -side : side), 0.95) : c.random() * 1.4 - 0.7;
    const root = entry(dir, lane, c.box, c.speed * 0.8, '○');
    const depth = Math.abs(DIR[dir].x) * c.box.w + Math.abs(DIR[dir].y) * c.box.h;
    return [{ ...root, split: { after: (depth * 0.18 + 10) / (c.speed * 0.8), angles: [-FORK, FORK], keep: c.beat % 2 ? 0 : 1 } }];
  },
};

/** 8b 시스템분석및설계: 화살이 멈칫한 뒤 연필 쪽으로 꺾는다(요구사항 변경). */
export const changingArrows: Pattern = {
  period: 0.49,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const bullet = entry(dir, c.random() * 1.8 - 0.9, c.box, c.speed * 0.85, '➤');
    const depth = Math.abs(DIR[dir].x) * c.box.w + Math.abs(DIR[dir].y) * c.box.h;
    if (c.beat % 3 === 2) return [bullet];
    return [{ ...bullet, red: true, turn: { after: (depth * (0.2 + c.random() * 0.3) + 10) / (c.speed * 0.85), hold: 0.3 } }];
  },
};

/** 9a 머신러닝1: 골짜기 모양의 파도가 속도를 바꾸며 온다. 빈 골은 최솟값으로 점점 모인다(경사 하강). */
export const gradientWaves: Pattern = {
  period: 0.7,
  spawn: (c) => {
    if (c.beat > 1) return []; // 다음 물결의 벽과 엇갈려 길이 막히지 않게 두 번만
    const dir = dirOf(c, c.wave);
    const span = spanOf(dir, c.box);
    if (c.beat === 0) {
      c.memory.goal = c.random() * 1.2 - 0.6;
      c.memory.gap = clampLane(laneOf(dir, c.pencil, c.box) + (c.random() < 0.5 ? -0.45 : 0.45), 0.7);
    } else c.memory.gap += (c.memory.goal - c.memory.gap) * 0.55;
    const gap = c.memory.gap * span;
    return wall(c, dir, c.speed * 0.85, '●', (px) => Math.abs(px - gap) < 40).map((b): Bullet => {
      // 골에서 멀수록 뒤에서 와 V자가 된다
      const off = Math.abs((b.x - c.box.w / 2) * -DIR[dir].y + (b.y - c.box.h / 2) * DIR[dir].x - gap);
      const back = Math.min(40, off * 0.35);
      return {
        ...b,
        x: b.x - DIR[dir].x * back,
        y: b.y - DIR[dir].y * back,
        surge: c.calm ? undefined : { amp: 0.35, freq: 5, age: 0 },
      };
    });
  },
};

/** 9b 소프트웨어공학1: 간트 차트의 작업 막대가 줄을 따라 흐르고, 마일스톤 때는 벽이 온다. */
export const milestoneWalls: Pattern = {
  period: 0.11,
  spawn: (c) => {
    const lanes = 6;
    const lane = (i: number) => -0.84 + (i * 1.68) / (lanes - 1);
    const dir = dirOf(c, c.wave);
    const step = c.beat % 20;
    if (step === 17) { // 마일스톤: 막대가 끊긴 사이로 문 하나짜리 벽
      const span = spanOf(dir, c.box);
      const at = laneOf(dir, c.pencil, c.box) * span;
      const gap = at + (at > 0 ? -45 : 45); // 문은 지금 자리에서 비켜 있다
      return wall(c, dir, c.speed, '▣', (px) => Math.abs(px - gap) < 28);
    }
    if (step >= 13) return [];
    if (step === 0) {
      // 두 줄에 작업을 올린다. 한 줄은 연필이 있는 줄이다
      c.memory.a = clampLane(laneOf(dir, c.pencil, c.box), 0.84);
      const near = Math.round(((c.memory.a + 0.84) / 1.68) * (lanes - 1));
      c.memory.b = (near + 2 + Math.floor(c.random() * 3)) % lanes;
      c.memory.lengthB = 5 + Math.floor(c.random() * 8);
    }
    const bars = [c.memory.a, ...(step < c.memory.lengthB ? [lane(c.memory.b)] : [])];
    return step < 9 || bars.length > 1 ? bars.map((at) => entry(dir, at, c.box, c.speed, '▮')) : [];
  },
};

/** 10a 머신러닝2: 가장자리 한 점이 돌아가며 뿌리는 휜 탄. 팔 사이를 따라 돈다(과적합 나선). */
export const overfitSpiral: Pattern = {
  period: 0.07,
  spawn: (c) => {
    const dir = dirOf(c, c.wave);
    const origin = entry(dir, c.wave % 2 ? 0.45 : -0.45, c.box, c.speed * 0.8, '●');
    const toward = Math.atan2(DIR[dir].y, DIR[dir].x);
    const swing = Math.sin(c.t * 2.6) * 0.95;
    const speed = c.speed * 0.8;
    return [{
      ...origin,
      vx: Math.cos(toward + swing) * speed,
      vy: Math.sin(toward + swing) * speed,
      curve: c.beat % 2 ? 0.55 : -0.55,
      surge: c.calm ? undefined : { amp: 0.2, freq: 4, age: 0 },
    }];
  },
};

/** 10b 소프트웨어공학2: 비틀거리며 오는 버그가 도중에 둘로 늘어난다. */
export const bugSwarm: Pattern = {
  period: 0.24,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const lane = c.beat % 4 === 3 ? clampLane(laneOf(dir, c.pencil, c.box), 1) : c.random() * 1.8 - 0.9;
    const bug = entry(dir, lane, c.box, c.speed * 0.7, '¤');
    return [{
      ...bug,
      wave: { amp: 7, freq: 9, age: c.random() * 6 },
      split: c.calm ? undefined : { after: 0.55 + c.random() * 0.5, angles: [-0.5, 0.5] },
    }];
  },
};
