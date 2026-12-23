// 탄막 실행기(M3-2). Phaser·DOM 없이 고정 간격으로만 움직인다. 같은 spec과 입력이면 결과가 같다.
// 좌표는 회피 상자의 왼쪽 위가 (0, 0)이다.
import { next } from '../../core/rng';
import type { DodgeSpec } from '../../core/types';
import { BATTLE } from '../../data/balance';
import { PATTERNS } from './patterns';

export const DT = 1 / 60;
export const PLAYER_SPEED = BATTLE.playerSpeed;
export const HIT_DISTANCE = BATTLE.hitRadius; // D65
export const INVINCIBLE = BATTLE.invincibleMs / 1000;
const SHARD = BATTLE.shard; // 조각이 나오는 거리와 간격(D66). 개수 상한은 spec이 정한다
export const WAVE = 2.3; // 물결 하나의 길이. 물결 수는 회피 시간이 정한다(D149)
export const WARN = 0.45; // 물결이 시작되고 탄이 나오기까지
const EDGE = 8; // 연필이 갈 수 있는 상자 안쪽 여백
const SHARD_MARGIN = 12;
const TAIL = 0.7; // 마지막에는 새 탄과 조각이 나오지 않는다
export const PREVIEW = 0.5; // 발사는 이 시간 앞에서 만든다. 겨냥이 낡지 않고, 손으로 추적은 그만큼 미리 본다
export const SAFE_BIRTH = 36; // 상자 안에서 생기는 탄은 연필에서 이만큼 떨어진 것만 나온다
// 스치기·지우개(D128)
export const GRAZE = { distance: HIT_DISTANCE + 9, perShard: 5, spark: 0.25 };
export const ERASE_RADIUS = 44;

export interface Vec {
  x: number;
  y: number;
}

/** 탄의 진행 방향. 'u'는 위에서 온다(아래로 간다). */
export type Dir = 'u' | 'l' | 'r' | 'd' | 'ul' | 'ur' | 'dl' | 'dr';
const S = Math.SQRT1_2;
export const DIR: Record<Dir, Vec> = {
  u: { x: 0, y: 1 }, l: { x: 1, y: 0 }, r: { x: -1, y: 0 }, d: { x: 0, y: -1 },
  ul: { x: S, y: S }, ur: { x: -S, y: S }, dl: { x: S, y: -S }, dr: { x: -S, y: -S },
};
export const STAGES: Record<1 | 2 | 3, Dir[]> = {
  1: ['u', 'l', 'r'],
  2: ['u', 'l', 'r', 'd'],
  3: ['u', 'l', 'r', 'd', 'ul', 'ur', 'dl', 'dr'],
};

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyph: string; // 그림용
  red?: boolean; // 빨간 채점 표시
  wave?: { amp: number; freq: number; age: number }; // 진행 방향의 옆으로 흔들림
  home?: { turn: number; time: number }; // 연필을 향해 도는 속도(rad/s)와 남은 시간
  stop?: { after: number; hold: number }; // after초 뒤 멈춰 hold초 있다가 사라진다
  wait?: number; // 나온 자리에서 이만큼 서 있다가 움직인다
  turn?: { after: number; hold: number }; // after초 뒤 hold초 멈췄다가 연필 쪽(상하좌우)으로 한 번 꺾는다
  curve?: number; // 진행 방향이 도는 속도(rad/s)
  surge?: { amp: number; freq: number; age: number }; // 속도가 1±amp배로 출렁인다
  split?: { after: number; angles: number[]; keep?: number }; // after초 뒤 갈라진다. keep은 다시 갈라질 횟수
  grazed?: true; // 스치기는 탄마다 한 번
}

export interface PatternContext {
  t: number; // 회피 시작부터 흐른 초
  wave: number; // 0부터. 회피 시간이 길수록 많다
  dirs: Dir[]; // 이번 물결의 방향
  beat: number; // 이 물결에서 몇 번째 발사인지
  random: () => number;
  pencil: Vec;
  box: { w: number; h: number };
  speed: number;
  calm: boolean; // 정규화·리팩터링: 가감속과 증식이 멈춘다
  memory: Record<string, number>; // 패턴이 발사 사이에 기억할 값
}

export interface Pattern {
  period: number; // 발사 간격(초)
  spawn: (c: PatternContext) => Bullet[];
}

