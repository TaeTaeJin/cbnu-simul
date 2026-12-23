// 4학년 보스와 선택 보스의 탄막(03 §4의 11~14번, D25).
import { entry, laneOf, spanOf, DIR, type Bullet, type Dir, type Pattern, type PatternContext } from '../engine';

const dirOf = (c: PatternContext, n: number): Dir => c.dirs[n % c.dirs.length];
const clampLane = (lane: number, max = 0.8): number => Math.max(-max, Math.min(max, lane));

/** 진행 방향을 angle(rad)만큼 돌린다. */
function turned(b: Bullet, angle: number): Bullet {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { ...b, vx: b.vx * cos - b.vy * sin, vy: b.vx * sin + b.vy * cos };
}

/** 겨냥해 쏘는 탄의 출발점과 속도. */
function aimed(c: PatternContext, dir: Dir, lane: number, speed: number, glyph: string): Bullet {
  const start = entry(dir, lane, c.box, speed, glyph);
  const angle = Math.atan2(c.pencil.y - start.y, c.pencil.x - start.x);
  return { ...start, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
}

/** 11 캡스톤Ⅰ 중간: 질문이 부채꼴로 쏟아지고 다음 질문은 사이를 메운다. */
export const questionVolley: Pattern = {
  period: 0.4,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const center = aimed(c, dir, c.random() * 1.2 - 0.6, c.speed * 0.95, '?');
    const spreads = c.beat % 2 ? [-0.66, -0.22, 0.22, 0.66] : [-0.88, -0.44, 0, 0.44, 0.88];
    return spreads.map((spread) => turned(center, spread));
  },
};

/** 12 캡스톤Ⅰ 최종: 꼬리를 무는 질문 두 줄기가 상자를 훑으며 좁혀 온다. */
export const questionBarrage: Pattern = {
  period: 0.1,
  spawn: (c) => {
    const sweep = Math.cos(c.beat * 0.12) * 0.75;
    const bullets = [entry(dirOf(c, 0), sweep, c.box, c.speed * 0.85, '?')];
    // 방향이 하나뿐이면 맞은편 줄기가 길을 막으므로 뺀다
    if (c.beat % 5 === 0 && c.dirs[1] !== undefined) bullets.push(entry(dirOf(c, 1), -sweep, c.box, c.speed * 0.8, '?'));
    if (c.beat % 9 === 4) bullets.push({ ...aimed(c, dirOf(c, 1), laneOf(dirOf(c, 1), c.pencil, c.box), c.speed * 1.2, '!'), red: true });
    return bullets;
  },
};

/** 13 캡스톤Ⅱ 시연: 오류 창이 떨어져 멈춘 뒤 터진다. 터지는 자리에서 비켜 선다. */
export const errorFall: Pattern = {
  period: 0.9,
  spawn: (c) => {
    const dir = dirOf(c, c.beat);
    const lane = c.beat % 2 ? clampLane(laneOf(dir, c.pencil, c.box)) : c.random() * 1.6 - 0.8;
    const box = entry(dir, lane, c.box, c.speed * 0.75, 'ERR');
    const depth = Math.abs(DIR[dir].x) * c.box.w + Math.abs(DIR[dir].y) * c.box.h;
    const after = (depth * (0.3 + c.random() * 0.45) + 10) / (c.speed * 0.75);
    const count = 2;
    return [{
      ...box, red: true,
      stop: { after, hold: 0.6 },
      split: { after: after + 0.45, angles: Array.from({ length: count }, (_, i) => (i * Math.PI * 2) / count + 0.5) },
    }];
  },
};

/** 14 졸업작품전시회: 관람객 줄이 일렁이며 지나간다. 빈자리가 부드럽게 옮겨 가므로 따라간다. */
export const audienceWaves: Pattern = {
  period: 0.85,
  spawn: (c) => {
    const dir = dirOf(c, c.wave);
    const span = spanOf(dir, c.box);
    if (c.beat === 0) c.memory.phase = Math.asin(clampLane(laneOf(dir, c.pencil, c.box), 0.6) / 0.6) - c.t * 1.5;
    const gap = Math.sin(c.t * 1.5 + c.memory.phase) * 0.6 * span;
    const count = Math.ceil((span * 2) / 12) + 1;
    return Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1))
      .filter((lane) => Math.abs(lane * span - gap) >= 42)
      .map((lane) => ({ ...entry(dir, lane, c.box, c.speed * 0.8, '●'), wave: { amp: 0, freq: 0, age: 0 }, surge: { amp: 0.25, freq: 7, age: lane * 1.4 } }));
  },
};

/** 해커톤: 마감이 다가올수록 코드가 더 많이 쏟아진다. */
export const hackathonRush: Pattern = {
  period: 0.15,
  spawn: (c) => {
    const count = 1 + Math.min(2, Math.floor(c.t / 6));
    return Array.from({ length: count }, (_, i) => {
      const dir = dirOf(c, c.beat + i);
      const lane = i === 0 && c.beat % 4 === 0 ? laneOf(dir, c.pencil, c.box) : c.random() * 2 - 1;
      const glyph = ['if', '};', '//', '&&'][Math.floor(c.random() * 4)];
      return entry(dir, lane, c.box, c.speed * (0.8 + c.random() * 0.6), glyph);
    });
  },
};

/** 공모전: 심사위원의 점수판이 연필을 둘러싸고 잠깐 섰다가 조여 온다. 열린 쪽으로 나간다. */
export const contestBoard: Pattern = {
  period: 0.85,
  spawn: (c) => {
    const radius = 72;
    const open = c.random() * Math.PI * 2;
    const speed = c.speed * 0.5;
    const count = 14;
    return Array.from({ length: count }, (_, i) => (i * Math.PI * 2) / count)
      .filter((a) => Math.abs(Math.atan2(Math.sin(a - open), Math.cos(a - open))) > 1.4)
      .map((a): Bullet => ({
        x: c.pencil.x + Math.cos(a) * radius,
        y: c.pencil.y + Math.sin(a) * radius,
        vx: -Math.cos(a) * speed,
        vy: -Math.sin(a) * speed,
        glyph: '◆',
        wait: 0.5,
      }));
  },
};
