// 루트를 행동으로 옮기는 정책. 브라우저 점검과 밸런스 점검이 함께 쓴다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

export const ROOT = resolve(import.meta.dirname, '../..');
/** 저장소를 복사해 따로 점검할 때는 E2E_CACHE로 빌드 자리를 나눈다 */
export const CACHE = process.env.E2E_CACHE ?? resolve(ROOT, 'node_modules/.cache/e2e');
const CORE = resolve(CACHE, 'core/core.js');

export async function buildCore() {
  mkdirSync(CACHE, { recursive: true });
  const entry = resolve(CACHE, 'entry.ts');
  const from = (path) => JSON.stringify(resolve(ROOT, 'src', path));
  writeFileSync(entry, `export * from ${from('core')}; export { COURSES } from ${from('data/courses')}; export { SHOP } from ${from('data/balance')}; export { METHODS, FAMILIES } from ${from('data/methods')}; export { TRAITS } from ${from('data/traits')}; export { ACTIVITIES } from ${from('data/activities')}; export { ENDINGS } from ${from('data/endings')}; export { EVENTS } from ${from('data/events')}; export { BOSSES } from ${from('data/bosses')}; export { LABS, ROUND_NAMES, JOB_ROUNDS } from ${from('data/final')}; export * as guide from ${from('game/battle/guide')}; export * as names from ${from('game/names')};`);
  await build({
    root: ROOT, configFile: false, publicDir: false, logLevel: 'error',
    build: { outDir: resolve(CACHE, 'core'), minify: false, lib: { entry, formats: ['es'], fileName: () => 'core.js' } },
  });
}
export const loadCore = () => import(pathToFileURL(CORE).href);

/** 한 판은 엔딩에서 끝난다 */
export const finished = (s) => s.phase === 'ending';

/** 보스전(D82). 전략은 쓸 수 있는 첫 턴에 쓴다. 회피 결과는 루트의 skill로 정한다. */
export const dodgeResult = (r) => ({ hits: (r.skill ?? [2, 4])[0], shards: (r.skill ?? [2, 4])[1] });
function fight(core, s, r, find) {
  if (s.battle.step === 'dodge') return { type: 'dodge', ...dodgeResult(r) };
  if (s.battle.practice && (r.blank || r.mock === false)) return find('skipPractice');
  if (r.blank) return find('battle', (a) => a.command === 'giveUp');
  return (r.plan !== false && s.battle.turn < 3 ? find('battle', (a) => a.command === 'plan') : undefined)
    ?? find('battle', (a) => a.command === styleOf(core, s, r)) ?? find('battle', (a) => a.command === 'solve');
}
/** 풀이 방식(D110). 배열이면 턴마다 다르게 */
/** 따로 정하지 않은 루트는 화면의 안내대로 보스에게 잘 먹히는 방식으로 푼다(D127) */
const styleOf = (core, s, r) => (Array.isArray(r.style) ? r.style[s.battle.turn - 1] : r.style) ?? core.matchup(s, s.battle.boss).favors;

/** 계절학기를 들어야 하는가: F가 남았거나, 남은 학기마다 15학점으로는 모자랄 때(D108). seasonal false면 듣지 않는다 */
function needsSeasonal(core, s, r) {
  if (r.seasonal === false) return false;
  const plan = core.creditPlan?.(s);
  return r.seasonal || s.history.some((h) => h.score !== null && h.score < 50) || (plan && plan.remaining - 9 > plan.semestersLeft * 15);
}

/** 방학 방침: 앞에 있는 카드부터 고른다. 카드 이름 하나만 주면 그 카드 다음에 쉬는 쪽을 고른다 */
const VACATION_PLANS = {
  rest: ['rest', 'travel', 'volunteer'],
  project: ['project', 'hackathon', 'contest', 'opensource'],
  study: ['books', 'paper', 'cert'],
};

