import {
  AP, ASSIGNMENT, BOND, BUDDY, EARLY_JOB, ELECTIVE_EASE, GEAR, OVERLOAD, STUDY_DISCOUNT, CAFFEINE, CAREER_POSTING, CHEATSHEET, CLUBS, CLUB_FATIGUE, COST, EFFECT, ELECTIVES, FATIGUE_STAGES,
  BATTLE, BOLD, READINESS, GROUP_STUDY, LEISURE_MONEY, MENHERA, PLACE, SHOP, START, TRAIT_BONUS, TURN,
  TUTOR_NEEDS, VACATION, ABILITY, BURNOUT, EVENT_REWARD, FREE_RIDER, METHOD_DRAW, POSTINGS, GRADUATION, GRADUATION_CREDITS, VACATION_DRAW, VACATION_PICKS, WINTER_BONUS, WORK, MOOD_STAGES, SPECIAL_CARDS,
} from '../data/balance';
import { ACTIVITIES } from '../data/activities';
import { COURSES, isMajor } from '../data/courses';
import { LABS, SIZES } from '../data/final';
import { METHODS } from '../data/methods';
import { TRAITS } from '../data/traits';
import { EVENT_CHANCE, EVENTS } from '../data/events';
import { battleActions, battleCommand, battleDodge, bossOf, createBattle, endPractice, eventReadiness, validDodge } from './battle';
import { earnedCredits, gpa, gradePoint } from './grade';
import { record } from './log';
import { failFinal, finishGame } from './ending';
import { gradDocument, jobDocument, specialOffers } from './final';
import { assignmentPenalty, crunch, familyBonus, familyCount } from './method';
import { next } from './rng';
import { changeFatigue, changeMental, gainExp, gainTag } from './stats';
import type {
  AbilityId, Action, AssignmentMode, ClubId, ClubSlot, CourseProgress, ExpId, GameEvent, GameState, ItemId, JobId, Phase,
  Place, ActivityId, EventEffect, EventOption, Season, TraitId, CompanySize, LabId, CreditPlan, EndingId, MethodId, ShopItemId, VacationBlock, VacationId, WorkId,
} from './types';

export const ABILITIES: AbilityId[] = ['ps', 'log', 'lrn', 'com', 'soc', 'cre', 'foc', 'sta'];
export const EXPS: ExpId[] = ['coding', 'project', 'teamwork', 'research', 'infra', 'network', 'ai'];
export const JOBS: JobId[] = ['fe', 'be', 'devops', 'sys', 'emb', 'ai', 'cloud'];
const CLUB_IDS = Object.keys(CLUBS) as ClubId[];
const SLOTS: ClubSlot[] = ['dept', 'central'];
const WORKS = Object.keys(WORK) as WorkId[];
export const VACATIONS = Object.keys(VACATION) as VacationId[];
/** 방학에 뽑히는 카드 */
const DRAWN = VACATIONS.filter((id) => !SPECIAL_CARDS.includes(id));
export const MODES: AssignmentMode[] = ['direct', 'assist', 'delegate'];
/** 1-1의 과제 대상: 턴1, 턴2 (D42) */
const FIRST_ASSIGNMENTS = ['basic_prog', 'discrete_math'];
/** 개발 공부로 인프라가 오르는 직군 */
const INFRA_JOBS: JobId[] = ['be', 'devops', 'sys', 'emb', 'cloud'];
export const ITEMS: ItemId[] = ['book', 'homelab', 'laptop', 'arduino'];

export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];
const METHOD_IDS = Object.keys(METHODS) as MethodId[];
const BUDDY_ACTIVITIES: ActivityId[] = ['hackathon', 'contest', 'externalProject'];
const ACTIVITY_IDS = Object.keys(ACTIVITIES) as ActivityId[];
const has = (s: GameState, id: MethodId) => s.methods.includes(id);
/** 고른 공부법이면 그 수치, 아니면 0 */
const boost = (s: GameState, id: MethodId) => (has(s, id) ? METHODS[id].value : 0);

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/** 0 이상 1 미만. state.rng를 소비한다. */
function random(s: GameState): number {
  const [value, rng] = next(s.rng);
  s.rng = rng;
  return value;
}

export function newGame(seed: number): GameState {
  const s: GameState = {
    seed: seed >>> 0,
    rng: seed >>> 0,
    semester: 0,
    phase: 'create',
    half: 1,
    abilities: { ps: 0, log: 0, lrn: 0, com: 0, soc: 0, cre: 0, foc: 0, sta: 0 },
    exp: { coding: 0, project: 0, teamwork: 0, research: 0, infra: 0, network: 0, ai: START.ai },
    jobTags: { fe: 0, be: 0, devops: 0, sys: 0, emb: 0, ai: 0, cloud: 0 },
    jobTrait: 'fe',
    gender: 'm',
    personality: 'extro',
    clubs: { dept: null, central: null },
    clubDone: { dept: false, central: false },
    clubActive: false,
    clubSemesters: 0,
    fatigue: 0,
    mental: START.mental,
    money: START.money,
    menhera: false,
    ap: 0,
    usedCaffeine: false,
    assignmentDone: null,
    offer: null,
    vacationCards: [],
    vacationPicked: [],
    log: [],
    cheatsheets: [],
    courses: [],
    items: [],
    bought: { meal: false, lecture: false, credit: false },
    battle: null,
    mockDone: false,
    track: null,
    career: null,
    seasonalCredits: 0,
    burnout: 0,
    methods: [],
    methodCards: [],
    postings: [],
    activities: [],
    failed: [],
    hackathonWon: false,
    jobPrep: false,
    finalRun: null,
    delegated: 0,
    labContact: false,
    ending: null,
    history: [],
    event: null,
    seenEvents: [],
    follow: [],
    trait: 'plain',
    thisTurn: '',
    lastTurn: '',
    done: [],
  };
  // 합은 고정하고 남는 점수를 상한에 닿지 않은 능력치에 하나씩 나눈다(D107)
  for (const id of ABILITIES) s.abilities[id] = START.abilityMin;
  for (let left = START.abilitySum - START.abilityMin * ABILITIES.length; left > 0; left--) {
    const open = ABILITIES.filter((id) => s.abilities[id] < START.abilityMax);
    s.abilities[open[Math.floor(random(s) * open.length)]] += 1;
  }
  s.jobTrait = JOBS[Math.floor(random(s) * JOBS.length)];
  for (const id of TRAIT_BONUS[s.jobTrait]) s.abilities[id] += 1;
  s.personality = random(s) < 0.5 ? 'extro' : 'intro';
  return s;
}

const isTurn = (phase: Phase) => phase === 'turn1' || phase === 'turn2';
const majorsOf = (s: GameState) => s.courses.filter((p) => p.readiness !== null);
const inClub = (s: GameState) => s.clubs.dept !== null || s.clubs.central !== null;

/** 인연 점수 0~100 (D59) */
export const bond = (s: GameState): number =>
  Math.min(100, s.exp.network * BOND.network + s.abilities.soc * BOND.soc);

/** 지금 팀 활동을 하면 좋은 동료를 만날 확률 0~1 (D59) */
export const buddyChance = (s: GameState): number => BOND.buddyBase + bond(s) * BOND.buddyPer;

/** 제안을 크게 벌였을 때의 성공 확률 0~1 (D159) */
export const boldChance = (s: GameState): number => Math.min(BOLD.max,
  BOLD.base + s.abilities.com * BOLD.com + s.exp.teamwork * BOLD.teamwork + familyBonus(s, 'bold'));

/** 팀 프로젝트와 동아리 활동의 AP. 사람 계열이 셋이면 준다 (D160) */
export const teamCost = (s: GameState, action: 'teamProject' | 'clubActivity' | 'offerTeam'): number =>
  COST[action] - familyBonus(s, 'teamAp');

/** 이번 턴 과제가 팀 과목인가. 팀 과목이면 좋은 동료가 적용된다. */
export function isTeamAssignment(s: GameState): boolean {
  const course = assignmentCourse(s);
  return course !== null && COURSES[course].team === true;
}

/** 이번 턴 과제가 붙는 과목의 COURSES index (D42, D60). 과제가 없으면 null. */
export function assignmentCourse(s: GameState): number | null {
  return isTurn(s.phase) ? assignedIn(s, s.phase) : null;
}

/** 그 턴의 과제 과목. 시험 단계에서도 직전 턴의 과목을 찾는 데 쓴다(D68). */
function assignedIn(s: GameState, turn: 'turn1' | 'turn2'): number | null {
  // 팀 과목 전선을 듣는 학기의 턴1 과제는 그 과목(여러 개면 앞의 것)에 붙는다(D60). courses는 index 순이다.
  if (turn === 'turn1') {
    const team = s.courses.find(({ course, retake }) => { // 자기 전공의 전필은 전선이 아니다
      const c = COURSES[course];
      return !retake && c.team && c.kind === 'elec' && !(s.track && c.reqFor === s.track);
    });
    if (team) return team.course;
  }
  const exam = turn === 'turn1' ? 'mid' : 'final';
  const found = s.courses.find(({ course, retake }) => {
    const c = COURSES[course];
    if (s.semester === 0) return c.id === FIRST_ASSIGNMENTS[turn === 'turn1' ? 0 : 1];
    // 타 전공의 전필을 전선으로 들으면 보스 과목이 아니다
    return !retake && (!c.reqFor || c.reqFor === s.track) && (c.boss === exam || c.boss === 'both');
  });
  return found?.course ?? null;
}

