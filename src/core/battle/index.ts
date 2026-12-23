// 보스전 (D63~D66, D82~D86). 진행 중에는 battle만 바꾸고, 멘탈·족보·state.rng는 끝날 때 한 번에 반영한다.
// 그래서 진입 시점의 저장으로 같은 보스전을 다시 만들 수 있다.
import { BATTLE, BUDDY, CHEATSHEET, EVENT_REWARD, MATCHUP, MOMENTUM, ORDER, SEEN, STYLES, TIMING } from '../../data/balance';
import { ACTIVITIES } from '../../data/activities';
import { METHODS } from '../../data/methods';
import { assignmentPenalty, crunch, familyBonus } from '../method';
import { matchup } from '../matchup';
import { finalRounds, gradTotal, roundReadiness, roundStats } from '../final';
import { GRAD, ROUND_RECOVER, SIZES } from '../../data/final';
import { failFinal, finishGame } from '../ending';
import { BOSSES, PLAN, PRACTICE, SPECIALS } from '../../data/bosses';
import { COURSES, type Course } from '../../data/courses';
import { next } from '../rng';
import { changeMental, gainExp, gainTag } from '../stats';
import type {
  Action, Battle, BattleCommand, SolveStyle, BattleEndReason, EventBossId, MethodId, CourseProgress, DodgeSpec, ExamId, ExamMode, GameEvent, GameState,
} from '../types';

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (x: number) => Math.round(x * 100) / 100;
const round4 = (x: number) => Math.round(x * 1e4) / 1e4;

/** 그 수강 과목의 시험에 보스가 있으면 BOSSES의 index, 없으면 -1. 재수강과 타 전공 전필은 자동 판정이다. */
export function bossOf(s: GameState, p: CourseProgress, exam: ExamId): number {
  const c = COURSES[p.course];
  if (p.retake || (c.reqFor && c.reqFor !== s.track)) return -1;
  return BOSSES.findIndex((b) => b.course === c.id && b.exam === exam);
}

const has = (s: GameState, id: MethodId) => s.methods.includes(id);

/** 선택 보스의 준비도: 프로젝트 경험으로 정하고, 경험이 없어도 바닥이 있다(D126) */
export const eventReadiness = (s: GameState) =>
  round(Math.min(100, EVENT_REWARD.readinessFloor + s.exp.project * (1 - EVENT_REWARD.readinessFloor / 100)));

/** 새 보스전. state.rng는 읽기만 한다. */
function open(s: GameState, boss: number, course: number, exam: ExamId, readiness: number, cheatsheet: boolean): Battle {
  const bonus = has(s, 'strongHeart') ? METHODS.strongHeart.value : 0;
  const hp = round(clamp(s.mental + bonus, BATTLE.minHp, 100)); // 저장 뒤에도 같게
  return {
    boss,
    course,
    exam,
    turn: 1,
    step: 'command',
    bossHp: BATTLE.bossHp,
    hp,
    startHp: hp,
    readiness: round(clamp(readiness, 0, 100)),
    cheatsheet,
    rng: next((s.rng ^ (boss + 1)) >>> 0)[1],
    seed: 0,
    directions: 1,
    shards: 0,
    boost: 1,
    planUsed: false,
    plans: 0,
    tried: [],
    revived: false,
    style: 'solve', last: null,
    errorBoost: 0,
    special: null,
    practice: false,
  };
}

/**
 * midterm·final에서 아직 점수가 없는 보스 과목의 보스전, 행동 턴에서는 차례가 된 선택 보스. 없으면 null.
 * assigned는 이번 시험에 해당하는 과제 과목(D68 벌점).
 */
