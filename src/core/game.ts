import {
  ASSIGNMENT, BOND, BUDDY, CAFFEINE, CHEATSHEET, CLUBS, CLUB_FATIGUE, COST, ELECTIVES, GROUP_STUDY, LEISURE_MONEY,
  PLACE, START, TEAM_MENTAL, TRAIT_BONUS, TURN, TUTOR_NEEDS, WORK,
} from '../data/balance';
import { COURSES, isMajor } from '../data/courses';
import { gpa, gradePoint } from './grade';
import { next } from './rng';
import type {
  AbilityId, Action, AssignmentMode, ClubId, ClubSlot, CourseProgress, ExpId, GameEvent, GameState, JobId, Phase,
  Place, WorkId,
} from './types';

export const ABILITIES: AbilityId[] = ['ps', 'log', 'lrn', 'com', 'soc', 'cre', 'foc', 'sta'];
export const EXPS: ExpId[] = ['coding', 'project', 'teamwork', 'research', 'infra', 'network', 'ai'];
export const JOBS: JobId[] = ['fe', 'be', 'devops', 'sys', 'emb', 'ai'];
const CLUB_IDS = Object.keys(CLUBS) as ClubId[];
const SLOTS: ClubSlot[] = ['dept', 'central'];
const WORKS = Object.keys(WORK) as WorkId[];
export const MODES: AssignmentMode[] = ['direct', 'assist', 'delegate'];
/** 1-1의 과제 대상: 턴1, 턴2 (D42) */
const FIRST_ASSIGNMENTS = ['basic_prog', 'discrete_math'];
/** 개발 공부로 인프라가 오르는 직군 */
const INFRA_JOBS: JobId[] = ['be', 'devops', 'sys', 'emb'];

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
    abilities: { ps: 0, log: 0, lrn: 0, com: 0, soc: 0, cre: 0, foc: 0, sta: 0 },
    exp: { coding: 0, project: 0, teamwork: 0, research: 0, infra: 0, network: 0, ai: START.ai },
    jobTags: { fe: 0, be: 0, devops: 0, sys: 0, emb: 0, ai: 0 },
    jobTrait: 'fe',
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
    cheatsheets: [],
    courses: [],
    history: [],
  };
  const span = START.abilityMax - START.abilityMin + 1;
  for (const id of ABILITIES) s.abilities[id] = START.abilityMin + Math.floor(random(s) * span);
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

/** 이번 턴 과제가 팀 과목인가. 팀 과목이면 좋은 동료가 적용된다. */
export function isTeamAssignment(s: GameState): boolean {
  const course = assignmentCourse(s);
  return course !== null && COURSES[course].team === true;
}

/** 이번 턴 과제가 붙는 과목의 COURSES index (D42, D60). 과제가 없으면 null. */
export function assignmentCourse(s: GameState): number | null {
  if (!isTurn(s.phase)) return null;
  // 팀 과목 전선을 듣는 학기의 턴1 과제는 그 과목(여러 개면 앞의 것)에 붙는다(D60). courses는 index 순이다.
  if (s.phase === 'turn1') {
    const team = s.courses.find(({ course }) => COURSES[course].team && COURSES[course].kind === 'elec');
    if (team) return team.course;
  }
  const exam = s.phase === 'turn1' ? 'mid' : 'final';
  const found = s.courses.find(({ course }) => {
    const c = COURSES[course];
    if (s.semester === 0) return c.id === FIRST_ASSIGNMENTS[s.phase === 'turn1' ? 0 : 1];
    return c.boss === exam || c.boss === 'both';
  });
  return found?.course ?? null;
}

const electivesTaken = (s: GameState) => s.courses.filter((p) => COURSES[p.course].kind === 'elec').length;

/** 1-2는 0~1개, 2-1·2-2는 2~4개. 3학년 이후 수강신청은 M4. */
const minElectives = (semester: number) => (semester === 2 || semester === 3 ? ELECTIVES.min : 0);

function electiveChoices(s: GameState): number[] {
  if (s.semester > 3) return [];
  const credits = s.courses.reduce((sum, p) => sum + COURSES[p.course].credits, 0);
  const full = electivesTaken(s) >= ELECTIVES.max;
  return COURSES.flatMap((c, course) => {
    if (c.semester !== s.semester || c.kind !== 'elec') return [];
    const taken = s.courses.some((p) => p.course === course);
    return taken || (!full && credits + c.credits <= ELECTIVES.maxCredits) ? [course] : [];
  });
}