/** 직접 골라 넣은 전선. 재수강, 전공 필수, P/NP 세미나(D145)는 세지 않는다. */
const isPicked = (s: GameState, p: CourseProgress) =>
  !p.retake && !COURSES[p.course].pass && COURSES[p.course].kind === 'elec' && COURSES[p.course].reqFor !== (s.track ?? '');
const electivesTaken = (s: GameState) => s.courses.filter((p) => isPicked(s, p)).length;
/** 학점 상한에 드는 학점. P/NP 세미나는 넣지 않는다 */
const countedCredits = (courses: CourseProgress[]) =>
  courses.reduce((sum, p) => sum + (COURSES[p.course].pass ? 0 : COURSES[p.course].credits), 0);
export const creditsTaken = (s: GameState) => countedCredits(s.courses);

/** 그 학기의 학점 상한(D145). 직전 학기 평점이 높으면 더 듣는다 */
export function creditCap(s: GameState, semester = s.semester): number {
  const last = s.history.filter((h) => !h.retake && COURSES[h.course].semester === semester - 1);
  return gpa(last) >= OVERLOAD.gpa ? OVERLOAD.credits : ELECTIVES.maxCredits;
}

function electiveChoices(s: GameState): number[] {
  const credits = creditsTaken(s);
  const cap = creditCap(s);
  const full = s.semester <= 3 && electivesTaken(s) >= ELECTIVES.max + (cap > ELECTIVES.maxCredits ? OVERLOAD.extra : 0);
  return COURSES.flatMap((c, course) => {
    if (c.semester !== s.semester || c.kind !== 'elec' || (s.track && c.reqFor === s.track)) return [];
    const taken = s.courses.some((p) => p.course === course);
    return taken || c.pass || (!full && credits + c.credits <= cap) ? [course] : [];
  });
}

/**
 * 1-2는 0~1개, 2-1부터 2개 이상. 재수강이 칸을 차지해 2개를 넣을 수 없으면 넣을 수 있는 만큼이다(D41).
 */
function minElectives(s: GameState): number {
  if (s.semester < 2) return 0;
  const open = electiveChoices(s).some((course) => !COURSES[course].pass && !s.courses.some((p) => p.course === course));
  return open ? ELECTIVES.min : Math.min(ELECTIVES.min, electivesTaken(s));
}

/** 공부에 드는 AP(D143). course가 없으면 전 과목 공부다. 능력치가 높으면 준다 */
export function studyCost(s: GameState, course: number | null): number {
  const ability = course === null ? 'lrn' : COURSES[course].ability;
  return (course === null ? COST.studyAll : COST.focusStudy) - (s.abilities[ability] >= STUDY_DISCOUNT.at ? STUDY_DISCOUNT.off : 0);
}

const clubActions = (s: GameState): Action[] =>
  CLUB_IDS.filter((club) => s.clubs[CLUBS[club].slot] !== club)
    .map((club): Action => ({ type: 'joinClub', club }));

export function availableActions(s: GameState): Action[] {
  if (s.phase === 'ending') return [];
  if (s.battle) return battleActions(s);
  if (s.phase === 'create') {
    const genders = (['m', 'f'] as const).map((gender): Action => ({ type: 'setGender', gender }));
    const traits = TRAIT_IDS.filter((trait) => trait !== s.trait).map((trait): Action => ({ type: 'setTrait', trait }));
    return [...genders, ...traits, { type: 'next' }];
  }
  if (s.phase === 'seasonal') return [{ type: 'next' }];
  if (s.phase === 'finalBoss') return finalActions(s);
  // 전공 없이 3학년이 된 옛 저장은 여기서 먼저 고른다
  if (s.phase === 'semesterStart' && s.semester > 3 && !s.track) {
    return (['ai', 'sw'] as const).map((track): Action => ({ type: 'chooseTrack', track }));
  }
  if (s.phase === 'vacation') {
    const cards = pickable(s).map((card): Action => ({ type: 'vacation', card }));
    return cards.length ? cards : [{ type: 'next' }]; // 고를 것이 없어도 막히지 않게
  }
  if (s.phase === 'clubFair' || s.phase === 'semesterStart') {
    const leave = SLOTS.filter((slot) => s.clubs[slot]).map((slot): Action => ({ type: 'leaveClub', slot }));
    const start = s.phase === 'semesterStart';
    // 공부법을 고르고, 4-1은 진로를 선언해야 넘어간다(D4, D111)
    const ready = !start || (!s.methodCards.length && (s.semester !== 6 || s.career !== null));
    const semester: Action[] = start ? [
      ...s.methodCards.map((method): Action => ({ type: 'pickMethod', method })),
      ...s.postings.filter((id) => activityBlock(s, id) === null)
        .map((activity): Action => ({ type: 'joinActivity', activity })),
      ...careerActions(s),
    ] : [];
    return [...clubActions(s), ...leave, ...semester, ...(ready ? [{ type: 'next' } as const] : [])];
  }
  if (s.phase === 'register') {
    const toggles = electiveChoices(s).map((course): Action => ({ type: 'toggleElective', course }));
    return electivesTaken(s) >= minElectives(s) ? [...toggles, { type: 'next' }] : toggles;
  }
  if (s.phase === 'grades' && s.semester === 3) { // 세부전공은 2-2 성적에서 고른다(D14)
    const tracks = (['ai', 'sw'] as const).map((track): Action => ({ type: 'chooseTrack', track }));
    return s.track ? [...tracks.filter((a) => a.type === 'chooseTrack' && a.track !== s.track), { type: 'next' }] : tracks;
  }
  if (!isTurn(s.phase)) return [{ type: 'next' }];
  if (s.event) return eventChoices(s);

  const actions: Action[] = [];
  const majors = majorsOf(s);
  const places: Place[] = inClub(s) ? ['library', 'clubRoom'] : ['library'];
  const can = (cost: number) => s.ap >= cost;

  for (const place of places) {
    for (const p of majors) if (can(studyCost(s, p.course))) actions.push({ type: 'focusStudy', course: p.course, place });
    if (can(studyCost(s, null)) && majors.length) actions.push({ type: 'studyAll', place });
  }
  if (can(COST.review)) for (const p of majors) actions.push({ type: 'review', course: p.course });
  for (const job of JOBS) {
    if (can(COST.devStudy)) actions.push({ type: 'devStudy', job });
    if (can(COST.project)) actions.push({ type: 'project', job });
    if (can(teamCost(s, 'teamProject'))) actions.push({ type: 'teamProject', job });
  }
  for (const slot of SLOTS) {
    if (s.clubs[slot] && !s.clubDone[slot] && can(teamCost(s, 'clubActivity'))) actions.push({ type: 'clubActivity', slot });
  }
  if (can(COST.exercise)) actions.push({ type: 'exercise' });
  if (can(COST.work)) {
    const tutor = s.abilities.lrn >= TUTOR_NEEDS.lrn || gpa(s.history) >= TUTOR_NEEDS.gpa;
    for (const work of WORKS) if (work !== 'tutor' || tutor) actions.push({ type: 'work', work });
  }
  if (can(COST.leisure) && s.money >= LEISURE_MONEY) actions.push({ type: 'leisure' });
  if (can(COST.rest)) actions.push({ type: 'rest' });
  if (!s.usedCaffeine && s.money >= CAFFEINE.money) actions.push({ type: 'caffeine' });
  if (s.offer) {
    if (s.offer === 'teamProject' && can(teamCost(s, 'offerTeam'))) {
      for (const job of JOBS) actions.push({ type: 'acceptOffer', job }, { type: 'acceptOffer', job, bold: true });
    }
    if (s.offer === 'groupStudy' && can(COST.offerStudy)) {
      for (const p of majors) actions.push({ type: 'acceptOffer', course: p.course }, { type: 'acceptOffer', course: p.course, bold: true });
    }
    actions.push({ type: 'declineOffer' });
  }

  actions.push(...shopActions(s));
  if (s.phase === 'turn1') actions.push(...careerActions(s));
  if (assignmentCourse(s) !== null && !s.assignmentDone) {
    for (const mode of MODES) if (can(ASSIGNMENT[mode].ap)) actions.push({ type: 'assignment', mode });
  }
  actions.push({ type: 'next' }); // 과제를 안 내고 끝내면 0점(D80)
  return actions;
}

