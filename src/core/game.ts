import { ASSIGNMENT, CAFFEINE, COST, LIBRARY_MENTAL, START, TRAIT_BONUS, TURN } from '../data/balance';
import { COURSES, isMajor } from '../data/courses';
import { next } from './rng';
import type {
  AbilityId, Action, AssignmentMode, ClubId, CourseProgress, ExpId, GameEvent, GameState, JobId, Phase,
} from './types';

const ABILITIES: AbilityId[] = ['ps', 'log', 'lrn', 'com', 'soc', 'cre', 'foc', 'sta'];
const JOBS: JobId[] = ['fe', 'be', 'devops', 'sys', 'emb', 'ai'];
const CLUBS: ClubId[] = ['algo', 'webapp', 'ai', 'secsys'];
const MODES: AssignmentMode[] = ['direct', 'assist', 'delegate'];
/** 1-1의 과제 대상: 턴1, 턴2 (D42) */
const FIRST_ASSIGNMENTS = ['basic_prog', 'discrete_math'];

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
    club: null,
    clubSemesters: 0,
    fatigue: 0,
    mental: START.mental,
    money: START.money,
    menhera: false,
    ap: 0,
    usedCaffeine: false,
    assignmentDone: false,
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

/** 이번 턴 과제가 붙는 courses 항목. 1-2 이후는 M2. */
function assignmentTarget(s: GameState): CourseProgress | undefined {
  if (s.semester !== 0 || !isTurn(s.phase)) return undefined;
  const id = FIRST_ASSIGNMENTS[s.phase === 'turn1' ? 0 : 1];
  return s.courses.find((p) => COURSES[p.course].id === id);
}