export function createBattle(s: GameState, assigned: number | null): Battle | null {
  if (s.phase === 'finalBoss') {
    if (s.finalRun?.step !== 'battle') return null;
    const id = finalRounds(s)[s.finalRun.round];
    const boss = BOSSES.findIndex((b) => b.round === id);
    return open(s, boss, -1, 'final', roundReadiness(s, id), false);
  }
  if (s.phase === 'turn1' || s.phase === 'turn2') {
    const due = s.activities.find((a) => a.turns === 0 && ACTIVITIES[a.id].boss);
    if (!due) return null;
    const boss = BOSSES.findIndex((b) => b.event === due.id);
    return open(s, boss, -1, 'final', eventReadiness(s), false);
  }
  if (s.phase !== 'midterm' && s.phase !== 'final') return null;
  const exam = s.phase;
  if (s.semester === 0) return exam === 'final' && !s.mockDone ? practiceBattle(s) : null;
  const p = s.courses.find((x) => x[exam] === null && x.readiness !== null && bossOf(s, x, exam) >= 0);
  if (!p) return null;
  const cheatsheet = s.cheatsheets.includes(p.course);
  const penalty = p.course === assigned ? assignmentPenalty(s) : 0;
  const readiness = p.readiness! + (cheatsheet ? CHEATSHEET.bonus : 0) + crunch(s) - penalty;
  return open(s, bossOf(s, p, exam), p.course, exam, readiness, cheatsheet);
}

/** 1-1 기말 직전의 연습(D101). 상태는 읽기만 한다. */
function practiceBattle(s: GameState): Battle | null {
  const p = s.courses.find((x) => COURSES[x.course].id === PRACTICE.course);
  if (!p) return null;
  return {
    boss: PRACTICE.boss, course: p.course, exam: 'final', turn: 1, step: 'command',
    bossHp: BATTLE.bossHp, hp: 100, startHp: 100, readiness: round(p.readiness!), cheatsheet: false,
    rng: next((s.rng ^ 0x5eed) >>> 0)[1], seed: 0, directions: 1, shards: 0, boost: 1, planUsed: false,
    plans: 0, tried: [], revived: false, style: 'solve', last: null, errorBoost: 0, special: null, practice: true,
  };
}

export function battleActions(s: GameState): Action[] {
  const b = s.battle!;
  const skip: Action[] = b.practice ? [{ type: 'skipPractice' }] : [];
  if (b.step === 'dodge') return [{ type: 'dodge', hits: 0, shards: 0 }, ...skip];
  const special = SPECIALS[BOSSES[b.boss].special];
  const plan = !b.planUsed && !(special.replay && b.turn === 1);
  if (b.practice) {
    return [{ type: 'battle', command: 'solve' }, ...(plan ? [{ type: 'battle', command: 'plan' } as const] : []), ...skip];
  }
  return [
    ...(['solve', 'rush', 'check'] as const).map((command): Action => ({ type: 'battle', command })),
    ...(plan ? [{ type: 'battle', command: 'plan' } as const] : []),
    { type: 'battle', command: 'giveUp' },
  ];
}

/** 이번 보스전의 시험 방식(D148). 모의시험은 늘 탄막이다 */
export const examMode = (b: Battle): ExamMode => (b.practice ? 'dodge' : BOSSES[b.boss].mode);

/** 한 번의 회피에서 틀릴 수 있는 최댓값. 타이밍은 누를 기회마다 맞히거나 틀린다 */
const maxHits = (s: GameState): number => ({
  dodge: Math.floor(BATTLE.dodgeMs / BATTLE.invincibleMs) + 1, timing: maxShards(s), order: ORDER.maxHits,
})[examMode(s.battle!)];

/** dodge의 값이 가능한 범위인가 (D83) */
export const validDodge = (s: GameState, hits: number, shards: number) =>
  Number.isInteger(hits) && hits >= 0 && hits <= maxHits(s)
  // 스치기(D128)가 있으면 먹은 조각과 스친 조각을 더해 보낼 수 있다. 상한 위는 버린다
  && Number.isInteger(shards) && shards >= 0 && shards <= maxShards(s) * (has(s, 'graze') ? 2 : 1);

const maxShards = (s: GameState) => BATTLE.shard.max + (has(s, 'modelAnswer') ? METHODS.modelAnswer.value : 0);

/** 전형 보스는 지원한 규모가 속도와 피해를 정한다 */
const bossStats = (s: GameState, b: Battle) => (BOSSES[b.boss].round ? roundStats(s) : BOSSES[b.boss]);

const hitDamage = (s: GameState, b: Battle) => // 모의시험의 피격은 표시만 한다
  b.practice ? 0
    : round(bossStats(s, b).damage * STYLES[b.style].hitDamage * BATTLE.hitScale[examMode(b)]);