/** 지금 뜬 카드의 두 선택지. 카드가 없으면 빈 배열. 어느 상태에서도 하나는 막히지 않는다 */
export function eventOptions(s: GameState): EventOption[] {
  const card = EVENTS.find((e) => e.id === s.event);
  return (card?.choices ?? []).map((c): EventOption => {
    const lacksAp = s.ap + (c.effect.ap ?? 0) < 0;
    const short = lacksAp && !!c.short;
    const effect = short ? c.short! : c.effect;
    const chance = c.gamble ? Math.min(BOLD.max, c.gamble.base + s.abilities[c.gamble.ability] * c.gamble.per) : null;
    return { effect, short, chance, blocked: s.money + (effect.money ?? 0) < 0 ? 'money' : lacksAp && !short ? 'ap' : null };
  });
}

function eventChoices(s: GameState): Action[] {
  const options = eventOptions(s);
  return ([0, 1] as const).filter((i) => !options[i].blocked).map((choice): Action => ({ type: 'event', choice }));
}

/** 공고에 지금 참여할 수 없는 이유. 참여할 수 있으면 null */
export function activityBlock(s: GameState, id: ActivityId): 'joined' | 'club' | 'exp' | 'gpa' | null {
  const def = ACTIVITIES[id];
  if (s.activities.some((a) => a.id === id)) return 'joined';
  if (def.club && !inClub(s)) return 'club';
  if (Object.entries(def.needs?.exp ?? {}).some(([exp, min]) => s.exp[exp as ExpId] < min)) return 'exp';
  if (def.needs?.gpa !== undefined && gpa(s.history) < def.needs.gpa) return 'gpa';
  return null;
}

/** 공고의 조건과 지금 값(D126). 잠긴 카드를 설명할 때 쓴다 */
export function activityNeeds(s: GameState, id: ActivityId): { id: ExpId | 'gpa'; need: number; now: number }[] {
  const { needs } = ACTIVITIES[id];
  return [
    ...Object.entries(needs?.exp ?? {}).map(([exp, need]) => ({ id: exp as ExpId, need, now: s.exp[exp as ExpId] })),
    ...(needs?.gpa !== undefined ? [{ id: 'gpa' as const, need: needs.gpa, now: gpa(s.history) }] : []),
  ];
}

/** 선택 보스 공고의 합격선과 지금 도전하면 받을 준비도(D126). 선택 보스가 아니면 null */
export const bossOutlook = (s: GameState, id: ActivityId): { pass: number; readiness: number } | null =>
  (ACTIVITIES[id].boss ? { pass: EVENT_REWARD.pass, readiness: eventReadiness(s) } : null);

/** 참여 중인 활동이 이번 턴에 선점하는 AP (D25) */
export const reservedAp = (s: GameState): number =>
  s.activities.reduce((sum, a) => sum + (a.turns > 0 ? ACTIVITIES[a.id].ap : 0), 0);

function drawFrom<T>(s: GameState, pool: T[], count: number): T[] {
  return Array.from({ length: Math.min(count, pool.length) }, () => pool.splice(Math.floor(random(s) * pool.length), 1)[0]);
}

/** 학기 시작: 공부법 후보와 대외활동 공고 (D25, D111). */
/** 반드시 뜨는 진로 공고(D126). 진로를 정했으면 그쪽, 아니면 학기마다 번갈아. 지난번에 실패했으면 다른 쪽 */
function careerPosting(s: GameState): ActivityId | null {
  if (s.semester < CAREER_POSTING.from) return null;
  const side = s.career ?? (s.semester % 2 === 0 ? 'job' : 'grad');
  const first = CAREER_POSTING[side];
  const other = CAREER_POSTING[side === 'job' ? 'grad' : 'job'];
  return s.failed.includes(first) && !s.failed.includes(other) ? other : first;
}

function drawSemester(s: GameState) {
  // 첫 장은 이미 가진 계열에서, 많이 모은 계열부터 (D160)
  const open = METHOD_IDS.filter((id) => !has(s, id));
  const most = Math.max(0, ...open.map((id) => familyCount(s, METHODS[id].family)));
  const kin = most ? drawFrom(s, open.filter((id) => familyCount(s, METHODS[id].family) === most), 1) : [];
  s.methodCards = [...kin, ...drawFrom(s, open.filter((id) => !kin.includes(id)), METHOD_DRAW - kin.length)];
  const career = careerPosting(s);
  const count = career || inClub(s) || s.exp.network >= POSTINGS.network ? 2 : 1;
  const pool = ACTIVITY_IDS.filter((id) => {
    const def = ACTIVITIES[id];
    return (def.from ?? 1) <= s.semester && !s.failed.includes(id) && (!def.club || inClub(s));
  });
  s.postings = career
    ? [career, ...drawFrom(s, pool.filter((id) => id !== career), count - 1)]
    : drawFrom(s, pool, count);
}

/** 진로는 4-1 시작에 선언하고 4-2 첫 턴까지 바꾼다(D4). 3-2 시작에는 취업 준비만 먼저 시작할 수 있다(D152). */
function careerActions(s: GameState): Action[] {
  if (s.semester === EARLY_JOB.prep && s.phase === 'semesterStart' && !s.jobPrep) return [{ type: 'setCareer', career: 'job' }];
  if (s.semester !== 6 && s.semester !== 7) return [];
  if (s.phase !== 'semesterStart' && s.semester !== 7) return [];
  return (['job', 'grad'] as const).filter((career) => career !== s.career)
    .map((career): Action => ({ type: 'setCareer', career }));
}

/** 살 수 있는 것 (D84). 돈이 모자라거나 이미 가진·산 것은 빠진다. */
function shopActions(s: GameState): Action[] {
  const ids = Object.keys(SHOP) as ShopItemId[];
  return ids.flatMap((item): Action[] => {
    if (s.money < SHOP[item].price) return [];
    if (item === 'lecture') return s.bought.lecture ? [] : JOBS.map((job) => ({ type: 'buy', item, job }));
    if (item === 'meal' || item === 'credit' ? s.bought[item] : s.items.includes(item)) return [];
    return [{ type: 'buy', item }];
  });
}

const sameAction = (a: Action, b: Action) =>
  Object.entries(a).every(([key, value]) => (b as Record<string, unknown>)[key] === value);

/** 지금 할 수 없는 행동이면 상태를 그대로 돌려준다. */
export function reduce(state: GameState, action: Action): { state: GameState; events: GameEvent[] } {
  // dodge는 값이 여러 가지라 availableActions의 대표값 대신 범위를 본다
  const allowed = action.type === 'dodge'
    ? state.battle?.step === 'dodge' && validDodge(state, action.hits, action.shards)
    : availableActions(state).some((a) => sameAction(a, action));
  if (!allowed) return { state, events: [] };
  const s = structuredClone(state);
  const events: GameEvent[] = [];
  apply(s, action, events);
  record(state, s, action, events);
  tidy(s);
  if (s.menhera !== state.menhera) events.push({ type: 'menhera', on: s.menhera });
  if (s.phase !== state.phase) events.push({ type: 'phase', phase: s.phase });
  else if (s.half !== state.half) events.push({ type: 'turn' });
  return { state: s, events };
}

/** 소수 둘째 자리로 맞춘다. 저장이 작아지고 불러온 상태가 그대로 같다. */
function tidy(s: GameState) {
  const round = (x: number) => Math.round(x * 100) / 100;
  const maybe = (x: number | null) => (x === null ? null : round(x));
  for (const id of EXPS) s.exp[id] = round(s.exp[id]);
  for (const id of JOBS) s.jobTags[id] = round(s.jobTags[id]);
  s.fatigue = round(s.fatigue);
  s.mental = round(s.mental);
  for (const p of s.courses) {
    p.readiness = maybe(p.readiness);
    p.prep = round(p.prep);
    p.assignment = maybe(p.assignment);
    p.midterm = maybe(p.midterm);
    p.final = maybe(p.final);
  }
  for (const h of s.history) h.score = maybe(h.score);
}

const fatigueStage = (s: GameState) => FATIGUE_STAGES.filter((stage) => s.fatigue >= stage.at).at(-1);

/** 지금 멘탈의 보상 단계(D89). 75 미만이면 null. 효율은 지금 바로, AP는 턴이 시작할 때 적용된다. */
export const moodStage = (s: GameState) => MOOD_STAGES.filter((stage) => s.mental >= stage.at).at(-1) ?? null;

/** 성장 효율: 피로 × 멘헤라 × 컨디션 (D31, D89) */
export function efficiency(s: GameState): number {
  return (fatigueStage(s)?.efficiency ?? 1) * (s.menhera && !TRAITS[s.trait].steady ? MENHERA.efficiency : 1) * (moodStage(s)?.efficiency ?? 1);
}

const gainAbility = (s: GameState, id: AbilityId) => {
  s.abilities[id] = Math.min(ABILITY.max, s.abilities[id] + 1);
};
/** 학기별 문턱을 넘은 분량은 덜 오른다(D103). */
function gainReadiness(s: GameState, p: CourseProgress, base: number, place?: Place) {
  if (p.readiness === null) return;
  const amount = base * (TRAITS[s.trait].readiness ?? 1);
  const soft = READINESS.soft[s.semester];
  const free = soft ? clamp(soft.from - p.readiness, 0, amount) : amount;
  // 2-1부터는 도서관 공부가 문턱 위에서도 깎이지 않는다. 1학년 난이도(D103)는 장소와 상관없다
  const rate = soft && Math.max(soft.rate, place && s.semester >= 2 ? PLACE[place].softRate : 0);
  p.readiness = Math.min(100, p.readiness + free + (amount - free) * Math.min(1, (rate ?? 1) + familyBonus(s, 'soft')));
}