const clubActions = (s: GameState): Action[] =>
  CLUB_IDS.filter((club) => s.clubs[CLUBS[club].slot] !== club)
    .map((club): Action => ({ type: 'joinClub', club }));

export function availableActions(s: GameState): Action[] {
  if (s.phase === 'ending' || s.phase === 'finalBoss') return [];
  if (s.phase === 'clubFair' || s.phase === 'semesterStart') {
    const leave = SLOTS.filter((slot) => s.clubs[slot]).map((slot): Action => ({ type: 'leaveClub', slot }));
    return [...clubActions(s), ...leave, { type: 'next' }];
  }
  if (s.phase === 'register') {
    const toggles = electiveChoices(s).map((course): Action => ({ type: 'toggleElective', course }));
    return electivesTaken(s) >= minElectives(s.semester) ? [...toggles, { type: 'next' }] : toggles;
  }
  if (!isTurn(s.phase)) return [{ type: 'next' }];

  const actions: Action[] = [];
  const majors = majorsOf(s);
  const places: Place[] = inClub(s) ? ['library', 'clubRoom'] : ['library'];
  const can = (cost: number) => s.ap >= cost;

  for (const place of places) {
    if (can(COST.focusStudy)) {
      for (const p of majors) actions.push({ type: 'focusStudy', course: p.course, place });
    }
    if (can(COST.studyAll) && majors.length) actions.push({ type: 'studyAll', place });
  }
  for (const job of JOBS) {
    if (can(COST.devStudy)) actions.push({ type: 'devStudy', job });
    if (can(COST.project)) actions.push({ type: 'project', job });
    if (can(COST.teamProject)) actions.push({ type: 'teamProject', job });
  }
  for (const slot of SLOTS) {
    if (s.clubs[slot] && !s.clubDone[slot] && can(COST.clubActivity)) actions.push({ type: 'clubActivity', slot });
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
    if (s.offer === 'teamProject' && can(COST.offerTeam)) {
      for (const job of JOBS) actions.push({ type: 'acceptOffer', job });
    }
    if (s.offer === 'groupStudy' && can(COST.offerStudy)) {
      for (const p of majors) actions.push({ type: 'acceptOffer', course: p.course });
    }
    actions.push({ type: 'declineOffer' });
  }

  if (assignmentCourse(s) !== null && !s.assignmentDone) {
    for (const mode of MODES) if (can(ASSIGNMENT[mode].ap)) actions.push({ type: 'assignment', mode });
  } else {
    actions.push({ type: 'next' }); // 과제는 턴마다 반드시 1개(D33)
  }
  return actions;
}

const sameAction = (a: Action, b: Action) =>
  Object.entries(a).every(([key, value]) => (b as Record<string, unknown>)[key] === value);

