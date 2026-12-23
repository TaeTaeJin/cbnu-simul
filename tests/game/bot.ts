// 화면 없이 탄막을 돌려 보는 봇. 보이는 탄이 곧게 간다고 보고 앞을 살핀다.
// sharp는 늦지 않는 봇(피할 길이 있는지), human은 0.25초 전 모습을 보고 0.2초마다 고르는 봇(난이도 가늠).
import type { DodgeSpec } from '../../src/core/types';
import { BOSSES } from '../../src/data/bosses';
import { BATTLE } from '../../src/data/balance';
import { createDodge, step, DT, HIT_DISTANCE, PLAYER_SPEED, type Bullet, type Dodge, type Vec } from '../../src/game/battle/engine';

export type Skill = 'sharp' | 'human' | 'still';
const HABIT = { sharp: { every: 4, lag: 0 }, human: { every: 12, lag: 15 } };

const MOVES: Vec[] = [];
for (const x of [0, -1, 1]) for (const y of [0, -1, 1]) MOVES.push({ x, y });

function choose(d: Dodge, seen: Bullet[], ago: number): Vec {
  const { boxWidth: w, boxHeight: h } = d.spec;
  let best = MOVES[0];
  let bestCost = Infinity;
  for (const move of MOVES) {
    const length = Math.hypot(move.x, move.y) || 1;
    let { x, y } = d.pencil;
    let cost = 0;
    for (let k = 1; k <= 10; k++) {
      const t = k * 0.05;
      x = Math.max(8, Math.min(w - 8, x + (move.x / length) * PLAYER_SPEED * 0.05));
      y = Math.max(8, Math.min(h - 8, y + (move.y / length) * PLAYER_SPEED * 0.05));
      for (const b of seen) {
        const until = t + ago;
        const moving = !b.stop || b.stop.after > until ? until : Math.max(0, b.stop.after);
        // 출렁이는 탄은 속도 배율을 적분한 거리만큼 간다
        const far = !b.surge ? moving
          : moving - (b.surge.amp / b.surge.freq) * (Math.cos(b.surge.freq * (b.surge.age + moving)) - Math.cos(b.surge.freq * b.surge.age));
        const near = Math.hypot(b.x + b.vx * far - x, b.y + b.vy * far - y);
        if (near < HIT_DISTANCE + 5 && t > d.invincible) cost += (near < HIT_DISTANCE + 1 ? 100 : 20) / k;
      }
      if (k === 4 && d.shard) cost += Math.hypot(d.shard.x - x, d.shard.y - y) * 0.03;
    }
    if (!d.shard) cost += Math.hypot(x - w / 2, y - h / 2) * 0.01; // 가운데가 움직일 여지가 많다
    if (cost < bestCost) {
      bestCost = cost;
      best = move;
    }
  }
  return best;
}

export function play(spec: DodgeSpec, skill: Skill = 'sharp'): { hits: number; shards: number } {
  const d = createDodge(spec);
  let input: Vec = { x: 0, y: 0 };
  const history: Bullet[][] = [];
  for (let tick = 0; !d.done; tick++) {
    if (skill !== 'still') {
      const { every, lag } = HABIT[skill];
      history.push(d.bullets.map((b) => ({ ...b })));
      if (history.length > lag + 1) history.shift();
      if (tick % every === 0) input = choose(d, history[0], (history.length - 1) * DT);
    }
    step(d, input);
  }
  return { hits: d.hits, shards: d.shards };
}

/** 코어의 dodgeSpec과 같은 공식으로 만든 조건. 보스는 패턴 id로 찾는다. */
export function specFor(pattern: string, directions: 1 | 2 | 3, ready: number, seed: number): DodgeSpec {
  const boss = BOSSES.find((b) => b.pattern === pattern)!;
  const { box, speed } = BATTLE;
  return {
    mode: 'dodge',
    pattern,
    seed,
    boxWidth: Math.min(box.maxWidth, Math.round(box.width + ready * box.widthPer)),
    boxHeight: Math.min(box.maxHeight, Math.round(box.height + ready * box.heightPer)),
    bulletSpeed: Math.round(boss.speed * (speed.base - ready * speed.per)),
    bulletRate: 1,
    directions,
    preview: false,
    durationMs: BATTLE.dodgeMs,
    hitDamage: boss.damage * BATTLE.hitScale.dodge,
    maxHits: Math.ceil(BATTLE.dodgeMs / 800) + 1,
    maxShards: BATTLE.shard.max,
    zone: 0,
    sweepMs: 0,
    limitMs: 0,
    hint: 0,
  };
}
