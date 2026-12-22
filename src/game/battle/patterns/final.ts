// 최종 전형의 탄막(D21, D22, D119). 시험과 다른 움직임으로 다섯 가지.
import { entry, laneOf, spanOf, DIR, type Bullet, type Dir, type Pattern, type PatternContext } from '../engine';

const dirOf = (c: PatternContext, n: number): Dir => c.dirs[n % c.dirs.length];
const clampLane = (lane: number, max = 0.8): number => Math.max(-max, Math.min(max, lane));

/** 겨냥해 쏘는 탄 */
function aimed(c: PatternContext, dir: Dir, lane: number, speed: number, glyph: string): Bullet {
  const start = entry(dir, lane, c.box, speed, glyph);
  const angle = Math.atan2(c.pencil.y - start.y, c.pencil.x - start.x);
  return { ...start, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
}

/** 가로지르는 점 벽. gap(px) 둘레만 비운다. */
function wall(c: PatternContext, dir: Dir, speed: number, gap: number): Bullet[] {
  const span = spanOf(dir, c.box);
  const count = Math.ceil((span * 2) / 12) + 1;
  return Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1))
    .filter((lane) => Math.abs(lane * span - gap) >= 30)
    .map((lane) => entry(dir, lane, c.box, speed, '▮'));
}

/** 코딩테스트: 두 방향의 벽이 번갈아 온다. 틈이 따로라 다음 틈까지의 길을 미리 잡는다. */
export const codingTest: Pattern = {
  period: 1.33,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const span = spanOf(dir, c.box);
    const at = laneOf(dir, c.pencil, c.box) * span + (c.random() < 0.5 ? -40 : 40);
    const gap = Math.max(-span + 32, Math.min(span - 32, at));
    return wall(c, dir, c.speed * 0.75, gap);
  },
};

/** 기술면접: 꼬리를 무는 질문. 한 자리에서 연필을 따라 줄줄이 나온다. 크게 돌아 꼬리를 흘린다. */
export const technicalInterview: Pattern = {
  period: 0.13,
  spawn: (c) => {
    const chain = Math.floor(c.beat / 14);
    if (c.beat % 14 === 0) c.memory.lane = c.random() * 1.6 - 0.8;
    if (c.beat % 14 >= 9) return [];
    return [aimed(c, dirOf(c, chain), c.memory.lane, c.speed * 0.95, '?')];
  },
};

/** 인성면접: 양 끝에서 동시에 조여 오고, 잠깐 뜸을 들인 압박 질문이 날아든다. */
export const personalityInterview: Pattern = {
  period: 0.42,
  spawn: (c) => {
    const dir = dirOf(c, Math.floor(c.beat / 2));
    if (c.beat % 4 === 3) {
      return [{ ...aimed(c, dir, c.random() * 0.8 - 0.4, c.speed * 1.25, '!'), red: true, wait: 0.45 }];
    }
    return [-0.9, 0.9, c.random() * 1.6 - 0.8].map((lane) => aimed(c, dir, lane, c.speed * 0.8, '●'));
  },
};

/** 전공구술: 분필이 둥글게 긋는 획. 휘는 쪽을 읽고 안쪽이나 바깥으로 비킨다. */
export const oralExam: Pattern = {
  period: 0.11,
  spawn: (c) => {
    const stroke = Math.floor(c.beat / 10);
    if (c.beat % 10 === 0) {
      c.memory.lane = clampLane(laneOf(dirOf(c, stroke), c.pencil, c.box) + (c.random() - 0.5), 0.8);
      c.memory.bend = stroke % 2 ? 0.75 : -0.75;
    }
    if (c.beat % 10 >= 7) return [];
    const dot = entry(dirOf(c, stroke), c.memory.lane, c.box, c.speed, '○');
    // 안쪽으로 감기게 처음 방향을 휘는 반대쪽으로 튼다
    const lean = -c.memory.bend * 0.45;
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    return [{ ...dot, vx: dot.vx * cos - dot.vy * sin, vy: dot.vx * sin + dot.vy * cos, curve: c.memory.bend }];
  },
};

/** 면접: 논문 뭉치가 함께 흔들리며 다가온다. 뭉치 사이로 빠진다. */
export const labInterview: Pattern = {
  period: 1.6,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const lane = c.beat % 2 ? clampLane(laneOf(dir, c.pencil, c.box), 0.7) : c.random() * 1.4 - 0.7;
    const d = DIR[dir];
    const center = entry(dir, lane, c.box, c.speed * 0.65, '▮');
    const wobble = { amp: 10, freq: 5, age: 0 };
    return [-0.5, 0.5].flatMap((i) => [0, 1].map((row): Bullet => ({
      ...center,
      x: center.x - d.y * i * 11 - d.x * row * 12,
      y: center.y + d.x * i * 11 - d.y * row * 12,
      wave: { ...wobble },
    })));
  },
};
