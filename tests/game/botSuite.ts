// 봇 시험. 오래 걸려 파일 넷으로 나눠 함께 돌린다. 평소에는 시드 6개, FULL=1이면 60개.
import { describe, expect, it } from 'vitest';
import { BOSSES } from '../../src/data/bosses';
import { play, specFor } from './bot';

const FULL = Boolean(import.meta.env.FULL);
const SEEDS = Array.from({ length: FULL ? 60 : 6 }, (_, i) => 1000 + i);
const PARTS = 4;
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
type Result = Record<'sharp' | 'human' | 'still', { hits: number; shards: number }>;

/** 방향·준비도 한 조합의 평균 */
function measure(pattern: string, directions: 1 | 2 | 3, ready: number): Result {
  const run = (skill: keyof Result) => {
    const results = SEEDS.map((seed) => play(specFor(pattern, directions, ready, seed), skill));
    return { hits: mean(results.map((r) => r.hits)), shards: mean(results.map((r) => r.shards)) };
  };
  return { sharp: run('sharp'), human: run('human'), still: run('still') };
}

function check({ sharp, human, still }: Result, label: string): void {
  expect(sharp.hits, label).toBeLessThan(1); // 피할 길이 있다: 늦지 않으면 거의 안 맞는다
  expect(human.hits, label).toBeLessThan(still.hits);
  expect(human.shards, label).toBeGreaterThan(3.5);
  expect(still.shards, label).toBe(0);
}

export function botSuite(part: number): void {
  // 탄막으로 치르는 보스만 잰다. 타이밍·순서는 examModes.test.ts (D148)
  const ids = [...new Set(BOSSES.filter((boss) => boss.mode === 'dodge').map((boss) => boss.pattern))].filter((_, i) => i % PARTS === part);
  describe('봇', () => {
    it.each(ids)('%s: 피할 길이 있고, 가만히 있는 것보다 움직이는 쪽이 낫다', (pattern) => {
      const results = ([1, 2, 3] as const).flatMap((directions) => (FULL ? [30, 60, 90] : [30, 90])
        .map((ready) => ({ label: `${pattern} ${directions} ${ready}`, result: measure(pattern, directions, ready) })));
      // 시드가 적으면 조합 하나는 흔들리므로 평소에는 조합 전체의 평균을 본다
      if (FULL) results.forEach(({ result, label }) => check(result, label));
      else {
        const average = (skill: keyof Result) => ({
          hits: mean(results.map((r) => r.result[skill].hits)), shards: mean(results.map((r) => r.result[skill].shards)),
        });
        check({ sharp: average('sharp'), human: average('human'), still: average('still') }, pattern);
      }
    }, 600000);
  });
}