export interface Dodge {
  spec: DodgeSpec;
  t: number;
  pencil: Vec;
  bullets: Bullet[];
  shard: Vec | null;
  shards: number;
  hits: number;
  invincible: number;
  grazes: number; // 스친 탄 수
  sparks: { x: number; y: number; t: number }[]; // 스친 자리의 불꽃(그림용)
  waves: Dir[][];
  /** 아직 나오지 않은 발사. 손으로 추적(preview)은 PREVIEW초 앞까지 만들어 보여 준다. */
  pending: { at: number; bullets: Bullet[] }[];
  cursor: { at: number; wave: number; beat: number } | null; // 다음에 만들 발사
  done: boolean;
  // 내부 상태
  patternRng: number;
  shardRng: number;
  shardWait: number;
  memory: Record<string, number>;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** 탄은 상자 밖에서 나온다. lane은 진행 방향의 옆으로 -1~1이다. */
export function entry(dir: Dir, lane: number, box: { w: number; h: number }, speed: number, glyph: string): Bullet {
  const d = DIR[dir];
  const p = { x: -d.y, y: d.x };
  const depth = (Math.abs(d.x) * box.w + Math.abs(d.y) * box.h) / 2 + 10;
  const span = spanOf(dir, box);
  return {
    x: box.w / 2 - d.x * depth + p.x * span * lane,
    y: box.h / 2 - d.y * depth + p.y * span * lane,
    vx: d.x * speed,
    vy: d.y * speed,
    glyph,
  };
}

/** lane 1에 해당하는 px. */
export function spanOf(dir: Dir, box: { w: number; h: number }): number {
  const d = DIR[dir];
  return (Math.abs(d.y) * box.w + Math.abs(d.x) * box.h) / 2;
}

/** 지금 위치를 지나는 lane(-1~1). 겨냥하는 탄에 쓴다. */
export function laneOf(dir: Dir, at: Vec, box: { w: number; h: number }): number {
  const d = DIR[dir];
  return clamp(((at.x - box.w / 2) * -d.y + (at.y - box.h / 2) * d.x) / spanOf(dir, box), -1, 1);
}

export function createDodge(spec: DodgeSpec): Dodge {
  const d: Dodge = {
    spec,
    t: 0,
    pencil: { x: spec.boxWidth / 2, y: spec.boxHeight / 2 },
    bullets: [],
    shard: null,
    shards: 0,
    hits: 0, grazes: 0, sparks: [],
    invincible: 0,
    waves: [],
    pending: [],
    cursor: { at: WARN, wave: 0, beat: 0 },
    done: false,
    patternRng: spec.seed >>> 0,
    shardRng: (spec.seed ^ 0x9e3779b9) >>> 0,
    shardWait: 0.5,
    memory: {},
  };
  // 방향은 시작할 때 정한다. 1단계의 첫 물결은 위에서만 온다(족보 안내)
  const pool = STAGES[spec.directions];
  const waves = Math.max(1, Math.round(spec.durationMs / 1000 / WAVE));
  for (let w = 0; w < waves; w++) {
    if (w === 0 && spec.directions === 1) {
      d.waves.push(['u']);
      continue;
    }
    const first = pool[Math.floor(random(d) * pool.length)];
    const rest = pool.filter((dir) => dir !== first);
    d.waves.push([first, rest[Math.floor(random(d) * rest.length)]]);
  }
  prepare(d);
  return d;
}

/** 곧 나올 발사를 만든다. 겨냥하는 탄은 만든 때의 연필 위치를 쓴다. 물결이 바뀌면 예고 시간만큼 쉰다. */
function prepare(d: Dodge): void {
  const { spec } = d;
  // 미리 보기가 없으면 한 발사 간격만큼만 앞선다(길어도 PREVIEW). 간격이 짧은 겨냥 탄이 옛 위치를 노리지 않게
  const period = PATTERNS[spec.pattern].period / (spec.bulletRate * BATTLE.bulletDensity);
  const due = (at: number) => at <= d.t + PREVIEW;
  while (d.cursor && (spec.preview ? due(d.cursor.at) : !d.pending.length && (period <= PREVIEW || due(d.cursor.at)))) {
    const { at, wave, beat } = d.cursor;
    if (at >= spec.durationMs / 1000 - TAIL) {
      d.cursor = null;
      return;
    }
    const bullets = PATTERNS[spec.pattern].spawn({
      t: at, wave, dirs: d.waves[wave], beat, random: () => random(d), pencil: { ...d.pencil },
      box: { w: spec.boxWidth, h: spec.boxHeight }, speed: spec.bulletSpeed, memory: d.memory,
      calm: spec.calm === true,
    });
    d.pending.push({ at, bullets });
    const next = at + period;
    // 물결이 끝나면 바로 다음 물결의 첫 발사로 옮긴다. 그래야 그 발사도 PREVIEW초 앞에서 만든다
    d.cursor = next >= (wave + 1) * WAVE && wave < d.waves.length - 1
      ? { at: (wave + 1) * WAVE + WARN, wave: wave + 1, beat: 0 }
      : { at: next, wave, beat: beat + 1 };
  }
}

function random(d: Dodge): number {
  const [value, rng] = next(d.patternRng);
  d.patternRng = rng;
  return value;
}

function shardRandom(d: Dodge): number {
  const [value, rng] = next(d.shardRng);
  d.shardRng = rng;
  return value;
}

/** 지금 가장자리에 예고할 방향. */
export function warnings(d: Dodge): Dir[] {
  return d.waves.filter((_, w) => d.t >= w * WAVE && d.t < w * WAVE + WARN).flat();
}

function placeShard(d: Dodge): Vec {
  const { boxWidth: w, boxHeight: h } = d.spec;
  const m = SHARD_MARGIN;
  let best: Vec = { x: w / 2, y: h / 2 };
  for (let i = 0; i < 12; i++) {
    const angle = shardRandom(d) * Math.PI * 2;
    const far = SHARD.minDistance + shardRandom(d) * (SHARD.maxDistance - SHARD.minDistance);
    const at = { x: d.pencil.x + Math.cos(angle) * far, y: d.pencil.y + Math.sin(angle) * far };
    if (at.x >= m && at.x <= w - m && at.y >= m && at.y <= h - m) return at;
    best = { x: clamp(at.x, m, w - m), y: clamp(at.y, m, h - m) };
  }
  return best;
}

function move(b: Bullet, pencil: Vec): boolean {
  if (b.stop) {
    if (b.stop.after > 0) b.stop.after -= DT;
    else {
      b.stop.hold -= DT;
      return b.stop.hold > 0; // 멈춘 동안은 움직이지 않는다
    }
  }
  if (b.wait && b.wait > 0) {
    b.wait -= DT;
    return true;
  }
  if (b.turn) {
    if (b.turn.after > 0) b.turn.after -= DT;
    else if (b.turn.hold > 0) {
      b.turn.hold -= DT;
      return true; // 꺾기 전에 멈칫하는 것이 예고다
    } else {
      const speed = Math.hypot(b.vx, b.vy);
      const dx = pencil.x - b.x;
      const dy = pencil.y - b.y;
      const flat = Math.abs(dx) > Math.abs(dy);
      b.vx = flat ? Math.sign(dx) * speed : 0;
      b.vy = flat ? 0 : Math.sign(dy) * speed;
      delete b.turn;
    }
  }
  if (b.curve) {
    const [cos, sin] = [Math.cos(b.curve * DT), Math.sin(b.curve * DT)];
    [b.vx, b.vy] = [b.vx * cos - b.vy * sin, b.vx * sin + b.vy * cos];
  }
  if (b.home && b.home.time > 0) {
    b.home.time -= DT;
    const speed = Math.hypot(b.vx, b.vy);
    const now = Math.atan2(b.vy, b.vx);
    let turn = Math.atan2(pencil.y - b.y, pencil.x - b.x) - now;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const angle = now + clamp(turn, -b.home.turn * DT, b.home.turn * DT);
    b.vx = Math.cos(angle) * speed;
    b.vy = Math.sin(angle) * speed;
  }
  let rate = 1;
  if (b.surge) {
    b.surge.age += DT;
    rate = 1 + b.surge.amp * Math.sin(b.surge.age * b.surge.freq);
  }
  b.x += b.vx * rate * DT;
  b.y += b.vy * rate * DT;
  if (b.wave) {
    const speed = Math.hypot(b.vx, b.vy) || 1;
    const before = Math.sin(b.wave.age * b.wave.freq);
    b.wave.age += DT;
    const shift = (Math.sin(b.wave.age * b.wave.freq) - before) * b.wave.amp;
    b.x += (-b.vy / speed) * shift;
    b.y += (b.vx / speed) * shift;
  }
  return true;
}

/** 갈라진 탄. 진행 방향에서 angles만큼 벌어진다. */
function children(b: Bullet): Bullet[] {
  const { angles, keep = 0 } = b.split!;
  const speed = Math.hypot(b.vx, b.vy);
  const now = Math.atan2(b.vy, b.vx);
  return angles.map((spread): Bullet => ({
    x: b.x, y: b.y, glyph: b.glyph, red: b.red,
    vx: Math.cos(now + spread) * speed, vy: Math.sin(now + spread) * speed,
    split: keep > 0 ? { after: 0.4, angles, keep: keep - 1 } : undefined,
  }));
}

/** 한 칸(1/60초) 진행. input은 방향(-1~1)이다. */
export function step(d: Dodge, input: Vec): void {
  if (d.done) return;
  const { spec } = d;
  const { boxWidth: w, boxHeight: h } = spec;
  d.t += DT;

  const length = Math.hypot(input.x, input.y);
  const scale = length > 1 ? 1 / length : 1; // 대각선도 같은 속도
  d.pencil.x = clamp(d.pencil.x + input.x * scale * PLAYER_SPEED * DT, EDGE, w - EDGE);
  d.pencil.y = clamp(d.pencil.y + input.y * scale * PLAYER_SPEED * DT, EDGE, h - EDGE);
  d.invincible = Math.max(0, d.invincible - DT);

  const end = spec.durationMs / 1000;
  if (d.pending.length && d.t >= d.pending[0].at) {
    d.bullets.push(...d.pending.shift()!.bullets.filter((b) => b.x < 0 || b.x > w || b.y < 0 || b.y > h
      || Math.hypot(b.x - d.pencil.x, b.y - d.pencil.y) >= SAFE_BIRTH));
  }
  prepare(d);

  const born: Bullet[] = [];
  d.bullets = d.bullets.filter((b) => {
    if (!move(b, d.pencil)) return false;
    if (b.split) {
      b.split.after -= DT;
      if (b.split.after <= 0) {
        born.push(...children(b));
        return false;
      }
    }
    const gap = Math.hypot(b.x - d.pencil.x, b.y - d.pencil.y);
    if (spec.graze && d.invincible <= 0 && !b.grazed && gap >= HIT_DISTANCE && gap < GRAZE.distance) {
      b.grazed = true;
      d.grazes++;
      d.sparks.push({ x: (b.x + d.pencil.x) / 2, y: (b.y + d.pencil.y) / 2, t: d.t });
      if (d.grazes % GRAZE.perShard === 0 && d.shards < spec.maxShards) d.shards++;
    }
    if (d.invincible <= 0 && gap < HIT_DISTANCE) {
      d.hits++;
      d.invincible = INVINCIBLE;
      return false;
    }
    // 상자를 지나 멀어진 탄은 버린다
    const away = (b.x - w / 2) * b.vx + (b.y - h / 2) * b.vy > 0;
    return !away || (b.x > -30 && b.x < w + 30 && b.y > -30 && b.y < h + 30);
  });
  d.bullets.push(...born);
  if (d.sparks.length) d.sparks = d.sparks.filter((s) => d.t - s.t < GRAZE.spark);

  if (d.shard) {
    if (Math.hypot(d.shard.x - d.pencil.x, d.shard.y - d.pencil.y) < SHARD.pickRadius) {
      d.shard = null;
      d.shards++;
      if (spec.eraser) d.bullets = d.bullets.filter((b) => Math.hypot(b.x - d.pencil.x, b.y - d.pencil.y) >= ERASE_RADIUS);
      d.shardWait = SHARD.respawnMs / 1000;
    }
  } else if (d.shards < spec.maxShards && d.t < end - TAIL) { // 스치기로 다 차면 더 나오지 않는다
    d.shardWait -= DT;
    if (d.shardWait <= 0) d.shard = placeShard(d);
  }

  // 조각을 다 모으면 바로 끝난다(D149)
  if (d.shards >= spec.maxShards || d.t >= end - DT / 2) d.done = true;
}