/** 태그가 맞는 과목(없으면 무작위) 준비도 +5 */
function gainRelated(s: GameState, job: JobId, amount: number) {
  const majors = majorsOf(s);
  if (!majors.length) return;
  const related = majors.find((p) => COURSES[p.course].tags.includes(job))
    ?? majors[Math.floor(random(s) * majors.length)];
  gainReadiness(s, related, amount);
}

/** 팀 활동에서 만나는 사람: 좋은 동료(D59), 무임승차(D113), 또는 보통 */
function meetBuddy(s: GameState, events: GameEvent[]): 'buddy' | 'rider' | null {
  if (random(s) < buddyChance(s)) {
    events.push({ type: 'buddy' });
    return 'buddy';
  }
  if (random(s) >= FREE_RIDER.base - bond(s) * FREE_RIDER.perBond) return null;
  events.push({ type: 'freeRider' });
  return 'rider';
}

/** 외향: 팀 프로젝트·동아리에서 피로 -3, 경험 지표 +10% (D35) */
const extroBonus = (s: GameState) =>
  s.personality === 'extro' ? { exp: 1.1, fatigue: 3 } : { exp: 1, fatigue: 0 };

function teamProject(s: GameState, job: JobId, eff: number, mate: ReturnType<typeof meetBuddy>) {
  const e = EFFECT.teamProject;
  const extro = extroBonus(s);
  const buddy = mate === 'buddy';
  const growth = eff * (buddy ? BUDDY.growthRate : mate === 'rider' ? FREE_RIDER.growth : 1);
  const cost = buddy ? BUDDY.costRate : 1;
  const exp = growth * extro.exp * (1 + boost(s, 'teamLeader'));
  gainExp(s, 'project', e.project * exp);
  gainExp(s, 'teamwork', e.teamwork * exp);
  gainExp(s, 'coding', e.coding * exp);
  gainExp(s, 'network', e.network * exp);
  gainTag(s, job, e.tag * growth);
  gainRelated(s, job, e.readiness * growth);
  if (random(s) < e.chance.com) gainAbility(s, 'com');
  changeFatigue(s, (e.fatigue - extro.fatigue) * cost + (mate === 'rider' ? FREE_RIDER.fatigue : 0));
  changeMental(s, e.mental * cost);
}

function study(
  s: GameState, place: Place, main: number | null, eff: number, soloExp: number, events: GameEvent[],
) {
  const spot = PLACE[place];
  let rate = 1;
  if (place === 'clubRoom') {
    const room = PLACE.clubRoom;
    rate = random(s) < room.slack ? room.slackRate : room.rate;
    gainExp(s, 'network', room.network * soloExp);
    findCheatsheet(s, events);
  }
  for (const p of s.courses) {
    const { main: focused, other } = EFFECT.focusStudy;
    const amount = main === null ? EFFECT.studyAll.readiness
      : p.course === main ? focused + boost(s, 'deepFocus') + familyBonus(s, 'focus') : other * (isPicked(s, p) ? ELECTIVE_EASE.other : 1);
    gainReadiness(s, p, amount * eff * rate, place);
  }
  changeMental(s, spot.mental);
}

function findCheatsheet(s: GameState, events: GameEvent[]) {
  const without = majorsOf(s).filter((p) => !s.cheatsheets.includes(p.course));
  const chance = (CHEATSHEET.base + s.exp.network * CHEATSHEET.perNetwork) * (s.clubs.dept ? 1 : 0.5);
  if (!without.length || random(s) >= chance) return;
  const { course } = without[Math.floor(random(s) * without.length)];
  s.cheatsheets.push(course);
  events.push({ type: 'cheatsheet', course });
}

function doClubActivity(s: GameState, slot: ClubSlot, eff: number) {
  const club = CLUBS[s.clubs[slot]!];
  const extro = extroBonus(s);
  const exp = eff * extro.exp * (1 + boost(s, 'teamLeader'));
  gainExp(s, 'network', club.network * exp);
  if (club.exp) gainExp(s, club.exp[0], club.exp[1] * exp);
  for (const [ability, chance] of club.ability) if (random(s) < chance) gainAbility(s, ability);
  s.clubDone[slot] = true;
  s.clubActive = true;
  changeFatigue(s, CLUB_FATIGUE - extro.fatigue);
  changeMental(s, club.mental ?? 0);
}

