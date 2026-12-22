// 루트를 행동으로 옮기는 정책. 브라우저 점검과 밸런스 점검이 함께 쓴다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { LAST_SEMESTER } from './routes.mjs';

export const ROOT = resolve(import.meta.dirname, '../..');
export const CACHE = resolve(ROOT, 'node_modules/.cache/e2e');
const CORE = resolve(CACHE, 'core/core.js');

export async function buildCore() {
  mkdirSync(CACHE, { recursive: true });
  const entry = resolve(CACHE, 'entry.ts');
  const from = (path) => JSON.stringify(resolve(ROOT, 'src', path));
  writeFileSync(entry, `export * from ${from('core')}; export { COURSES } from ${from('data/courses')}; export * as names from ${from('game/names')};`);
  await build({
    root: ROOT, configFile: false, publicDir: false, logLevel: 'error',
    build: { outDir: resolve(CACHE, 'core'), minify: false, lib: { entry, formats: ['es'], fileName: () => 'core.js' } },
  });
}
export const loadCore = () => import(pathToFileURL(CORE).href);

export const finished = (s) => s.semester === LAST_SEMESTER && s.phase === 'grades';

/** 루트 r이 지금 고를 행동. memo는 한 판 동안 유지하는 빈 객체. */
export function decide({ availableActions, COURSES }, s, r, memo) {
  const actions = availableActions(s);
  const find = (type, ok = () => true) => actions.find((a) => a.type === type && ok(a));
  const key = `${s.semester}${s.phase}`;
  if (memo.key !== key) Object.assign(memo, { key, studied: 0 });

  if (s.phase === 'clubFair') {
    for (const slot of ['dept', 'central']) {
      if (r[slot] && s.clubs[slot] !== r[slot]) return find('joinClub', (a) => a.club === r[slot]);
    }
  }
  if (s.phase === 'register') {
    const taken = s.courses.filter((p) => COURSES[p.course].kind === 'elec').length;
    const rank = ({ course }) => {
      const c = COURSES[course];
      return (Boolean(c.team) === Boolean(r.team) ? 0 : 2) + (c.tags.includes(r.job) ? 0 : 1);
    };
    const wanted = actions
      .filter((a) => a.type === 'toggleElective' && !s.courses.some((p) => p.course === a.course))
      .sort((a, b) => rank(a) - rank(b));
    if (taken < (s.semester === 1 ? (r.team ? 1 : 0) : 2) && wanted.length) return wanted[0];
  }
  if (s.phase === 'create' && r.gender && s.gender !== r.gender) return find('setGender', (a) => a.gender === r.gender);
  if (s.phase === 'vacation') return find('vacation', (a) => a.card === (r.vacation ?? 'rest')) ?? find('vacation');
  if (!s.phase.startsWith('turn')) return find('next');

  const low = s.courses.filter((p) => p.readiness !== null).sort((a, b) => a.readiness - b.readiness)[0]?.course;
  const job = (a) => a.job === r.job;
  const study = () => find('focusStudy', (a) => a.course === low && a.place === r.place);
  if (!s.assignmentDone && r.asg !== 'skip') {
    const assignment = find('assignment', (a) => a.mode === r.asg) ?? find('assignment', (a) => a.mode === 'delegate');
    if (assignment) return assignment;
  }
  if (s.offer) {
    const accept = s.offer === 'teamProject' ? find('acceptOffer', job) : find('acceptOffer', (a) => a.course === low);
    return (r.offer !== false && accept) || find('declineOffer');
  }
  if (r.caf && find('caffeine')) return find('caffeine');
  if (s.mental < (r.care ?? 35) && find('rest')) return find('rest');
  if (memo.studied < (r.study ?? 0) && study()) {
    memo.studied += 1;
    return study();
  }
  const spend = {
    study,
    all: () => find('studyAll', (a) => a.place === r.place) ?? study(),
    project: () => find('project', job),
    team: () => find('teamProject', job),
    dev: () => find('devStudy', job),
    club: () => find('clubActivity'),
    work: () => find('work', (a) => a.work === 'tutor') ?? find('work', (a) => a.work === 'cafe'),
    exercise: () => find('exercise'),
    heal: () => (s.fatigue > 25 ? find('rest') : undefined) ?? find('exercise'),
    leisure: () => find('leisure') ?? find('rest'),
  };
  return spend[r.focus]() ?? (r.second && spend[r.second]()) ?? find('next');
}

/** 코어만으로 한 판. onSemester는 학기 성적이 나올 때마다 불린다. */
export function simulate(core, seed, route, onSemester) {
  let s = core.newGame(seed);
  const memo = {};
  for (let step = 0; step < 3000; step++) {
    const before = s;
    s = core.reduce(s, decide(core, s, route, memo) ?? {}).state;
    if (s === before) break;
    if (s.phase === 'grades' && before.phase !== 'grades') onSemester?.(s);
    if (finished(s)) return s;
  }
  throw new Error(`진행이 막힘: 학기 ${s.semester} ${s.phase} ${JSON.stringify(route)}`);
}

/** 비교용 요약. job·grad는 docs/03 §8의 취업 서류 점수와 대학원 서류 점수(학부연구생 제외). */
export function metrics({ gpa, COURSES }, s) {
  const scored = s.history.filter((h) => h.score !== null);
  const credits = scored.reduce((sum, h) => sum + COURSES[h.course].credits, 0);
  const percent = scored.reduce((sum, h) => sum + COURSES[h.course].credits * h.score, 0) / credits;
  const tag = Math.max(...Object.values(s.jobTags));
  const average = gpa(s.history);
  const e = s.exp;
  const all = {
    gpa: average,
    job: 0.35 * tag + 0.25 * e.project + 0.15 * e.coding + (0.15 * average * 100) / 4.5 + 0.1 * e.teamwork + 0.05 * e.ai,
    grad: Math.min(40, percent * 0.4 + Math.min(5, e.research / 10)),
    ...e,
    tag,
    ability: Object.values(s.abilities).reduce((a, b) => a + b, 0),
    mental: s.mental,
    fatigue: s.fatigue,
    money: s.money,
    F: scored.filter((h) => h.score < 50).length,
  };
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Math.round(v * 100) / 100]));
}