/** 지금 할 수 없는 행동이면 상태를 그대로 돌려준다. */
export function reduce(state: GameState, action: Action): { state: GameState; events: GameEvent[] } {
  if (!availableActions(state).some((a) => sameAction(a, action))) return { state, events: [] };
  const s = structuredClone(state);
  const events: GameEvent[] = [];
  apply(s, action, events);
  tidy(s);
  if (s.menhera !== state.menhera) events.push({ type: 'menhera', on: s.menhera });
  if (s.phase !== state.phase) events.push({ type: 'phase', phase: s.phase });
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

/** 성장 효율: 피로 × 멘헤라 (D31) */
function efficiency(s: GameState): number {
  const f = s.fatigue;
  return (f >= 80 ? 0.75 : f >= 60 ? 0.85 : f >= 40 ? 0.9 : 1) * (s.menhera ? 0.7 : 1);
}

function changeMental(s: GameState, delta: number) {
  s.mental = clamp(s.mental + delta, 0, 100);
  if (s.mental <= 20) s.menhera = true;
  else if (s.mental >= 50) s.menhera = false;
}

const changeFatigue = (s: GameState, delta: number) => {
  s.fatigue = clamp(s.fatigue + delta, 0, 100);
};
const gainExp = (s: GameState, id: ExpId, amount: number) => {
  s.exp[id] = Math.min(100, s.exp[id] + amount);
};
const gainTag = (s: GameState, id: JobId, amount: number) => {
  s.jobTags[id] = Math.min(100, s.jobTags[id] + amount);
};
const gainAbility = (s: GameState, id: AbilityId) => {
  s.abilities[id] = Math.min(20, s.abilities[id] + 1);
};
const gainReadiness = (p: CourseProgress, amount: number) => {
  if (p.readiness !== null) p.readiness = Math.min(100, p.readiness + amount);
};

/** 태그가 맞는 과목(없으면 무작위) 준비도 +5 */
function gainRelated(s: GameState, job: JobId, amount: number) {
  const majors = majorsOf(s);
  if (!majors.length) return;
  const related = majors.find((p) => COURSES[p.course].tags.includes(job))
    ?? majors[Math.floor(random(s) * majors.length)];
  gainReadiness(related, amount);
}

function meetBuddy(s: GameState, events: GameEvent[]): boolean {
  const met = random(s) < buddyChance(s);
  if (met) events.push({ type: 'buddy' });
  return met;
}

/** 외향: 팀 프로젝트·동아리에서 피로 -3, 경험 지표 +10% (D35) */
const extroBonus = (s: GameState) =>
  s.personality === 'extro' ? { exp: 1.1, fatigue: 3 } : { exp: 1, fatigue: 0 };

function teamProject(s: GameState, job: JobId, eff: number, buddy: boolean) {
  const extro = extroBonus(s);
  const growth = eff * (buddy ? BUDDY.growthRate : 1);
  const cost = buddy ? BUDDY.costRate : 1;
  const exp = growth * extro.exp;
  gainExp(s, 'project', 5 * exp);
  gainExp(s, 'teamwork', 8 * exp);
  gainExp(s, 'coding', 2 * exp);
  gainExp(s, 'network', 4 * exp);
  gainTag(s, job, 4 * growth);
  gainRelated(s, job, 5 * growth);
  if (random(s) < 0.4) gainAbility(s, 'com');
  changeFatigue(s, (10 - extro.fatigue) * cost);
  changeMental(s, TEAM_MENTAL * cost);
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
    const amount = main === null ? 20 : p.course === main ? 25 : 5;
    gainReadiness(p, amount * eff * rate);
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
  const exp = eff * extro.exp;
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

    case 'toggleElective': {
      const rest = s.courses.filter((p) => p.course !== action.course);
      s.courses = rest.length < s.courses.length
        ? rest
        : [...rest, progress(s, action.course)].sort((a, b) => a.course - b.course);
      return;
    }

    case 'focusStudy':
      s.ap -= COST.focusStudy;
      study(s, action.place, action.course, eff, soloExp, events);
      gainAbility(s, COURSES[action.course].ability);
      gainExp(s, 'ai', soloExp);
      return soloFatigue(5);

    case 'studyAll':
      s.ap -= COST.studyAll;
      study(s, action.place, null, eff, soloExp, events);
      gainExp(s, 'ai', soloExp);
      return soloFatigue(12);

    case 'devStudy':
      s.ap -= COST.devStudy;
      gainExp(s, 'coding', 4 * eff);
      if (INFRA_JOBS.includes(action.job)) gainExp(s, 'infra', 3 * eff);
      gainExp(s, 'ai', eff);
      gainTag(s, action.job, 4 * eff);
      gainRelated(s, action.job, 5 * eff);
      if (random(s) < 0.3) gainAbility(s, 'lrn');
      return changeFatigue(s, 5);

    case 'project':
      s.ap -= COST.project;
      gainExp(s, 'project', 7 * soloExp);
      gainExp(s, 'coding', 3 * soloExp);
      gainExp(s, 'infra', 3 * soloExp);
      gainTag(s, action.job, 6 * eff);
      gainRelated(s, action.job, 5 * eff);
      if (random(s) < 0.5) gainAbility(s, 'ps');
      if (random(s) < 0.3) gainAbility(s, 'cre');
      return soloFatigue(10);

    case 'teamProject':
      s.ap -= COST.teamProject;
      return teamProject(s, action.job, eff, meetBuddy(s, events));

    case 'acceptOffer':
      s.offer = null;
      if ('job' in action) {
        events.push({ type: 'buddy' });
        s.ap -= COST.offerTeam;
        return teamProject(s, action.job, eff, true);
      }
      s.ap -= COST.offerStudy;
      for (const p of s.courses) {
        if (p.course === action.course) gainReadiness(p, GROUP_STUDY.readiness * eff);
      }
      gainExp(s, 'network', GROUP_STUDY.network * eff);
      return changeMental(s, GROUP_STUDY.mental);

    case 'declineOffer':
      s.offer = null;
      return;

    case 'clubActivity':
      s.ap -= COST.clubActivity;
      return doClubActivity(s, action.slot, eff);

    case 'exercise':
      s.ap -= COST.exercise;
      gainAbility(s, 'sta');
      changeFatigue(s, 5);
      return changeMental(s, 3);

    case 'work':
      s.ap -= COST.work;
      s.money += WORK[action.work].money;
      return changeFatigue(s, WORK[action.work].fatigue);

    case 'leisure': {
      const rate = s.menhera ? 0.5 : 1; // 멘헤라면 회복 효과 절반(D31)
      s.ap -= COST.leisure;
      s.money -= LEISURE_MONEY;
      if (inClub(s)) gainExp(s, 'network', 3 * eff); // 동아리 친구와 함께
      changeFatigue(s, -10 * rate);
      return changeMental(s, 15 * rate);
    }

    case 'rest':
      s.ap -= COST.rest;
      changeFatigue(s, -20);
      return changeMental(s, 20);

    case 'caffeine':
      s.money -= CAFFEINE.money;
      s.ap += CAFFEINE.ap;
      s.usedCaffeine = true;
      return changeFatigue(s, CAFFEINE.fatigue);

    case 'assignment':
      return doAssignment(s, action.mode, eff, events);
  }
}

