// 정답지 검사: 주요 선택의 모든 조합을 코어로 돌려, 한 선택지가 모든 목표에서 이기는지 본다.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadCore, metrics, simulate } from './policy.mjs';

const SEEDS = 6;
const SHARDS = Math.max(2, Math.min(12, availableParallelism() - 4)); // 화면과 다른 작업의 몫을 남긴다
/** 플레이어가 노릴 만한 목표. 값이 클수록 좋다. 오른쪽은 차이로 치지 않는 폭 */
const GOALS = { gpa: 0.05, job: 1, grad: 0.3, coding: 1, project: 1, research: 1, infra: 1, teamwork: 1, network: 1, ability: 0.5, mental: 2 };
const AXES = {
  club: ['', 'algo', 'webapp', 'ai', 'secsys', '+sports', '+reading', '+hobby'], // 갈래마다 따로 고르므로 하나씩만 비교한다
  place: ['library', 'clubRoom'],
  asg: ['direct', 'assist', 'delegate', 'skip'],
  vacation: ['rest', 'project', 'study'],
  focus: ['study', 'project/dev', 'team/dev', 'dev', 'club/study', 'work', 'heal'],
  caf: [false, true],
  shop: ['', 'grow', 'exam'],
};
const FULL = process.env.E2E_FULL === '1';
const combos = () => Object.entries(AXES)
  .reduce((all, [axis, values]) => all.flatMap((c) => values.map((v) => ({ ...c, [axis]: v }))), [{}])
  .filter((c, i) => FULL || Math.imul(i + 1, 2654435761) >>> 30 === 0) // 평소에는 고르게 뽑은 1/4만, --all이면 전부
  .filter((c) => c.club || (c.place !== 'clubRoom' && c.focus !== 'club/study'));

function measure(core, c) {
  const [dept, central] = c.club.split('+');
  const [focus, second] = c.focus.split('/');
  const buy = { grow: ['book', 'lecture'], exam: ['energyBar', 'earplugs', 'summary'] }[c.shop];
  const route = { buy, dept, central, focus, second, place: c.place, asg: c.asg, caf: c.caf, vacation: c.vacation, job: 'be' };
  const sum = {};
  for (let seed = 1000; seed < 1000 + SEEDS; seed++) {
    for (const [k, v] of Object.entries(metrics(core, simulate(core, seed, route)))) sum[k] = (sum[k] ?? 0) + v / SEEDS;
  }
  return sum;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const shard = Number(process.argv[2]);
  const core = await loadCore();
  process.send(combos().filter((_, i) => i % SHARDS === shard).map((c) => ({ ...c, m: measure(core, c) })), () => process.exit(0));
}

export async function checkBalance(full) {
  const parts = await Promise.all(Array.from({ length: SHARDS }, (_, i) => new Promise((done, fail) => {
    const child = fork(fileURLToPath(import.meta.url), [String(i)], { env: { ...process.env, E2E_FULL: full ? '1' : '' } });
    child.once('message', done);
    child.once('exit', (code) => code && fail(new Error(`밸런스 점검 ${i} 실패`)));
  })));
  const rows = parts.flat();
  const best = {};
  const answers = [];
  for (const [axis, values] of Object.entries(AXES)) {
    best[axis] = Object.fromEntries(values.map((v) => [String(v) || '없음', Object.fromEntries(Object.keys(GOALS).map((g) =>
      [g, Math.round(Math.max(...rows.filter((r) => r[axis] === v).map((r) => r.m[g])) * 100) / 100]))]));
    for (const [name, own] of Object.entries(best[axis])) {
      const rivals = Object.entries(best[axis]).filter(([other]) => other !== name).map(([, b]) => b);
      const margin = Object.entries(GOALS).map(([g, eps]) => (own[g] - Math.max(...rivals.map((b) => b[g]))) / eps);
      if (margin.every((d) => d >= -1) && margin.some((d) => d > 1)) answers.push(`${axis}=${name}`);
    }
  }
  return { combos: rows.length, distinct: new Set(rows.map((r) => JSON.stringify(r.m))).size, best, answers };
}
