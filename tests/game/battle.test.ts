import { describe, expect, it } from 'vitest';
import type { DodgeSpec } from '../../src/core/types';
import { BATTLE } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { createDodge, step, warnings, DIR, DT, PREVIEW, STAGES, WAVE } from '../../src/game/battle/engine';
import { PATTERNS } from '../../src/game/battle/patterns';
import { play, specFor } from './bot';

const IDS = BOSSES.map((boss) => boss.pattern);
/** 탄이 겨냥·추적·갈라짐·꺾임으로 나온 뒤 방향이 달라지는 패턴 */
const BENDS = [
  'graphSearch', 'searchTree', 'changingArrows', 'overfitSpiral', 'bugSwarm', 'questionVolley', 'questionBarrage',
  'errorFall', 'contestBoard',
];
const spec: DodgeSpec = specFor('semicolonRain', 2, 60, 7);

function run(s: DodgeSpec, ticks = 420) {
  const d = createDodge(s);
  for (let i = 0; i < ticks; i++) step(d, { x: Math.sin(i / 20), y: Math.cos(i / 31) });
  return d;
}

describe('탄막 엔진', () => {
  it('보스의 패턴 id마다 구현이 있다', () => {
    for (const id of IDS) expect(PATTERNS[id], id).toBeDefined();
  });

  it('같은 spec과 입력이면 결과가 같고 시드가 다르면 다르다', () => {
    for (const pattern of IDS) {
      expect(run({ ...spec, pattern }, 200)).toEqual(run({ ...spec, pattern }, 200));
      expect(run({ ...spec, pattern }, 200).bullets).not.toEqual(run({ ...spec, pattern, seed: 8 }, 200).bullets);
    }
  });

  it('7초에 끝나고 끝난 뒤에는 움직이지 않는다', () => {
    const d = run(spec, 419);
    expect(d.done).toBe(false);
    step(d, { x: 0, y: 0 });
    expect(d.done).toBe(true);
    const t = d.t;
    step(d, { x: 1, y: 0 });
    expect(d.t).toBe(t);
  });

  it('방향 단계를 지킨다(D64)', () => {
    for (const directions of [1, 2, 3] as const) {
      for (let seed = 0; seed < 50; seed++) {
        const d = createDodge({ ...spec, directions, seed });
        for (const dirs of d.waves) for (const dir of dirs) expect(STAGES[directions]).toContain(dir);
        if (directions === 1) expect(d.waves[0]).toEqual(['u']);
      }
    }
    // 1단계에서는 위로 가는 탄이 나오지 않는다(나온 뒤 방향이 바뀌는 패턴은 뺀다)
    for (const pattern of IDS.filter((id) => !BENDS.includes(id))) {
      const d = createDodge({ ...spec, pattern, directions: 1 });
      while (!d.done) {
        step(d, { x: 0, y: 0 });
        for (const b of d.bullets) expect(b.vy).toBeGreaterThan(-1);
      }
    }
    expect(Object.keys(DIR)).toHaveLength(8);
  });

  it('새 방향의 탄이 나오기 전에 예고하고, 다음 탄은 미리 만들어 둔다', () => {
    const d = createDodge(spec);
    step(d, { x: 0, y: 0 });
    expect(warnings(d)).toEqual(d.waves[0]);
    expect(d.bullets).toHaveLength(0);
    const first = d.pending[0].bullets.map((b) => b.glyph);
    for (let i = 0; i < 30; i++) step(d, { x: 0, y: 0 });
    expect(d.bullets.map((b) => b.glyph).slice(0, first.length)).toEqual(first);
    while (d.t < WAVE) step(d, { x: 0, y: 0 });
    expect(warnings(d)).toEqual(d.waves[1]);
  });

  it('피격 뒤 0.8초는 맞지 않고, 조각은 46~96px 안에 나와 5개까지 모인다', () => {
    const d = createDodge(spec);
    const still = { x: 0, y: 0 };
    const at = () => ({ x: d.pencil.x, y: d.pencil.y, vx: 0, vy: 0, glyph: ';' });
    d.bullets.push(at());
    step(d, still);
    d.bullets.push(at());
    step(d, still);
    expect(d.hits).toBe(1);
    for (let i = 0; i < 40; i++) step(d, still);
    expect(d.shard).not.toBeNull();
    const far = Math.hypot(d.shard!.x - d.pencil.x, d.shard!.y - d.pencil.y);
    expect(far).toBeGreaterThanOrEqual(BATTLE.shard.minDistance - 1);
    expect(far).toBeLessThanOrEqual(BATTLE.shard.maxDistance + 1);
    for (let i = 0; i < 300; i++) {
      d.bullets = [];
      if (d.shard) d.pencil = { ...d.shard };
      step(d, still);
    }
    expect(d.shards).toBe(spec.maxShards);
  });

  it('손으로 추적(preview)은 0.5초 앞의 탄까지 만들어 두고, 같은 입력이면 결과가 같다', () => {
    for (const pattern of IDS) {
      const s = { ...spec, pattern, preview: true };
      const d = createDodge(s);
      const seen = new Map<{ at: number }, number>(); // 발사 → 처음 보인 때
      const note = () => d.pending.forEach((shot) => seen.has(shot) || seen.set(shot, d.t));
      note();
      while (!d.done) {
        step(d, { x: Math.sin(d.t * 3), y: 0 });
        note();
      }
      expect(seen.size).toBeGreaterThan(3);
      for (const [shot, at] of seen) {
        expect(shot.at - at, `${pattern} ${shot.at}`).toBeGreaterThanOrEqual(Math.min(PREVIEW, shot.at) - DT - 1e-9);
      }
      expect(run(s, 200)).toEqual(run(s, 200));
    }
    expect(createDodge(spec).pending).toHaveLength(1);
  });

  it('디버깅(bulletRate 0.6)은 탄을 줄인다', () => {
    const count = (bulletRate: number) => {
      const d = createDodge({ ...spec, bulletRate });
      let total = 0;
      let before = 0;
      while (!d.done) {
        d.invincible = 1;
        step(d, { x: 0, y: 0 });
        total += Math.max(0, d.bullets.length - before);
        before = d.bullets.length;
      }
      return total;
    };
    expect(count(0.6)).toBeLessThan(count(1) * 0.8);
  });
});

describe('봇', () => {
  const SEEDS = Array.from({ length: 30 }, (_, i) => 1000 + i);
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const rows: string[] = [];

  it.each(IDS)('%s: 피할 길이 있고, 가만히 있는 것보다 움직이는 쪽이 낫다', (pattern) => {
    for (const directions of [1, 2, 3] as const) {
      for (const ready of [30, 60, 90]) {
        const run = (skill: 'sharp' | 'human' | 'still') => {
          const results = SEEDS.map((seed) => play(specFor(pattern, directions, ready, seed), skill));
          return [mean(results.map((r) => r.hits)), mean(results.map((r) => r.shards))];
        };
        const [sharp, human, still] = [run('sharp'), run('human'), run('still')];
        rows.push([pattern.padEnd(13), directions, ready, ...[...sharp, ...human, ...still].map((v) => v.toFixed(1))].join('\t'));
        const label = `${pattern} ${directions} ${ready}`;
        expect(sharp[0], label).toBeLessThan(1); // 늦지 않으면 거의 안 맞는다
        expect(human[0], label).toBeLessThan(still[0]);
        expect(human[1], label).toBeGreaterThan(1.5);
        expect(still[1]).toBe(0);
      }
    }
    if (import.meta.env.BOT_TABLE) console.log(rows.splice(0).join('\n'));
  }, 60000);
});