function apply(s: GameState, action: Action, events: GameEvent[]) {
  const eff = efficiency(s); // 이 행동의 피로를 더하기 전 값
  // 내향: 공부·개인 프로젝트에서 피로 -3, 경험 지표 +10% (D35, D55)
  const intro = s.personality === 'intro';
  const soloExp = eff * (intro ? 1.1 : 1);
  const soloFatigue = (base: number) => changeFatigue(s, base - (intro ? 3 : 0));

  switch (action.type) {
    case 'next':
      return advance(s, events);

    case 'joinClub': {
      const { slot } = CLUBS[action.club];
      s.clubs = { ...s.clubs, [slot]: action.club };
      return;
    }

    case 'leaveClub':
      s.clubs[action.slot] = null;
      return;

    case 'setTrait':
      s.trait = action.trait;
      return;

    case 'setGender':
      s.gender = action.gender;
      return;

    case 'vacation':
      return takeVacation(s, action.card, events);

    case 'toggleElective': {
      const rest = s.courses.filter((p) => p.course !== action.course);
      s.courses = rest.length < s.courses.length
        ? rest
        : [...rest, progress(s, action.course)].sort((a, b) => a.course - b.course);
      return;
    }

    case 'focusStudy': {
      const e = EFFECT.focusStudy;
      s.ap -= studyCost(s, action.course);
      study(s, action.place, action.course, eff, soloExp, events);
      if (random(s) < e.ability) gainAbility(s, COURSES[action.course].ability);
      gainExp(s, 'ai', e.ai * soloExp);
      return soloFatigue(e.fatigue);
    }

    case 'studyAll':
      s.ap -= studyCost(s, null);
      study(s, action.place, null, eff, soloExp, events);
      gainExp(s, 'ai', EFFECT.studyAll.ai * soloExp);
      return soloFatigue(EFFECT.studyAll.fatigue);

    case 'review': {
      const e = EFFECT.review;
      s.ap -= COST.review;
      const amount = e.readiness + boost(s, 'summarizer');
      for (const p of s.courses) if (p.course === action.course) gainReadiness(s, p, amount * eff);
      return soloFatigue(e.fatigue);
    }

    case 'devStudy': {
      const e = EFFECT.devStudy;
      // 개발 서적은 이번 개발 공부의 성장을 키우고 없어진다(D84)
      const growth = eff * boardRate(s, action.job) * (s.items.includes('book') ? 1 + SHOP.book.devBonus! : 1);
      s.items = s.items.filter((item) => item !== 'book');
      s.ap -= COST.devStudy;
      gainExp(s, 'coding', e.coding * growth);
      if (INFRA_JOBS.includes(action.job)) gainExp(s, 'infra', e.infra * growth);
      gainExp(s, 'ai', e.ai * growth);
      gainTag(s, action.job, e.tag * growth);
      gainRelated(s, action.job, e.readiness * growth);
      if (random(s) < e.chance.lrn) gainAbility(s, 'lrn');
      return changeFatigue(s, e.fatigue);
    }

    case 'project': {
      const e = EFFECT.project;
      s.ap -= COST.project;
      const board = boardRate(s, action.job);
      gainExp(s, 'project', e.project * soloExp * board);
      gainExp(s, 'coding', e.coding * soloExp * board);
      gainExp(s, 'infra', e.infra * soloExp * board);
      gainTag(s, action.job, e.tag * eff * board);
      gainRelated(s, action.job, e.readiness * eff);
      if (random(s) < e.chance.ps) gainAbility(s, 'ps');
      if (random(s) < e.chance.cre) gainAbility(s, 'cre');
      return soloFatigue(e.fatigue);
    }

    case 'teamProject':
      s.ap -= teamCost(s, 'teamProject');
      return teamProject(s, action.job, eff * boardRate(s, action.job), meetBuddy(s, events));

    case 'acceptOffer': {
      s.offer = null;
      const success = action.bold ? random(s) < boldChance(s) : null;
      const rate = success === null ? 1 : success ? BOLD.win : BOLD.lose; // 크게 벌이면 성장이 배가 되거나 거의 없다(D159)
      if (success !== null) {
        events.push({ type: 'bold', success });
        changeFatigue(s, success ? BOLD.winFatigue : BOLD.loseFatigue);
        if (!success) changeMental(s, BOLD.loseMental);
      }
      if ('job' in action) {
        if (success !== false) events.push({ type: 'buddy' });
        s.ap -= teamCost(s, 'offerTeam');
        return teamProject(s, action.job, eff * rate * boardRate(s, action.job), success === false ? null : 'buddy');
      }
      s.ap -= COST.offerStudy;
      for (const p of s.courses) {
        if (p.course === action.course) gainReadiness(s, p, GROUP_STUDY.readiness * eff * rate);
      }
      gainExp(s, 'network', GROUP_STUDY.network * eff * rate);
      return changeMental(s, GROUP_STUDY.mental);
    }

    case 'declineOffer':
      s.offer = null;
      return;

    case 'event':
      return chooseEvent(s, action.choice, events);

    case 'clubActivity':
      s.ap -= teamCost(s, 'clubActivity');
      return doClubActivity(s, action.slot, eff);

    case 'exercise':
      s.ap -= COST.exercise;
      if (random(s) < EFFECT.exercise.sta) gainAbility(s, 'sta');
      changeFatigue(s, EFFECT.exercise.fatigue);
      return changeMental(s, EFFECT.exercise.mental + boost(s, 'walker'));

    case 'work':
      s.ap -= COST.work;
      s.money += WORK[action.work].money;
      return changeFatigue(s, WORK[action.work].fatigue);

    case 'leisure': {
      const e = EFFECT.leisure;
      const rate = s.menhera ? MENHERA.leisure : 1; // 멘헤라라면 회복 효과 절반(D31)
      s.ap -= COST.leisure;
      s.money -= LEISURE_MONEY;
      if (inClub(s)) gainExp(s, 'network', e.network * eff); // 동아리 친구와 함께
      changeFatigue(s, e.fatigue * rate);
      return changeMental(s, e.mental * rate * (TRAITS[s.trait].relax ?? 1));
    }

    case 'rest':
      s.ap -= COST.rest;
      changeFatigue(s, EFFECT.rest.fatigue);
      return changeMental(s, (EFFECT.rest.mental + boost(s, 'walker')) * (TRAITS[s.trait].relax ?? 1));

    case 'caffeine':
      s.money -= CAFFEINE.money;
      s.ap += CAFFEINE.ap;
      s.usedCaffeine = true;
      return changeFatigue(s, CAFFEINE.fatigue * (has(s, 'caffeineBody') ? METHODS.caffeineBody.value : 1));

    case 'assignment':
      return doAssignment(s, action.mode, eff, events);

    case 'buy':
      return buy(s, action, eff);

    case 'battle':
      return battleCommand(s, action.command, events);

    case 'dodge':
      return battleDodge(s, action.hits, action.shards, events);

    case 'skipPractice':
      return endPractice(s, true, events);

    case 'acceptSpecial':
      return finishGame(s, action.ending, events);

    case 'declineSpecial':
      s.finalRun!.step = 'apply';
      return;

    case 'skipRecruit':
      s.finalRun = null;
      s.phase = 'vacation';
      return drawVacation(s);

    case 'acceptHire':
      return joinCompany(s, events);

    case 'applyJob':
      Object.assign(s.finalRun!, { step: 'papers', job: action.job, size: action.size });
      return showDocument(s, events);

    case 'applyGrad': {
      Object.assign(s.finalRun!, { step: 'ready', lab: action.lab });
      const doc = gradDocument(s);
      events.push({ type: 'papers', score: doc.score, cut: null, pass: true });
      return;
    }

    case 'chooseTrack':
      s.track = action.track;
      return;

    case 'setCareer': {
      s.career = action.career;
      if (s.semester === EARLY_JOB.prep) s.jobPrep = true;
      // 학기 시작의 진로 공고는 고른 진로를 따라 바뀐다(D126)
      const wanted = s.phase === 'semesterStart' ? careerPosting(s) : null;
      if (wanted && !s.postings.includes(wanted) && !s.activities.some((a) => a.id === wanted)) {
        const slot = s.postings.findIndex((id) => id === CAREER_POSTING.job || id === CAREER_POSTING.grad);
        if (slot >= 0) s.postings[slot] = wanted;
      }
      return;
    }

    case 'pickMethod':
      s.methods.push(action.method);
      s.methodCards = [];
      return;

    case 'joinActivity': {
      const { activity } = action;
      // 공모전·해커톤·외부 프로젝트는 좋은 동료를 만날 수 있다(D59)
      const buddy = BUDDY_ACTIVITIES.includes(activity) && random(s) < buddyChance(s);
      if (buddy) events.push({ type: 'buddy' });
      s.activities.push({ id: activity, turns: ACTIVITIES[activity].turns, ...(buddy ? { buddy: true as const } : {}) });
      return;
    }
  }
}

function chooseEvent(s: GameState, choice: 0 | 1, events: GameEvent[]) {
  const id = s.event!;
  const { check, gamble, then } = EVENTS.find((e) => e.id === id)!.choices[choice];
  const { effect, short, chance } = eventOptions(s)[choice];
  const success = chance !== null ? random(s) < chance : !check || s.abilities[check.ability] >= check.min;
  applyEffect(s, success ? effect : (gamble ?? check)!.fail);
  if (then && success) s.follow.push({ event: then, semester: s.semester + 1 });
  s.event = null;
  events.push({ type: 'eventResult', event: id, choice, success, short });
}

function applyEffect(s: GameState, e: EventEffect) {
  s.ap = Math.max(0, s.ap + (e.ap ?? 0));
  s.money = Math.max(0, s.money + (e.money ?? 0));
  changeFatigue(s, e.fatigue ?? 0);
  if (e.mental) changeMental(s, e.mental);
  for (const id of EXPS) gainExp(s, id, e[id] ?? 0);
  for (const id of ABILITIES) for (let i = 0; i < (e[id] ?? 0); i++) gainAbility(s, id);
  if (e.readiness) for (const p of s.courses) gainReadiness(s, p, e.readiness);
}

/** 지금 턴의 계절 (D95) */
const seasonOf = (s: GameState): Season => (s.semester % 2 === 0
  ? (s.phase === 'turn1' ? 'spring' : 'summer') : (s.phase === 'turn1' ? 'fall' : 'winter'));

/** 조건이 맞고 이번 판에 안 나온 카드 가운데 하나 */
function drawEvent(s: GameState, offerChance: number) {
  const due = s.follow.find((f) => f.semester <= s.semester); // 앞의 선택이 돌아온다(D159)
  if (due) {
    s.follow = s.follow.filter((f) => f !== due);
    s.event = due.event;
    s.seenEvents.push(due.event);
    return;
  }
  // 제안이 없는 턴에서만 뽑으므로, 전체 턴의 EVENT_CHANCE가 되게 올려 잡는다
  if (s.semester === 0 || random(s) >= EVENT_CHANCE / (1 - offerChance)) return;
  const pool = EVENTS.filter((e) => !e.chain && !s.seenEvents.includes(e.id) && (e.from ?? 1) <= s.semester
    && (!e.season || e.season === seasonOf(s)) && (!e.club || inClub(s))
    && (e.gpa === undefined || gpa(s.history) >= e.gpa));
  if (!pool.length) return;
  s.event = pool[Math.floor(random(s) * pool.length)].id;
  s.seenEvents.push(s.event);
}

/** 아두이노가 있으면 임베디드 활동의 성장이 는다(D147) */
const boardRate = (s: GameState, job: JobId) => (job === GEAR.arduino.job && s.items.includes('arduino') ? GEAR.arduino.growth : 1);

function buy(s: GameState, action: Extract<Action, { type: 'buy' }>, eff: number) {
  const item = action.item as ShopItemId; // 없앤 소지품은 availableActions에 없다
  const def = SHOP[item];
  s.money -= def.price;
  if (action.item === 'meal') {
    s.bought.meal = true;
    changeFatigue(s, def.fatigue!);
  } else if (action.item === 'lecture') {
    s.bought.lecture = true;
    gainTag(s, action.job, def.tag! * eff);
    gainExp(s, 'coding', def.coding! * eff);
  } else if (action.item === 'credit') {
    s.bought.credit = true;
    gainTag(s, 'cloud', def.tag! * eff);
    gainExp(s, 'infra', def.infra! * eff);
  } else {
    if (item === 'laptop') gainExp(s, 'ai', GEAR.laptop.aiNow);
    if (item === 'arduino') gainTag(s, GEAR.arduino.job, GEAR.arduino.tagNow);
    s.items = ITEMS.filter((id) => id === item || s.items.includes(id));
  }
}