export function dodgeSpec(s: GameState): DodgeSpec | null {
  const b = s.battle;
  if (!b || b.step !== 'dodge') return null;
  const boss = BOSSES[b.boss];
  const effect = b.special ? SPECIALS[b.special] : null;
  const desk = has(s, 'bigDesk') ? METHODS.bigDesk.value : 1;
  const box = (effect?.box ?? 1) * desk;
  const style = STYLES[b.style];
  const duration = effect?.duration ?? 1;
  // 탄막의 효과를 타이밍·순서에 맞게 옮긴다(D148). 탄이 많을수록 칸이 좁고 시간이 짧다
  const density = (effect?.bulletRate ?? 1) * style.bulletRate;
  const pace = (effect?.bulletSpeed ?? 1) * style.bulletSpeed * duration;
  return {
    mode: examMode(b),
    zone: round4(Math.min(TIMING.maxZone, ((TIMING.zone + b.readiness * TIMING.zonePer) * box) / Math.sqrt(density))),
    sweepMs: Math.round(TIMING.sweepMs[b.directions - 1] / pace),
    limitMs: Math.round(Math.min(ORDER.maxMs, ((ORDER.baseMs + b.readiness * ORDER.perMs) * box) / style.bulletRate)),
    hint: effect?.preview ? 2 : (effect?.bulletRate ?? 1) < 1 ? 1 : 0,
    pattern: boss.pattern,
    seed: b.seed,
    boxWidth: round(Math.min(BATTLE.box.maxWidth * desk, (BATTLE.box.width + b.readiness * BATTLE.box.widthPer) * box)),
    boxHeight: round(Math.min(BATTLE.box.maxHeight * desk, (BATTLE.box.height + b.readiness * BATTLE.box.heightPer) * box)),
    bulletSpeed: round((b.practice ? PRACTICE.speed : bossStats(s, b).speed * (BATTLE.speed.base - b.readiness * BATTLE.speed.per))
      * (effect?.bulletSpeed ?? 1) * style.bulletSpeed),
    bulletRate: round((effect?.bulletRate ?? 1) * style.bulletRate),
    directions: b.directions as DodgeSpec['directions'],
    preview: effect?.preview === true,
    ...(effect?.calm ? { calm: true } : {}),
    ...(effect?.shield ? { shield: effect.shield } : {}),
    durationMs: Math.round(BATTLE.dodgeMs * duration),
    hitDamage: hitDamage(s, b),
    maxHits: maxHits(s),
    maxShards: maxShards(s),
    ...(has(s, 'graze') ? { graze: true as const } : {}),
    ...(has(s, 'eraser') ? { eraser: true as const } : {}),
  };
}

function random(b: Battle): number {
  const [value, rng] = next(b.rng);
  b.rng = rng;
  return value;
}

/** 이 방식으로 풀면 간파되어 피해가 줄어드는가 (D135). 명령 화면이 표시한다 */
export function seenThrough(s: GameState, command: SolveStyle): boolean {
  const b = s.battle;
  return !!b && !b.practice && s.semester >= SEEN.from && b.last === command;
}