function doAssignment(s: GameState, mode: AssignmentMode, eff: number, events: GameEvent[]) {
  const course = assignmentCourse(s)!;
  const p = s.courses.find((x) => x.course === course)!;
  const readiness = p.readiness!;
  const ai = s.exp.ai; // 점수는 과제를 하기 직전 값
  const buddy = COURSES[course].team === true && meetBuddy(s, events);
  const score = Math.min(100, {
    direct: 60 + readiness * 0.4,
    assist: 60 + readiness * 0.2 + ai * 0.2,
    delegate: 45 + readiness * 0.1 + ai * 0.2,
  }[mode] + (buddy ? BUDDY.assignmentBonus : 0));
  // 직접 수행 대비 성장 비율. 전적 위임은 10~20% 무작위(D33)
  const share = mode === 'direct' ? 1 : mode === 'assist' ? 0.5 : 0.1 + random(s) * 0.1;
  const growth = share * eff * (buddy ? BUDDY.growthRate : 1);

  p.assignment = p.assignment === null ? score : (p.assignment + score) / 2;
  gainReadiness(p, 15 * growth);
  gainExp(s, 'coding', 3 * growth);
  if (random(s) < share) gainAbility(s, COURSES[course].ability);
  gainExp(s, 'ai', ASSIGNMENT[mode].ai * eff);
  s.ap -= ASSIGNMENT[mode].ap;
  s.assignmentDone = mode;
  changeFatigue(s, ASSIGNMENT[mode].fatigue * (buddy ? BUDDY.costRate : 1));
}

function advance(s: GameState, events: GameEvent[]) {
  switch (s.phase) {
    case 'create':
      return enterSemester(s, 0, events);
    case 'semesterStart':
      return enterRegister(s);
    case 'register':
      return startTurn(s, 'turn1', events);
    case 'turn1':
      endTurn(s);
      judgeExam(s, 'midterm'); // 보스전은 M3
      s.phase = s.semester === 0 ? 'clubFair' : 'midterm';
      return;
    case 'clubFair':
    case 'midterm':
      return startTurn(s, 'turn2', events);
    case 'turn2':
      endTurn(s);
      for (const p of s.courses) p.prep = p.readiness ?? 0;
      judgeExam(s, 'final');
      if (s.semester === 0) return enterGrades(s);
      s.phase = 'final';
      return;
    case 'final':
      return enterGrades(s);
    case 'grades':
      s.courses = []; // 준비도와 족보는 학기 종료 시 소멸(D18)
      s.cheatsheets = [];
      s.phase = s.semester === 7 ? 'finalBoss' : 'vacation';
      return;
    case 'vacation':
      return enterSemester(s, s.semester + 1, events);
  }
}