function doAssignment(s: GameState, mode: AssignmentMode, eff: number, events: GameEvent[]) {
  const course = assignmentCourse(s)!;
  const p = s.courses.find((x) => x.course === course)!;
  const readiness = p.readiness!;
  const ai = s.exp.ai; // 점수는 과제를 하기 직전 값
  const mate = COURSES[course].team === true ? meetBuddy(s, events) : null;
  const buddy = mate === 'buddy';
  const score = Math.min(100, {
    direct: 60 + readiness * 0.4,
    assist: 60 + readiness * 0.2 + ai * 0.2,
    delegate: 45 + readiness * 0.1 + ai * 0.2,
  }[mode] + (buddy ? BUDDY.assignmentBonus : 0) + (mode !== 'direct' && s.items.includes('laptop') ? GEAR.laptop.assignment : 0)
    + (TRAITS[s.trait].assignment ?? 0));
  // 직접 수행 대비 성장 비율. 전적 위임은 10~20% 무작위(D33)
  const e = EFFECT.assignment;
  const { min, max } = e.share.delegate;
  const share = mode === 'delegate' ? min + random(s) * (max - min) : e.share[mode];
  const growth = share * eff * (buddy ? BUDDY.growthRate : mate === 'rider' ? FREE_RIDER.growth : 1);

  p.assignment = p.assignment === null ? score : (p.assignment + score) / 2;
  gainReadiness(s, p, e.readiness * growth);
  gainExp(s, 'coding', e.coding * growth);
  if (random(s) < share) gainAbility(s, COURSES[course].ability);
  gainExp(s, 'ai', ASSIGNMENT[mode].ai * eff);
  s.ap -= ASSIGNMENT[mode].ap;
  s.assignmentDone = mode;
  if (mode === 'delegate') s.delegated += 1;
  changeFatigue(s, ASSIGNMENT[mode].fatigue * (buddy ? BUDDY.costRate : 1) + (mate === 'rider' ? FREE_RIDER.fatigue : 0));
}

/** 시험 전 마지막 턴을 끝낼 때 내지 않은 과제는 0점이다(D80, D140). phase를 바꾸기 전에 부른다. */
function missAssignment(s: GameState, events: GameEvent[]) {
  const course = assignmentCourse(s);
  if (course === null || s.assignmentDone) return;
  const p = s.courses.find((x) => x.course === course)!;
  p.assignment = p.assignment === null ? 0 : p.assignment / 2;
  events.push({ type: 'missedAssignment', course });
}

/** 방학 후보를 뽑는다(D90). 4-1 뒤에 캡스톤Ⅰ이 F면 보완 발표로 고정된다(D44). */
export function drawVacation(s: GameState) {
  s.vacationPicked = [];
  if (s.semester === 6 && s.history.some((h) => isCapstone1(h.course) && failedScore(h.score))) {
    s.vacationCards = ['capstoneFix'];
    return;
  }
  const pool = [...DRAWN];
  s.vacationCards = Array.from({ length: VACATION_DRAW }, () => pool.splice(Math.floor(random(s) * pool.length), 1)[0]);
}

const failedScore = (score: number | null): boolean => score !== null && gradePoint(score) === 0;
const isCapstone1 = (course: number) => COURSES[course].id === 'capstone_1';
const supplementing = (s: GameState) => s.vacationCards.includes('capstoneFix');

/** 겨울은 2학기 뒤의 방학이다. */
const isWinter = (s: GameState) => s.semester % 2 === 1;

/** 이번 방학에 더 고를 수 있는 장수. 방학이 아니면 0 */
export const vacationPicksLeft = (s: GameState): number => (s.phase === 'vacation'
  ? Math.max(0, (supplementing(s) ? 1 : VACATION_PICKS[isWinter(s) ? 'winter' : 'summer']) - s.vacationPicked.length)
  : 0);

/** 지금 그 카드를 고를 수 없는 이유. 고를 수 있으면 null */
export function vacationBlock(s: GameState, card: VacationId): VacationBlock | null {
  if (s.vacationPicked.includes(card)) return 'picked';
  if (s.money < VACATION[card].cost) return 'money';
  if (s.exp.coding < (VACATION[card].needsCoding ?? 0)) return 'coding';
  return null;
}

/** 지금 고를 수 있는 카드. 계절학기는 뽑은 카드와 별도다(D108). */
const pickable = (s: GameState): VacationId[] => {
  if (!vacationPicksLeft(s)) return [];
  const cards: VacationId[] = supplementing(s) ? s.vacationCards : [...s.vacationCards, 'seasonal'];
  return cards.filter((card) => vacationBlock(s, card) === null);
};

function takeVacation(s: GameState, card: VacationId, events: GameEvent[]) {
  const winter = isWinter(s);
  const effects = winter ? [VACATION[card].winter, WINTER_BONUS] : [VACATION[card].summer];
  s.money -= VACATION[card].cost;
  s.vacationPicked.push(card);
  // 멘탈·피로는 합산해서 한 번만 바꾼다. 중간값으로 멘헤라가 켜지거나 0~100에서 잘리면 안 된다.
  let fatigue = 0;
  let mental = 0;
  for (const e of effects) {
    for (const id of ['project', 'coding', 'infra', 'research', 'teamwork', 'network', 'ai'] as const) {
      gainExp(s, id, e[id] ?? 0);
    }
    for (const id of ['lrn', 'com', 'soc', 'cre', 'foc'] as const) if (e[id]) gainAbility(s, id);
    gainTag(s, s.jobTrait, e.tag ?? 0);
    s.money += e.money ?? 0;
    if (e.award && random(s) < e.award.chance) {
      s.money += e.award.money ?? 0;
      if (e.award.soc) gainAbility(s, 'soc');
      events.push({ type: 'award', card, money: e.award.money ?? 0, soc: e.award.soc ?? 0 });
    }
    fatigue += e.fatigue ?? 0;
    mental += e.mental ?? 0;
  }
  changeFatigue(s, fatigue);
  changeMental(s, mental);
  if (card === 'seasonal') seasonal(s, GRADUATION.seasonalCredits, events);
  if (card === 'capstoneFix') {
    for (const h of s.history) if (isCapstone1(h.course)) Object.assign(h, { score: GRADUATION.supplement, retake: true });
  }
  if (!pickable(s).length) leaveVacation(s, events);
}

function leaveVacation(s: GameState, events: GameEvent[]) {
  s.vacationCards = [];
  s.vacationPicked = [];
  enterSemester(s, s.semester + 1, events);
}

/** 이수 학점: F를 뺀 과목과 계절학기 교양(D98, D109) */
export const creditsOf = (s: GameState): number => earnedCredits(s.history) + s.seasonalCredits;

/** 졸업까지의 학점 안내(D108). */
export function creditPlan(s: GameState): CreditPlan {
  const earned = creditsOf(s);
  const remaining = Math.max(0, GRADUATION_CREDITS - earned);
  const graded = ['grades', 'vacation', 'seasonal', 'finalBoss', 'ending'].includes(s.phase);
  const semestersLeft = 8 - s.semester - (graded ? 1 : 0);
  const cap = creditCap(s, s.semester + (graded ? 1 : 0));
  const rest = Math.max(0, semestersLeft - 1) * ELECTIVES.maxCredits;
  return {
    earned,
    remaining,
    semestersLeft,
    perSemester: semestersLeft ? Math.ceil(Math.max(0, remaining - GRADUATION.lastSeasonal) / semestersLeft) : 0,
    cap,
    reachable: remaining <= (semestersLeft ? cap + rest : 0) + GRADUATION.lastSeasonal,
    bySeasonal: remaining <= GRADUATION.lastSeasonal,
  };
}

/** F 과목. 오래된 것부터 */
const failedRecords = (s: GameState) => s.history.filter((h) => failedScore(h.score));

/** 그 전공에서 반드시 통과해야 하는 과목 */
const isRequired = (s: GameState, course: number) =>
  COURSES[course].kind === 'req' || (s.track !== null && COURSES[course].reqFor === s.track);
/** 계절학기에서 재수강할 과목: 전필부터, 오래된 순서로 */
const seasonalTargets = (s: GameState) => failedRecords(s)
  .sort((a, b) => Number(isRequired(s, b.course)) - Number(isRequired(s, a.course)))
  .slice(0, GRADUATION.seasonalRetakes);

/** 계절학기: F가 있으면 재수강(시험 없이 판정, 최고 B+), 없으면 교양 학점(D108). */
function seasonal(s: GameState, credits: number, events: GameEvent[]) {
  const retaken = seasonalTargets(s);
  const { base, ability, spread, min } = GRADUATION.retake;
  for (const h of retaken) {
    const score = base + s.abilities[COURSES[h.course].ability] * ability + (random(s) * 2 - 1) * spread;
    Object.assign(h, { score: clamp(score, min, GRADUATION.retakeCap), retake: true });
  }
  const added = retaken.length ? 0 : credits;
  s.seasonalCredits += added;
  events.push({ type: 'seasonal', courses: retaken.map((h) => h.course), credits: added });
}

/** 졸업 판정을 지나면 최종 전형. 특별 제안이 있으면 먼저 묻는다 (D118) */
export function startFinal(s: GameState) {
  s.phase = 'finalBoss';
  s.finalRun = {
    step: specialOffers(s).length ? 'offer' : 'apply',
    job: null, size: null, lab: null, round: 0, scores: [], retried: false, spring: false,
  };
}