export function battleCommand(s: GameState, command: BattleCommand, events: GameEvent[]) {
  const b = s.battle!;
  if (command === 'giveUp') return finish(s, 'blank', events);

  const boss = BOSSES[b.boss];
  const course = COURSES[b.course] as Course | undefined; // 선택 보스는 과목이 없다
  const { base, ability, readiness, spread } = BATTLE.damage;
  let damage = (base + s.abilities[course?.ability ?? boss.ability!] * ability + b.readiness * readiness)
    * (BATTLE.difficulty[course?.difficulty ?? 1] ?? 1)
    * (1 - spread + random(b) * spread * 2);
  // 조각 보너스는 풀이와 전략 어느 쪽에도 붙고 그때 없어진다. 배수가 겹치면 곱한다(D82)
  damage *= 1 + b.shards * BATTLE.shard.bonus;
  b.shards = 0;
  if (command !== 'plan' && seenThrough(s, command)) damage *= SEEN.damage;
  b.last = command === 'plan' ? null : command; // 전략 턴은 이어짐을 끊는다
  b.style = command === 'plan' ? 'solve' : command;
  const { favors, resists } = matchup(s, b.boss);
  const favored = !b.practice && command === favors; // 모의시험은 상성이 없다
  damage *= (favored ? MATCHUP.favored[b.style] : STYLES[b.style].damage) * MATCHUP.scale;
  b.hp = round(Math.max(b.hp, Math.min(b.startHp, b.hp + STYLES[b.style].heal)));
  if (command !== 'plan') {
    damage *= !b.practice && command === resists ? MATCHUP.resisted : 1;
    damage *= (1 + b.errorBoost) * (has(s, 'sharpSolver') ? 1 + METHODS.sharpSolver.value : 1);
    if (b.errorBoost) events.push({ type: 'method', method: 'errorNote' });
    if (!b.tried.length && familyBonus(s, 'opener')) {
      damage *= 1 + familyBonus(s, 'opener');
      events.push({ type: 'method', method: 'field' });
    }
    if (!b.tried.includes(command)) b.tried.push(command);
    b.errorBoost = 0;
    damage *= b.boost;
    b.boost = 1;
    b.special = null;
  } else {
    damage *= PLAN.damage;
    b.plans += 1;
    b.planUsed = b.plans >= (has(s, 'questionKing') ? METHODS.questionKing.value : 1);
    b.special = boss.special;
    const effect = SPECIALS[boss.special];
    // 질문왕이 전략을 이어 쓰면 첫 배율에 더 얹힌다(D157)
    if (b.boost > 1) events.push({ type: 'method', method: 'questionKing' });
    b.boost = b.boost > 1 ? round(b.boost + PLAN.stack) : effect.boost ?? (b.cheatsheet ? PLAN.cheatsheetBoost : PLAN.boost);
    if (effect.bonus) damage += s.exp[effect.bonus.exp] * effect.bonus.per;
  }
  damage = round(Math.min(damage, b.bossHp));
  b.bossHp = round(b.bossHp - damage);
  events.push({ type: 'attack', command, damage });
  if (b.bossHp <= 0) return finish(s, 'cleared', events);
  if (b.special && SPECIALS[b.special].skipDodge) return endTurn(s, events);

  b.step = 'dodge';
  // 메모이제이션은 직전 회피의 시드와 방향을 그대로 쓴다
  if (!(b.special && SPECIALS[b.special].replay)) {
    b.seed = Math.floor(random(b) * 0x100000000);
    b.directions = boss.directions[b.turn - 1];
  }
}

export function battleDodge(s: GameState, hits: number, got: number, events: GameEvent[]) {
  const b = s.battle!;
  const shards = Math.min(maxShards(s), got);
  const taken = Math.max(0, hits - (b.special ? SPECIALS[b.special].shield ?? 0 : 0));
  const amount = round(Math.min(b.hp, taken * hitDamage(s, b)));
  b.hp = round(b.hp - amount);
  if (amount > 0) events.push({ type: 'damaged', amount });
  b.shards = Math.min(maxShards(s), b.shards + shards);
  if (has(s, 'errorNote')) b.errorBoost = round(b.errorBoost + taken * METHODS.errorNote.value);
  if (b.hp <= 0 && has(s, 'secondWind') && !b.revived && !b.practice) {
    b.revived = true;
    b.hp = METHODS.secondWind.value;
    events.push({ type: 'revived', hp: b.hp });
  }
  if (b.hp <= 0) return finish(s, 'down', events);
  endTurn(s, events, shards);
}

/** 회피가 끝났거나 건너뛰었다. shards는 마지막 회피에서 모은 조각 */
function endTurn(s: GameState, events: GameEvent[], shards = 0) {
  const b = s.battle!;
  b.special = null; // 회피 효과는 이번 회피까지
  if (b.turn >= (b.practice ? PRACTICE.turns : BATTLE.turns)) {
    // 마지막 회피의 조각은 다음 풀이가 없어 검산으로 친다(D82)
    const check = BATTLE.shard.check * (has(s, 'checker') ? METHODS.checker.value : 1);
    if (shards && has(s, 'checker')) events.push({ type: 'method', method: 'checker' });
    b.bossHp = round(Math.max(0, b.bossHp - shards * check));
    return finish(s, b.bossHp <= 0 ? 'cleared' : 'turns', events);
  }
  b.turn += 1;
  b.step = 'command';
}