export function availableActions(s: GameState): Action[] {
  if (s.phase === 'ending' || s.phase === 'finalBoss') return [];
  if (s.phase === 'clubFair') {
    return [...CLUBS.map((club): Action => ({ type: 'joinClub', club })), { type: 'next' }];
  }
  if (!isTurn(s.phase)) return [{ type: 'next' }];

  const actions: Action[] = [];
  const majors = s.courses.filter((p) => p.readiness !== null);
  if (s.ap >= COST.focusStudy) {
    for (const p of majors) actions.push({ type: 'focusStudy', course: p.course });
  }
  if (s.ap >= COST.studyAll && majors.length) actions.push({ type: 'studyAll' });
  if (s.ap >= COST.project) for (const job of JOBS) actions.push({ type: 'project', job });
  if (s.ap >= COST.rest) actions.push({ type: 'rest' });
  if (!s.usedCaffeine && s.money >= CAFFEINE.money) actions.push({ type: 'caffeine' });

  const pending = assignmentTarget(s) !== undefined && !s.assignmentDone;
  if (pending) {
    for (const mode of MODES) if (s.ap >= ASSIGNMENT[mode].ap) actions.push({ type: 'assignment', mode });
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
  apply(s, action);
  const events: GameEvent[] = [];
  if (s.menhera !== state.menhera) events.push({ type: 'menhera', on: s.menhera });
  if (s.phase !== state.phase) events.push({ type: 'phase', phase: s.phase });
  return { state: s, events };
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
const gainAbility = (s: GameState, id: AbilityId) => {
  s.abilities[id] = Math.min(20, s.abilities[id] + 1);
};
const gainReadiness = (p: CourseProgress, amount: number) => {
  if (p.readiness !== null) p.readiness = Math.min(100, p.readiness + amount);
};

function apply(s: GameState, action: Action) {
  const eff = efficiency(s); // 이 행동의 피로를 더하기 전 값
  // 내향: 공부·개인 프로젝트에서 피로 -3, 경험 지표 +10% (D35)
  const intro = s.personality === 'intro';
  const soloExp = eff * (intro ? 1.1 : 1);
  const soloFatigue = (base: number) => changeFatigue(s, base - (intro ? 3 : 0));

  switch (action.type) {
    case 'next':
      return advance(s);

    case 'joinClub':
      s.club = action.club;
      return advance(s);

    case 'focusStudy':
      s.ap -= COST.focusStudy;
      for (const p of s.courses) gainReadiness(p, (p.course === action.course ? 25 : 5) * eff);
      gainAbility(s, COURSES[action.course].ability);
      gainExp(s, 'ai', soloExp);
      soloFatigue(5);
      return changeMental(s, LIBRARY_MENTAL);

    case 'studyAll':
      s.ap -= COST.studyAll;
      for (const p of s.courses) gainReadiness(p, 20 * eff);
      gainExp(s, 'ai', soloExp);
      soloFatigue(12);
      return changeMental(s, LIBRARY_MENTAL);

    case 'project': {
      s.ap -= COST.project;
      gainExp(s, 'project', 7 * soloExp);
      gainExp(s, 'coding', 3 * soloExp);
      gainExp(s, 'infra', 3 * soloExp);
      s.jobTags[action.job] = Math.min(100, s.jobTags[action.job] + 6 * eff);
      const majors = s.courses.filter((p) => p.readiness !== null);
      if (majors.length) {
        const related = majors.find((p) => COURSES[p.course].tags.includes(action.job))
          ?? majors[Math.floor(random(s) * majors.length)];
        gainReadiness(related, 5 * eff);
      }
      if (random(s) < 0.5) gainAbility(s, 'ps');
      if (random(s) < 0.3) gainAbility(s, 'cre');
      return soloFatigue(10);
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
      return doAssignment(s, action.mode, eff);
  }
}

function doAssignment(s: GameState, mode: AssignmentMode, eff: number) {
  const p = assignmentTarget(s)!;
  const readiness = p.readiness!;
  const ai = s.exp.ai; // 점수는 과제를 하기 직전 값
  const score = Math.min(100, {
    direct: 60 + readiness * 0.4,
    assist: 60 + readiness * 0.2 + ai * 0.2,
    delegate: 55 + readiness * 0.1 + ai * 0.2,
  }[mode]);
  // 직접 수행 대비 성장 비율. 전적 위임은 10~20% 무작위(D33)
  const share = mode === 'direct' ? 1 : mode === 'assist' ? 0.5 : 0.1 + random(s) * 0.1;

  p.assignment = p.assignment === null ? score : (p.assignment + score) / 2;
  gainReadiness(p, 15 * share * eff);
  gainExp(s, 'coding', 3 * share * eff);
  if (random(s) < share) gainAbility(s, COURSES[p.course].ability);
  gainExp(s, 'ai', ASSIGNMENT[mode].ai * eff);
  s.ap -= ASSIGNMENT[mode].ap;
  s.assignmentDone = true;
  changeFatigue(s, ASSIGNMENT[mode].fatigue);
}

function advance(s: GameState) {
  switch (s.phase) {
    case 'create':
      return enterSemester(s, 0);
    case 'semesterStart':
      s.phase = 'register';
      return;
    case 'register':
      return startTurn(s, 'turn1');
    case 'turn1':
      endTurn(s);
      judgeExam(s, 'midterm'); // 보스전은 M3
      s.phase = s.semester === 0 ? 'clubFair' : 'midterm';
      return;
    case 'clubFair':
    case 'midterm':
      return startTurn(s, 'turn2');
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
      s.courses = []; // 준비도는 학기 종료 시 소멸(D18)
      s.phase = s.semester === 7 ? 'finalBoss' : 'vacation';
      return;
    case 'vacation':
      return enterSemester(s, s.semester + 1);
  }
}

/** 1-1은 고정 시간표라 바로 턴1로 간다(D26). 1-2 이후의 수강 과목은 M2. */
function enterSemester(s: GameState, semester: number) {
  s.semester = semester;
  if (semester > 0) {
    s.phase = 'semesterStart';
    return;
  }
  s.courses = COURSES.flatMap((c, course) =>
    c.semester === 0
      ? [{
          course,
          readiness: isMajor(c) ? 20 + 2 * s.abilities[c.ability] : null, // D47
          prep: 0,
          assignment: null,
          midterm: null,
          final: null,
        }]
      : []);
  startTurn(s, 'turn1');
}

function startTurn(s: GameState, phase: 'turn1' | 'turn2') {
  const penalty = s.fatigue >= 80 ? 2 : s.fatigue >= 60 ? 1 : 0;
  s.ap = Math.max(3, clamp(5 + Math.floor(s.abilities.sta / 4), 5, 9) - penalty); // D30
  s.usedCaffeine = false;
  s.assignmentDone = false;
  s.phase = phase;
}

function endTurn(s: GameState) {
  s.money += TURN.allowance - TURN.living; // 용돈이 생활비보다 커서 미납은 생기지 않는다
  changeFatigue(s, -TURN.fatigueRecovery);
  s.ap = 0;
}

/** 준비도 ±5 자동 판정(D28) */
function judgeExam(s: GameState, exam: 'midterm' | 'final') {
  for (const p of s.courses) {
    if (p.readiness !== null) p[exam] = clamp(p.readiness + random(s) * 10 - 5, 0, 100);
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
  }
  if (s.courses.some((p) => COURSES[p.course].kind === 'gen')) {
    gainAbility(s, 'com');
    gainAbility(s, 'soc');
  }
  if (s.club) s.clubSemesters += 1;
  s.phase = 'grades';
}
