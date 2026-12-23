// 타이밍 시험(D148). 막대가 오가고, 맞는 칸에 왔을 때 누른다. Phaser·DOM 없이 시간만 받아 움직인다.
import { next } from '../../core/rng';
import type { DodgeSpec } from '../../core/types';
import { TIMING } from '../../data/balance';

export interface Timing {
  spec: DodgeSpec;
  pos: number; // 막대의 자리 0~1
  dir: 1 | -1;
  zone: number; // 맞는 칸의 가운데
  tries: number; // 끝난 문제 수. maxShards번이면 끝난다
  passes: number; // 이번 문제에서 끝에 닿은 횟수
  hits: number;
  shards: number;
  last: 'good' | 'near' | 'miss' | null; // 방금 결과(그림용)
  pause: number; // 결과를 보여 주느라 멈춘 ms
  done: boolean;
  rng: number;
}

export function createTiming(spec: DodgeSpec): Timing {
  const t: Timing = {
    spec, pos: 0, dir: 1, zone: 0.5, tries: 0, passes: 0, hits: 0, shards: 0, last: null, pause: 0, done: false, rng: spec.seed >>> 0,
  };
  t.zone = place(t);
  return t;
}

/** 막대에서 멀리 떨어진 자리. 칸은 막대 밖으로 나가지 않는다 */
function place(t: Timing): number {
  const half = t.spec.zone / 2;
  for (let i = 0; ; i++) {
    const [value, rng] = next(t.rng);
    t.rng = rng;
    const at = half + value * (1 - t.spec.zone);
    if (Math.abs(at - t.pos) > 0.3 || i > 20) return at;
  }
}

/** 지금 막대가 한쪽 끝에서 다른 끝까지 가는 시간. 맞힐수록 짧아진다. 정규화(calm)면 일정하다 */
export const sweepNow = (t: Timing): number => t.spec.sweepMs / (t.spec.calm ? 1 : TIMING.faster ** t.shards);

export function stepTiming(t: Timing, ms: number): void {
  if (t.done) return;
  if (t.pause > 0) {
    t.pause -= ms;
    if (t.pause > 0) return;
    if (t.tries >= t.spec.maxShards) {
      t.done = true;
      return;
    }
    t.zone = place(t);
    t.passes = 0;
    t.last = null;
    return;
  }
  t.pos += (t.dir * ms) / sweepNow(t);
  if (t.pos >= 1 || t.pos <= 0) {
    t.pos = t.pos >= 1 ? 1 : 0;
    t.dir = t.pos === 1 ? -1 : 1;
    t.passes += 1;
    if (t.passes >= TIMING.passes) answer(t, 'miss'); // 너무 오래 기다렸다
  }
}

/** 지금 누르면 어떻게 되는가 */
export function judge(t: Timing): 'good' | 'near' | 'miss' {
  const off = Math.abs(t.pos - t.zone) - t.spec.zone / 2;
  if (off <= 0) return 'good';
  return t.spec.graze && off <= TIMING.near ? 'near' : 'miss';
}

export function press(t: Timing): void {
  if (t.done || t.pause > 0) return;
  answer(t, judge(t));
}

function answer(t: Timing, result: 'good' | 'near' | 'miss'): void {
  t.last = result;
  t.tries += 1;
  if (result === 'good') t.shards += 1;
  if (result === 'miss') t.hits += 1;
  t.pause = TIMING.pauseMs;
}