/** 루트 r이 지금 고를 행동. memo는 한 판 동안 유지하는 빈 객체. */
export function decide(core, s, r, memo) {
  const { availableActions, COURSES } = core;
  const actions = availableActions(s);
  const find = (type, ok = () => true) => actions.find((a) => a.type === type && ok(a));
  const key = `${s.semester}${s.phase}${s.half}`;
  if (memo.key !== key) Object.assign(memo, { key, studied: 0 });

  if (s.phase === 'clubFair') {
    for (const slot of ['dept', 'central']) {
      if (r[slot] && s.clubs[slot] !== r[slot]) return find('joinClub', (a) => a.club === r[slot]);
    }
  }
  if (s.phase === 'register') {
    // P/NP 세미나는 상한에 들지 않으니 들을 수 있으면 듣는다(D145)
    const free = r.light ? undefined : find('toggleElective', (a) => COURSES[a.course].pass && !s.courses.some((p) => p.course === a.course));
    if (free) return free;
    const taken = s.courses.filter((p) => COURSES[p.course].kind === 'elec' && !COURSES[p.course].pass).length;
    const rank = ({ course }) => {
      const c = COURSES[course];
      return (Boolean(c.team) === Boolean(r.team) ? 0 : 2) + (c.tags.includes(r.job) ? 0 : 1);
    };
    const wanted = actions
      .filter((a) => a.type === 'toggleElective' && !COURSES[a.course].pass && !s.courses.some((p) => p.course === a.course))
      .sort((a, b) => rank(a) - rank(b));
    if ((!find('next') || taken < (s.semester === 1 ? (r.team ? 1 : 0) : s.semester > 3 && !r.light ? 9 : 2)) && wanted.length) return wanted[0];
  }
  if (s.phase === 'create' && r.gender && s.gender !== r.gender) return find('setGender', (a) => a.gender === r.gender);
  if (s.phase === 'create' && r.trait && s.trait !== r.trait) return find('setTrait', (a) => a.trait === r.trait);
  const chosen = find('chooseTrack', (a) => a.track === (r.track ?? 'sw'))
    ?? (r.methods ?? []).map((id) => find('pickMethod', (a) => a.method === id)).find(Boolean)
    ?? find('pickMethod', (a) => core.METHODS[a.method].family === r.family) ?? find('pickMethod')
    ?? ((s.career === null && (s.semester !== 5 || r.early)) || (r.change && s.semester === 7) ? find('setCareer', (a) => a.career === (s.semester === 7 && r.change ? r.change : r.career ?? 'job')) : undefined)
    ?? (r.join ?? []).map((id) => find('joinActivity', (a) => a.activity === id)).find(Boolean);
  if (chosen && !(chosen.type === 'setCareer' && chosen.career === s.career) && !(chosen.type === 'chooseTrack' && chosen.track === s.track)) return chosen;
  if (s.phase === 'vacation') {
    const fixed = find('vacation', (a) => a.card === 'capstoneFix')
      ?? (needsSeasonal(core, s, r) ? find('vacation', (a) => a.card === 'seasonal') : undefined);
    if (fixed) return fixed;
    const plan = VACATION_PLANS[r.vacation ?? 'rest'] ?? [r.vacation, ...VACATION_PLANS.rest];
    for (const card of plan) if (find('vacation', (a) => a.card === card)) return find('vacation', (a) => a.card === card);
    return find('vacation') ?? find('next'); // 고를 카드가 없으면 넘어간다
  }
  // 랜덤 이벤트(D131)는 두 선택지를 번갈아 고른다
  if (s.event) return find('event', (a) => a.choice === s.seenEvents.length % 2) ?? find('event');
  if (s.battle) return fight(core, s, r, find);
  // 최종 전형(M5): 특별 제안은 루트가 바라는 것만 받고, 지원은 정한 곳에 한다
  if (s.phase === 'finalBoss') {
    const step = s.finalRun.step;
    if (step === 'hired') return (r.early !== 'decline' && find('acceptHire')) || find('skipRecruit');
    if (s.finalRun.spring && step === 'apply' && !r.early) return find('skipRecruit');
    return find('acceptSpecial', (a) => a.ending === r.special) ?? find('declineSpecial')
      ?? find('applyJob', (a) => a.job === r.job && a.size === (r.size ?? 'mid')) ?? find('applyGrad', (a) => a.lab === (r.lab ?? 'ai')) ?? find('next');
  }
  if (!s.phase.startsWith('turn')) return find('next');

  const low = s.courses.filter((p) => p.readiness !== null).sort((a, b) => a.readiness - b.readiness)[0]?.course;
  const job = (a) => a.job === r.job;
  const study = () => find('focusStudy', (a) => a.course === low && a.place === r.place);
  if (!s.assignmentDone && r.asg !== 'skip') {
    const assignment = find('assignment', (a) => a.mode === r.asg) ?? find('assignment', (a) => a.mode === 'delegate');
    if (assignment) return assignment;
  }
  if (s.offer) {
    const accept = s.offer === 'teamProject' ? find('acceptOffer', (a) => job(a) && Boolean(a.bold) === Boolean(r.bold)) : find('acceptOffer', (a) => a.course === low && Boolean(a.bold) === Boolean(r.bold));
    return (r.offer !== false && accept) || find('declineOffer');
  }
  if (r.caf && find('caffeine')) return find('caffeine');
  for (const item of r.buy ?? []) {
    const wanted = item === 'lecture' ? find('buy', (a) => a.item === item && job(a)) : find('buy', (a) => a.item === item);
    if (wanted && (item !== 'meal' || s.fatigue >= 20)) return wanted;
  }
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
    review: () => find('review', (a) => a.course === low),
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