/** 상반기 공채(D152)를 볼 차례인가. 3-2에 준비를 시작했고 진로가 아직 취업이어야 한다 */
const springOpen = (s: GameState) => s.semester === EARLY_JOB.recruit && s.jobPrep && s.career === 'job';

/** 지금 조기 취업하면 졸업할 수 있는가. 4-2를 취업계로 인정받고 마지막 계절학기까지 쓴 것으로 본다(D152) */
export function canJoinEarly(s: GameState): boolean {
  const required = failedRecords(s).filter((h) => isRequired(s, h.course)).length;
  const recovered = seasonalTargets(s).reduce((sum, h) => sum + COURSES[h.course].credits, 0);
  return required <= GRADUATION.seasonalRetakes
    && creditsOf(s) + EARLY_JOB.credits + recovered + GRADUATION.lastSeasonal >= GRADUATION_CREDITS;
}

/** 합격을 받아들인다: 4-2는 취업계라 필수 과목을 P로, 나머지를 학점으로 인정하고 졸업 판정으로 간다 */
function joinCompany(s: GameState, events: GameEvent[]) {
  s.semester = 7;
  const courses = fixedCourses(s).map((p) => p.course);
  const credits = courses.reduce((sum, course) => sum + COURSES[course].credits, 0);
  for (const course of courses) s.history.push({ course, score: null, retake: false });
  s.seasonalCredits += Math.max(0, EARLY_JOB.credits - credits);
  graduate(s, events);
}


function finalActions(s: GameState): Action[] {
  const run = s.finalRun;
  if (!run) return [];
  if (run.step === 'offer') {
    return [...specialOffers(s).map((ending): Action => ({ type: 'acceptSpecial', ending })), { type: 'declineSpecial' }];
  }
  if (run.step === 'hired') return [...(canJoinEarly(s) ? [{ type: 'acceptHire' } as const] : []), { type: 'skipRecruit' }];
  if (run.step !== 'apply') return [{ type: 'next' }];
  if ((s.career ?? 'job') === 'grad') return (Object.keys(LABS) as LabId[]).map((lab): Action => ({ type: 'applyGrad', lab }));
  const jobs = JOBS.flatMap((job) => (Object.keys(SIZES) as CompanySize[])
    .map((size): Action => ({ type: 'applyJob', job, size })));
  return run.spring ? [...jobs, { type: 'skipRecruit' }] : jobs;
}

/** 서류 결과를 알리고, 통과하면 첫 전형 앞으로 (취업) */
function showDocument(s: GameState, events: GameEvent[]) {
  const run = s.finalRun!;
  const doc = jobDocument(s, run.job!, run.size!);
  events.push({ type: 'papers', score: doc.score, cut: doc.cut, pass: doc.score >= doc.cut! });
}

function advanceFinal(s: GameState, events: GameEvent[]) {
  const run = s.finalRun!;
  if (run.step === 'missed') {
    s.finalRun = null;
    s.phase = 'vacation';
    return drawVacation(s);
  }
  if (run.step === 'ready') {
    run.step = 'battle';
    s.battle = createBattle(s, null);
    return;
  }
  const doc = jobDocument(s, run.job!, run.size!);
  if (doc.score >= doc.cut!) {
    run.step = 'ready';
    return;
  }
  failFinal(s, events);
  if (s.phase === 'finalBoss' && run.step === 'papers') showDocument(s, events); // 낮춘 규모의 서류
}

/** 졸업했다. 상반기 공채에 붙어 있으면 바로 조기 취업, 아니면 최종 전형(D152) */
function afterGraduation(s: GameState, events: GameEvent[]) {
  if (s.finalRun?.step === 'hired') return finishGame(s, 'jobEarly', events);
  startFinal(s);
}

/** 4-2 성적 뒤: 마지막 계절학기로 F를 만회하고 모자란 학점을 채운다. 그래도 모자라면 졸업 유예(D108). */
function graduate(s: GameState, events: GameEvent[]) {
  const failed = seasonalTargets(s);
  // 마지막 계절학기로도 전필 F가 남으면 학점과 관계없이 유예(D108)
  if (failedRecords(s).filter((h) => isRequired(s, h.course)).length > failed.length) {
    return finishGame(s, 'deferred', events);
  }
  const recovered = failed.reduce((sum, h) => sum + COURSES[h.course].credits, 0);
  const missing = GRADUATION_CREDITS - creditsOf(s) - recovered;
  if (missing > GRADUATION.lastSeasonal) return finishGame(s, 'deferred', events);
  if (!failed.length && missing <= 0) return afterGraduation(s, events);
  if (failed.length) seasonal(s, 0, events);
  if (missing > 0) {
    s.seasonalCredits += missing;
    events.push({ type: 'seasonal', courses: [], credits: missing });
  }
  s.phase = 'seasonal';
}

function advance(s: GameState, events: GameEvent[]) {
  switch (s.phase) {
    case 'create':
      s.money += TRAITS[s.trait].money ?? 0;
      s.mental = Math.max(0, s.mental + (TRAITS[s.trait].mental ?? 0));
      return enterSemester(s, 0, events);
    case 'semesterStart':
      s.failed = []; // 실패한 활동은 이번 공고(진로를 바꿔 다시 뽑는 것까지)에서만 빠진다
      return enterRegister(s);
    case 'register':
      return startTurn(s, 'turn1', events);
    case 'turn1':
      if (!finishTurn(s, events)) return;
      judgeExam(s, 'midterm');
      s.phase = 'midterm';
      startBattle(s);
      return;
    case 'clubFair':
      return startTurn(s, 'turn2', events);
    case 'midterm':
      if (s.semester === 0) { // 1-1은 결과를 보고 동아리 박람회로 간다(D100)
        s.phase = 'clubFair';
        return;
      }
      return startTurn(s, 'turn2', events);
    case 'turn2':
      if (!finishTurn(s, events)) return;
      for (const p of s.courses) p.prep = p.readiness ?? 0;
      judgeExam(s, 'final');
      s.phase = 'final';
      startBattle(s);
      return;
    case 'final':
      return enterGrades(s);
    case 'grades':
      s.courses = []; // 준비도와 족보는 학기 종료 시 소멸(D18)
      s.cheatsheets = [];
      if (s.burnout >= BURNOUT.semesters) return finishGame(s, 'burnout', events);
      if (s.semester === 7) return graduate(s, events);
      if (springOpen(s)) {
        startFinal(s);
        s.finalRun = { ...s.finalRun!, step: 'apply', spring: true };
        return;
      }
      s.phase = 'vacation';
      return drawVacation(s);
    case 'seasonal':
      return afterGraduation(s, events);
    case 'finalBoss':
      return advanceFinal(s, events);
    case 'vacation':
      return leaveVacation(s, events);
  }
}

/** 그 과목의 학기 시작 준비도 (D47, D78, D103) */
const startReadiness = (s: GameState, course: number) =>
  Math.min(100, 20 + 2 * s.abilities[COURSES[course].ability] + (READINESS.start[s.semester] ?? 0)
    + (TRAITS[s.trait].start ?? 0)
    + (COURSES[course].kind === 'elec' && !isRequired(s, course) ? ELECTIVE_EASE.start : 0));

const progress = (s: GameState, course: number, retake = false): CourseProgress => ({
  course,
  readiness: isMajor(COURSES[course])
    ? Math.min(100, startReadiness(s, course) + (retake ? TRAITS[s.trait].retake ?? 0 : 0)) : null,
  prep: 0,
  assignment: null,
  midterm: null,
  final: null,
  blank: false,
  retake,
});

/** 전필(전공 필수 포함)과 교양 */
const fixedCourses = (s: GameState) => COURSES.flatMap((c, course) =>
  (c.semester === s.semester && (c.kind !== 'elec' || (s.track && c.reqFor === s.track)) ? [progress(s, course)] : []));

/**
 * 자동으로 신청되는 재수강(D20, D41): 1·2학년 과목의 F를 다음 해 같은 학기에 다시 듣는다.
 * 학점 상한을 넘으면 다음 해로 밀린다. 3·4학년의 F는 계절학기에서 만회한다.
 */
function withRetakes(s: GameState, courses: CourseProgress[]): CourseProgress[] {
  let credits = countedCredits(courses);
  const cap = creditCap(s);
  const retakes = failedRecords(s).flatMap(({ course }) => {
    const c = COURSES[course];
    const gap = s.semester - c.semester;
    if (c.semester > 3 || gap <= 0 || gap % 2 || credits + c.credits > cap) return [];
    credits += c.credits;
    return [progress(s, course, true)];
  });
  return [...courses, ...retakes].sort((a, b) => a.course - b.course);
}

/** 1-1은 고정 시간표라 바로 턴1로 간다(D26). */
function enterSemester(s: GameState, semester: number, events: GameEvent[]) {
  s.semester = semester;
  if (semester > 0) {
    s.phase = 'semesterStart';
    drawSemester(s);
    return;
  }
  s.courses = fixedCourses(s);
  startTurn(s, 'turn1', events);
}