const progress = (s: GameState, course: number): CourseProgress => ({
  course,
  readiness: isMajor(COURSES[course]) ? 20 + 2 * s.abilities[COURSES[course].ability] : null, // D47
  prep: 0,
  assignment: null,
  midterm: null,
  final: null,
});

/** 전필과 교양 */
const fixedCourses = (s: GameState) =>
  COURSES.flatMap((c, course) => (c.semester === s.semester && c.kind !== 'elec' ? [progress(s, course)] : []));

/** 1-1은 고정 시간표라 바로 턴1로 간다(D26). */
function enterSemester(s: GameState, semester: number, events: GameEvent[]) {
  s.semester = semester;
  if (semester > 0) {
    s.phase = 'semesterStart';
    return;
  }
  s.courses = fixedCourses(s);
  startTurn(s, 'turn1', events);
}

function enterRegister(s: GameState) {
  s.courses = s.semester <= 3 ? fixedCourses(s) : []; // 3학년 이후는 M4
  s.phase = 'register';
}

function startTurn(s: GameState, phase: 'turn1' | 'turn2', events: GameEvent[]) {
  const penalty = s.fatigue >= 80 ? 2 : s.fatigue >= 60 ? 1 : 0;
  s.ap = Math.max(3, clamp(5 + Math.floor(s.abilities.sta / 4), 5, 9) - penalty); // D30
  s.usedCaffeine = false;
  s.assignmentDone = null;
  s.clubDone = { dept: false, central: false };
  s.phase = phase;
  if (random(s) < BOND.offerBase + bond(s) * BOND.offerPer) {
    s.offer = majorsOf(s).length && random(s) < 0.5 ? 'groupStudy' : 'teamProject';
    events.push({ type: 'offer', offer: s.offer });
  }
}

function endTurn(s: GameState) {
  // 생활비를 먼저 내고 용돈을 받는다(D56)
  if (s.money < TURN.living) changeFatigue(s, TURN.unpaidFatigue);
  s.money = Math.max(0, s.money - TURN.living) + TURN.allowance;
  changeFatigue(s, -TURN.fatigueRecovery);
  s.ap = 0;
  s.offer = null;
}

/**
 * 준비도 ±5 자동 판정(D28). 족보가 있으면 그 시험만 +15 하고 버린다(D27).
 * AI에 맡긴 과제의 과목은 벌점을 뺀다(D68). 과제 과목을 알아야 하므로 phase를 바꾸기 전에 부른다.
 */
function judgeExam(s: GameState, exam: 'midterm' | 'final') {
  const assigned = assignmentCourse(s);
  const penalty = s.assignmentDone ? ASSIGNMENT[s.assignmentDone].exam : 0;
  for (const p of s.courses) {
    if (p.readiness === null) continue;
    const sheet = s.cheatsheets.includes(p.course) ? CHEATSHEET.bonus : 0;
    const lost = p.course === assigned ? penalty : 0;
    p[exam] = clamp(p.readiness + sheet - lost + random(s) * 10 - 5, 0, 100);
    if (sheet) s.cheatsheets = s.cheatsheets.filter((c) => c !== p.course);
  }
}

function enterGrades(s: GameState) {
  const scores = s.courses.flatMap((p) => (p.assignment === null ? [] : [p.assignment]));
  const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  for (const p of s.courses) {
    const score = p.readiness === null
      ? null
      : 0.3 * p.prep + 0.2 * (p.assignment ?? average) + 0.25 * p.midterm! + 0.25 * p.final!; // D19, D42
    s.history.push({ course: p.course, score, retake: false });
    const course = COURSES[p.course];
    if (course.kind === 'elec' && score !== null) {
      for (const tag of course.tags) gainTag(s, tag, (4 * gradePoint(score)) / 4.5);
    }
  }
  if (s.courses.some((p) => COURSES[p.course].kind === 'gen')) {
    gainAbility(s, 'com');
    gainAbility(s, 'soc');
  }
  if (s.clubActive) s.clubSemesters += 1;
  s.clubActive = false;
  s.phase = 'grades';
}