export function endPractice(s: GameState, skipped: boolean, events: GameEvent[]) {
  const score = skipped ? 0 : round(BATTLE.bossHp - s.battle!.bossHp);
  s.battle = null;
  s.mockDone = true;
  events.push({ type: 'practiceEnd', score, skipped });
}

/** 점수를 기록하고 멘탈·족보를 반영한다. */
function finish(s: GameState, reason: BattleEndReason, events: GameEvent[]) {
  const b = s.battle!;
  if (b.practice) return endPractice(s, false, events);
  const score = reason === 'blank' ? 0 : round(BATTLE.bossHp - b.bossHp);
  changeMental(s, -Math.max(0, b.startHp - b.hp) * BATTLE.mentalLoss);
  s.rng = next(s.rng)[1];
  s.battle = null;
  events.push({ type: 'battleEnd', course: b.course, exam: b.exam, score, reason });
  if (BOSSES[b.boss].round) return finishRound(s, score, reason, events);
  if (b.course < 0) return finishEvent(s, BOSSES[b.boss].event!, score, events);

  const p = s.courses.find((x) => x.course === b.course)!;
  p[b.exam] = score;
  momentum(s, p, b.exam, score, events);
  if (reason === 'blank') p.blank = true;
  s.cheatsheets = s.cheatsheets.filter((c) => c !== b.course);
}

/** 기세(D112): 이미 점수가 나온 같은 시험의 다른 과목에 더한다 */
function momentum(s: GameState, p: CourseProgress, exam: ExamId, score: number, events: GameEvent[]) {
  const bonus = round(clamp((score - p.readiness!) * MOMENTUM.rate, -MOMENTUM.max, MOMENTUM.max));
  const others = s.courses.filter((x) => x !== p && x[exam] !== null);
  if (!bonus || !others.length) return;
  for (const x of others) x[exam] = round(clamp(x[exam]! + bonus, 0, 100));
  events.push({ type: 'momentum', exam, bonus });
}

/** 선택 보스의 결과 (03 §4) */
function finishEvent(s: GameState, id: EventBossId, score: number, events: GameEvent[]) {
  const r = EVENT_REWARD;
  const success = score >= r.pass;
  const growth = s.activities.find((a) => a.id === id)?.buddy ? BUDDY.growthRate : 1; // D59
  const exp = growth * (s.personality === 'extro' ? 1.1 : 1); // D133
  if (success) {
    gainExp(s, 'project', r.project * exp);
    gainTag(s, s.jobTrait, r.tag * growth);
    s.money += r.money;
  } else {
    gainExp(s, 'project', r.failExp * exp);
    s.failed.push(id);
  }
  if (id === 'hackathon' && score >= r.win) {
    s.money += r.winMoney;
    s.hackathonWon = true;
  }
  s.activities = s.activities.filter((a) => a.id !== id);
  s.done.push({ semester: s.semester, activity: id, success });
  events.push({ type: 'activityEnd', activity: id, success, score });
}

/** 전형 하나가 끝났다 (D21, D22). 통과하면 다음 전형, 아니면 낮춰 재도전하거나 엔딩 */
function finishRound(s: GameState, score: number, reason: BattleEndReason, events: GameEvent[]) {
  const run = s.finalRun!;
  const id = finalRounds(s)[run.round];
  const pass = run.lab ? !(id === 'interview' && reason === 'down')
    : score >= SIZES[run.size!].pass[id as 'coding' | 'technical' | 'personality'];
  events.push({ type: 'stageEnd', round: id, score, pass });
  run.scores.push(score);
  changeMental(s, ROUND_RECOVER);
  if (!pass) return failFinal(s, events);
  run.round += 1;
  if (run.round < finalRounds(s).length) {
    run.step = 'ready';
    return;
  }
  if (run.spring) {
    run.step = 'hired';
    return;
  }
  if (run.lab) return finishGame(s, gradTotal(s) >= GRAD.pass ? 'grad' : 'gradFail', events);
  finishGame(s, ({ startup: 'jobStartup', mid: 'jobMid', big: 'jobBig' } as const)[run.size!], events);
}