function enterRegister(s: GameState) {
  s.postings = [];
  s.courses = withRetakes(s, fixedCourses(s));
  s.phase = 'register';
}

function startTurn(s: GameState, phase: 'turn1' | 'turn2', events: GameEvent[], half: 1 | 2 = 1) {
  const penalty = fatigueStage(s)?.ap ?? 0;
  const base = clamp(AP.base + Math.floor(s.abilities.sta / AP.staPer), AP.base, AP.max);
  s.ap = Math.max(AP.floor, base - penalty) + (moodStage(s)?.ap ?? 0) + (has(s, 'nightOwl') ? 1 : 0) // D88, D89
    + familyBonus(s, 'nightAp') + (half === 2 ? TRAITS[s.trait].lateAp ?? 0 : 0);
  s.ap = Math.max(0, s.ap - reservedAp(s)); // 대외활동이 먼저 가져간다(D25)
  for (const a of s.activities) changeFatigue(s, ACTIVITIES[a.id].fatigue * (a.buddy ? BUDDY.costRate : 1));
  s.usedCaffeine = false;
  if (half === 1) s.assignmentDone = null; // 과제는 시험 구간마다 하나다(D140)
  s.bought = { meal: false, lecture: false, credit: false };
  s.clubDone = { dept: false, central: false };
  s.phase = phase;
  s.half = half;
  const offerChance = BOND.offerBase + bond(s) * BOND.offerPer + (TRAITS[s.trait].offer ?? 0);
  if (random(s) < offerChance) {
    s.offer = majorsOf(s).length && random(s) < 0.5 ? 'groupStudy' : 'teamProject';
    events.push({ type: 'offer', offer: s.offer });
  }
  if (!s.offer) drawEvent(s, offerChance); // 친구의 제안과 겹치지 않는다(D131)
  if (s.event) events.push({ type: 'randomEvent', event: s.event });
}

/**
 * 행동 턴을 끝낸다. 시험 전에는 턴이 두 번이라(D140) 첫 번째면 둘째 턴을 시작하고 false를 돌려준다.
 * 선택 보스가 열릴 때도 턴에 머물러 false다. 과제 마감은 둘째 턴의 끝이다.
 */
function finishTurn(s: GameState, events: GameEvent[]): boolean {
  if (startEvent(s)) return false;
  if (s.half === 2) missAssignment(s, events);
  progressActivities(s, events);
  endTurn(s);
  if (s.half === 2) return true;
  startTurn(s, s.phase as 'turn1' | 'turn2', events, 2);
  return false;
}

function endTurn(s: GameState) {
  // 생활비를 먼저 내고 용돈을 받는다(D56)
  if (s.money < TURN.living) changeFatigue(s, TURN.unpaidFatigue);
  s.money = Math.max(0, s.money - TURN.living) + TURN.allowance + boost(s, 'frugal') + (TRAITS[s.trait].allowance ?? 0);
  changeFatigue(s, -TURN.fatigueRecovery - boost(s, 'earlyBird') - (TRAITS[s.trait].recovery ?? 0));
  changeMental(s, TURN.mentalRecovery);
  if (has(s, 'nightOwl')) changeMental(s, -METHODS.nightOwl.value);
  s.ap = 0;
  s.offer = null;
  if (s.thisTurn) s.lastTurn = s.thisTurn;
  s.thisTurn = '';
}

/** 턴이 끝나면 활동이 한 턴 줄고, 다 한 활동은 판정한다(03 §5). */
function progressActivities(s: GameState, events: GameEvent[]) {
  s.activities = s.activities.filter((a) => {
    a.turns -= 1;
    if (a.turns > 0) return true;
    const def = ACTIVITIES[a.id];
    const { exp, ability, pass } = def.judge!;
    const score = Math.round((s.exp[exp] * 0.6 + s.abilities[ability] * 2 + random(s) * 20 - 10) * 100) / 100;
    const success = score >= pass;
    const growth = a.buddy ? BUDDY.growthRate : 1;
    const gained = growth * extroBonus(s).exp; // 대외활동의 경험에도 외향 보너스(D133)
    if (success) {
      for (const [id, amount] of Object.entries(def.reward?.exp ?? {})) gainExp(s, id as ExpId, amount * gained);
      gainTag(s, s.jobTrait, (def.reward?.tag ?? 0) * growth);
      s.money += def.reward?.money ?? 0;
      if (a.id === 'researcher' && s.semester === 6) s.labContact = true;
    } else {
      gainExp(s, def.fail, EVENT_REWARD.failExp * gained);
      s.failed.push(a.id);
    }
    s.done.push({ semester: s.semester, activity: a.id, success });
    s.seasonalCredits += def.credits ?? 0;
    events.push({ type: 'activityEnd', activity: a.id, success, score });
    return false;
  });
}

/** 마지막 턴인 선택 보스 활동이 있으면 보스전을 열고 턴에 머문다(D25). */
function startEvent(s: GameState): boolean {
  const due = s.activities.find((a) => a.turns === 1 && ACTIVITIES[a.id].boss);
  if (!due) return false;
  due.turns = 0;
  s.battle = createBattle(s, null);
  return true;
}

/**
 * 준비도 ±5 자동 판정(D28). 족보가 있으면 그 시험만 +15 하고 버린다(D27).
 * AI에 맡긴 과제의 과목은 벌점을 뺀다(D68). 과제 과목을 알아야 하므로 phase를 바꾸기 전에 부른다.
 */
function judgeExam(s: GameState, exam: 'midterm' | 'final') {
  const assigned = assignmentCourse(s);
  const penalty = assignmentPenalty(s);
  for (const p of s.courses) {
    if (p.readiness === null || bossOf(s, p, exam) >= 0) continue; // 보스 과목은 보스전에서 정한다
    const sheet = s.cheatsheets.includes(p.course) ? CHEATSHEET.bonus : 0;
    const lost = p.course === assigned ? penalty : 0;
    p[exam] = clamp(p.readiness + sheet + crunch(s) - lost + random(s) * 10 - 5, 0, 100);
    if (sheet) s.cheatsheets = s.cheatsheets.filter((c) => c !== p.course);
  }
}

/** 시험 단계의 보스전을 만든다. 저장을 불러올 때도 쓴다. */
export function startBattle(s: GameState) {
  s.battle = createBattle(s, assignedIn(s, s.phase === 'midterm' ? 'turn1' : 'turn2'));
}

/** 과제를 안 낸 과목은 낸 과목의 평균 (D42) */
function assignmentAverage(s: GameState): number | null {
  const scores = s.courses.flatMap((p) => (p.assignment === null ? [] : [p.assignment]));
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
}
const courseTotal = (prep: number, assignment: number, midterm: number, final: number) =>
  0.3 * prep + 0.2 * assignment + 0.25 * midterm + 0.25 * final; // D19, D42

/**
 * 이대로면 F가 될 수강 과목의 COURSES index (D138). 중간 점수가 나온 뒤의 행동 턴부터 답한다.
 * 기말과 평소 점수는 지금 준비도로 어림한다. 이번 턴의 과제를 아직 안 냈으면 이대로 턴을 마친 것으로 치고(D80),
 * 그래도 낸 과제가 하나도 없는 과목은 준비도로 어림한다.
 */
export function atRisk(s: GameState): number[] {
  if (s.phase !== 'turn2') return [];
  const after = { ...s, courses: s.courses.map((p) => ({ ...p })) };
  missAssignment(after, []);
  const average = assignmentAverage(after);
  return after.courses.filter((p) => {
    if (p.readiness === null || p.midterm === null) return false;
    const total = courseTotal(p.readiness, p.assignment ?? average ?? p.readiness, p.midterm, p.readiness);
    return gradePoint(p.blank ? Math.min(total, BATTLE.blankCap) : total) === 0;
  }).map((p) => p.course);
}

function enterGrades(s: GameState) {
  const average = assignmentAverage(s) ?? 0;
  for (const p of s.courses) {
    const total = p.readiness === null
      ? null
      : courseTotal(p.prep, p.assignment ?? average, p.midterm!, p.final!);
    let score = total !== null && p.blank ? Math.min(total, BATTLE.blankCap) : total;
    if (p.retake) {
      // 재수강은 옛 줄을 바꾼다(D109). 최고 B+
      score = Math.min(score!, GRADUATION.retakeCap);
      Object.assign(s.history.find((h) => h.course === p.course)!, { score, retake: true });
    } else s.history.push({ course: p.course, score, retake: false });
    const course = COURSES[p.course];
    if (course.kind === 'elec' && score !== null) {
      for (const tag of course.tags) gainTag(s, tag, (4 * gradePoint(score)) / 4.5);
    }
  }
  if (s.courses.some((p) => !p.retake && COURSES[p.course].kind === 'gen')) {
    gainAbility(s, 'com');
    gainAbility(s, 'soc');
  }
  if (s.clubActive) s.clubSemesters += 1;
  s.clubActive = false;
  s.burnout = s.menhera && s.fatigue >= BURNOUT.fatigue ? s.burnout + 1 : 0;
  s.phase = 'grades';
}
