// 사용법은 docs/06-testing.md. npm run e2e -- [--all | --routes R01,C1 | --no-browser] [--no-balance] [--update]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkBalance } from './balance.mjs';
import { playAll } from './browser.mjs';
import { buildCore, loadCore, metrics, simulate } from './policy.mjs';
import { COVER, REAL, ROUTES, SEED } from './routes.mjs';
import { actionKey } from './ui.mjs';

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const FILE = resolve(import.meta.dirname, 'baseline.json');
const old = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { routes: {}, best: {} };
const semesterName = (s) => `${Math.floor(s / 2) + 1}-${(s % 2) + 1}`;
let failed = false;
const fail = (text) => { failed = true; console.log(`  실패: ${text}`); };

/** 바뀐 값만 "이름 전→후"로 */
const diff = (a = {}, b = {}) => Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]).map((k) => `${k} ${a[k] ?? '없음'}→${b[k] ?? '없음'}`);

await buildCore();
const core = await loadCore();

console.log('\n[1] 루트 기준값 (코어)');
const routes = {};
const changed = [];
for (const [id, route] of Object.entries(ROUTES)) {
  routes[id] = {};
  simulate(core, SEED, route, (s) => { routes[id][semesterName(s.semester)] = metrics(core, s); });
  if (!old.routes[id]) {
    changed.push(id);
    console.log(`  ${id} ${route.name}: 새 루트`);
    continue;
  }
  for (const semester of Object.keys({ ...old.routes[id], ...routes[id] })) {
    const lines = diff(old.routes[id][semester], routes[id][semester]);
    if (!lines.length) continue;
    if (!changed.includes(id)) changed.push(id);
    console.log(`  ${id} ${route.name} ${semester}: ${old.routes[id][semester] ? lines.join(', ') : '새 학기'}`);
  }
}
const ends = Object.values(routes).map((r) => JSON.stringify(Object.values(r).at(-1)));
if (new Set(ends).size !== ends.length) fail('결과가 똑같은 루트가 있습니다');
console.log(`  루트 ${ends.length}개, 바뀐 루트 ${changed.length}개`);

console.log('\n[2] 정답지 검사');
// 화면만 다시 볼 때는 --no-balance로 따로 돌릴 수 있다. 기준값은 정답지 검사까지 해야 저장한다
const balance = has('--no-balance') ? { combos: 0, distinct: 0, best: {}, answers: [] } : await checkBalance(has('--all'));
console.log(`  조합 ${balance.combos}개, 서로 다른 결과 ${balance.distinct}개`);
for (const [axis, options] of Object.entries(balance.best)) {
  for (const [name, values] of Object.entries(options)) {
    const lines = diff(old.best[axis]?.[name], values);
    if (lines.length && old.best[axis]?.[name]) console.log(`  ${axis}=${name} 최고값: ${lines.join(', ')}`);
  }
}
for (const answer of balance.answers) fail(`모든 목표에서 이기는 선택: ${answer}`);

if (!has('--no-browser')) {
  const all = { ...REAL, ...ROUTES, ...COVER };
  const listed = args[args.indexOf('--routes') + 1]?.split(',');
  // 기본은 바뀐 루트와 대표 3개(마우스·새로고침, 버튼 전수, 기본)
  const ids = has('--all') ? Object.keys(all) : has('--routes') ? listed : [...new Set(['R05', 'R10', 'R01', ...changed])];
  console.log(`\n[3] 브라우저 ${ids.length}판`);
  const { results, covered } = await playAll(core, Object.fromEntries(ids.map((id) => {
    if (!all[id]) throw new Error(`없는 루트: ${id}`);
    return [id, all[id]];
  })), (r) => {
    console.log(`  ${r.errors.length ? '✗' : '✓'} ${r.id} ${r.name}: 행동 ${r.actions}, 버튼 ${r.clicks}, 대조 ${r.checks}, 버튼 전수 ${r.audits}, 이어하기 ${r.reloads}${r.dodges ? `, 실제 회피(피격/조각) ${r.dodges.join(' ')}` : ''}`);
    r.errors.slice(0, 5).forEach(fail);
  });
  const total = (key) => results.reduce((sum, r) => sum + r[key], 0);
  console.log(`  합계: 버튼 ${total('clicks')}, 상태 대조 ${total('checks')}, 버튼 전수 ${total('audits')}, 이어하기 ${total('reloads')}`);
  for (const text of new Set(results.flatMap((r) => r.clipped))) fail(`글자 잘림 ${text}`);
  if (has('--all')) {
    const known = new Set();
    for (const route of Object.values(ROUTES)) for (let seed = 0; seed < 12; seed++) reachable(route, seed, known);
    const missed = [...known].filter((key) => !covered.has(key));
    console.log(`  행동 종류 ${covered.size}개 실행, 못 해 본 것 ${missed.length}개 ${missed.join(' ')}`);
  }
}

/** 이 루트를 가는 동안 고를 수 있던 행동 종류를 모은다. */
function reachable(route, seed, known) {
  const watching = { ...core, reduce: (s, a) => { core.availableActions(s).forEach((x) => known.add(actionKey(x))); return core.reduce(s, a); } };
  simulate(watching, seed, route);
}

if (has('--update')) {
  if (failed || has('--no-balance')) console.log('\n실패가 있거나 정답지 검사를 건너뛰어 기준값을 저장하지 않았습니다.');
  else {
    writeFileSync(FILE, `${JSON.stringify({ routes, best: balance.best }, null, 1)}\n`);
    console.log('\n기준값을 저장했습니다: tests/e2e/baseline.json');
  }
} else if (changed.length) console.log('\n기준값과 다른 루트가 있습니다. 의도한 변화면 --update로 저장하세요.');
console.log(failed ? '\n결과: 실패' : '\n결과: 통과');
process.exit(failed ? 1 : 0);
