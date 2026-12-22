// 보스전 (D63~D66, D82~D86). 진행 중에는 battle만 바꾸고, 멘탈·소지품·족보·state.rng는 끝날 때 한 번에 반영한다.
// 그래서 진입 시점의 저장으로 같은 보스전을 다시 만들 수 있다.
import { ASSIGNMENT, BATTLE, CHEATSHEET, SHOP } from '../../data/balance';
import { BOSSES, PLAN, PRACTICE, SPECIALS } from '../../data/bosses';
import { COURSES } from '../../data/courses';
import { next } from '../rng';
import { changeMental } from '../stats';
import type {
  Action, Battle, BattleEndReason, BattleItemId, DodgeSpec, ExamId, GameEvent, GameState,
} from '../types';

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (x: number) => Math.round(x * 100) / 100;

/** 그 시험에 보스가 있으면 BOSSES의 index, 없으면 -1 */
export const bossFor = (course: number, exam: ExamId): number =>
  BOSSES.findIndex((b) => b.course === COURSES[course].id && b.exam === exam);

/**
 * midterm·final에서 아직 점수가 없는 보스 과목의 보스전. 없으면 null.
 * assigned는 이번 시험에 해당하는 과제 과목(D68 벌점). state.rng는 읽기만 한다.
 */
export function createBattle(s: GameState, assigned: number | null): Battle | null {
  if (s.phase !== 'midterm' && s.phase !== 'final') return null;
  const exam = s.phase;
  if (s.semester === 0) return exam === 'final' && !s.mockDone ? practiceBattle(s) : null;
  const p = s.courses.find((x) => x[exam] === null && x.readiness !== null && bossFor(x.course, exam) >= 0);
  if (!p) return null;
  const boss = bossFor(p.course, exam);
  const cheatsheet = s.cheatsheets.includes(p.course);
  const penalty = p.course === assigned && s.assignmentDone ? ASSIGNMENT[s.assignmentDone].exam : 0;
  const hp = clamp(s.mental, BATTLE.minHp, 100);
  return {
    boss,
    course: p.course,
    exam,
    turn: 1,
    step: 'command',
    bossHp: BATTLE.bossHp,
    hp,
    startHp: hp,
    readiness: round(clamp(p.readiness! + (cheatsheet ? CHEATSHEET.bonus : 0) - penalty, 0, 100)),
    cheatsheet,
    rng: next((s.rng ^ (boss + 1)) >>> 0)[1],
    seed: 0,
    directions: 1,
    shards: 0,
    boost: 1,
    planUsed: false,
    special: null,
    earplugs: 0,
    used: [],
    practice: false,
  };
}

/** 1-1 기말 직전의 연습(D101). 상태는 읽기만 한다. */
function practiceBattle(s: GameState): Battle | null {
  const p = s.courses.find((x) => COURSES[x.course].id === PRACTICE.course);
  if (!p) return null;
  return {
    boss: PRACTICE.boss, course: p.course, exam: 'final', turn: 1, step: 'command',
    bossHp: BATTLE.bossHp, hp: 100, startHp: 100, readiness: round(p.readiness!), cheatsheet: false,
    rng: next((s.rng ^ 0x5eed) >>> 0)[1], seed: 0, directions: 1, shards: 0, boost: 1, planUsed: false,
    special: null, earplugs: 0, used: [], practice: true,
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
  const items = s.items.filter((item): item is BattleItemId => item !== 'book' && !b.used.includes(item));
  return [
    { type: 'battle', command: 'solve' },
    ...(plan ? [{ type: 'battle', command: 'plan' } as const] : []),
    { type: 'battle', command: 'giveUp' },
    ...items.map((item): Action => ({ type: 'battleItem', item })),
  ];
}

const maxHits = () => Math.floor(BATTLE.dodgeMs / BATTLE.invincibleMs) + 1;

/** dodge의 값이 가능한 범위인가 (D83) */
export const validDodge = (hits: number, shards: number) =>
  Number.isInteger(hits) && hits >= 0 && hits <= maxHits()
  && Number.isInteger(shards) && shards >= 0 && shards <= BATTLE.shard.max;

const hitDamage = (b: Battle) => // 모의시험의 피격은 표시만 한다
  b.practice ? 0 : round(BOSSES[b.boss].damage * (b.earplugs > 0 ? SHOP.earplugs.damage! : 1));

export function dodgeSpec(s: GameState): DodgeSpec | null {
  const b = s.battle;
  if (!b || b.step !== 'dodge') return null;
  const boss = BOSSES[b.boss];
  const effect = b.special ? SPECIALS[b.special] : null;
  const box = effect?.box ?? 1;
  return {
    pattern: boss.pattern,
    seed: b.seed,
    boxWidth: round(Math.min(BATTLE.box.maxWidth, (BATTLE.box.width + b.readiness * BATTLE.box.widthPer) * box)),
    boxHeight: round(Math.min(BATTLE.box.maxHeight, (BATTLE.box.height + b.readiness * BATTLE.box.heightPer) * box)),
    bulletSpeed: round((b.practice ? PRACTICE.speed : boss.speed * (BATTLE.speed.base - b.readiness * BATTLE.speed.per))
      * (effect?.bulletSpeed ?? 1)),
    bulletRate: effect?.bulletRate ?? 1,
    directions: b.directions as DodgeSpec['directions'],
    preview: effect?.preview === true,
    durationMs: BATTLE.dodgeMs,
    hitDamage: hitDamage(b),
    maxHits: maxHits(),
    maxShards: BATTLE.shard.max,
  };
}

function random(b: Battle): number {
  const [value, rng] = next(b.rng);
  b.rng = rng;
  return value;
}

export function battleCommand(s: GameState, command: 'solve' | 'plan' | 'giveUp', events: GameEvent[]) {
  const b = s.battle!;
  if (command === 'giveUp') return finish(s, 'blank', events);

  const boss = BOSSES[b.boss];
  const course = COURSES[b.course];
  const { base, ability, readiness, spread } = BATTLE.damage;
  let damage = (base + s.abilities[course.ability] * ability + b.readiness * readiness)
    * (BATTLE.difficulty[course.difficulty] ?? 1)
    * (1 - spread + random(b) * spread * 2);
  // 조각 보너스는 풀이와 전략 어느 쪽에도 붙고 그때 없어진다. 배수가 겹치면 곱한다(D82)
  damage *= 1 + b.shards * BATTLE.shard.bonus;
  b.shards = 0;
  if (command === 'solve') {
    damage *= b.boost;
    b.boost = 1;
    b.special = null;
  } else {
    damage *= PLAN.damage;
    b.planUsed = true;
    b.special = boss.special;
    b.boost = SPECIALS[boss.special].boost ?? (b.cheatsheet ? PLAN.cheatsheetBoost : PLAN.boost);
  }
  damage = round(Math.min(damage, b.bossHp));
  b.bossHp = round(b.bossHp - damage);
  events.push({ type: 'attack', command, damage });
  if (b.bossHp <= 0) return finish(s, 'cleared', events);

  b.step = 'dodge';
  // 메모이제이션은 직전 회피의 시드와 방향을 그대로 쓴다
  if (!(b.special && SPECIALS[b.special].replay)) {
    b.seed = Math.floor(random(b) * 0x100000000);
    b.directions = boss.directions[b.turn - 1];
  }
}

export function battleDodge(s: GameState, hits: number, shards: number, events: GameEvent[]) {
  const b = s.battle!;
  const amount = round(Math.min(b.hp, hits * hitDamage(b)));
  b.hp = round(b.hp - amount);
  if (amount > 0) events.push({ type: 'damaged', amount });
  b.shards = Math.min(BATTLE.shard.max, b.shards + shards);
  b.earplugs = Math.max(0, b.earplugs - 1);
  b.special = null; // 회피 효과는 이번 회피까지
  if (b.hp <= 0) return finish(s, 'down', events);
  if (b.turn >= (b.practice ? PRACTICE.turns : BATTLE.turns)) {
    // 마지막 회피의 조각은 다음 풀이가 없어 검산으로 친다(D82)
    b.bossHp = round(Math.max(0, b.bossHp - shards * BATTLE.shard.check));
    return finish(s, b.bossHp <= 0 ? 'cleared' : 'turns', events);
  }
  b.turn += 1;
  b.step = 'command';
}

export function useItem(s: GameState, item: BattleItemId) {
  const b = s.battle!;
  const def = SHOP[item];
  b.used.push(item);
  if (def.hp) b.hp = Math.min(100, b.hp + def.hp);
  if (def.turns) b.earplugs = def.turns;
  if (def.readiness) b.readiness = Math.min(100, b.readiness + def.readiness);
}

export function endPractice(s: GameState, skipped: boolean, events: GameEvent[]) {
  const score = skipped ? 0 : round(BATTLE.bossHp - s.battle!.bossHp);
  s.battle = null;
  s.mockDone = true;
  events.push({ type: 'practiceEnd', score, skipped });
}

/** 점수를 기록하고 멘탈·소지품·족보를 반영한다. */
function finish(s: GameState, reason: BattleEndReason, events: GameEvent[]) {
  const b = s.battle!;
  if (b.practice) return endPractice(s, false, events);
  const p = s.courses.find((x) => x.course === b.course)!;
  const score = reason === 'blank' ? 0 : round(BATTLE.bossHp - b.bossHp);
  p[b.exam] = score;
  if (reason === 'blank') p.blank = true;
  changeMental(s, -Math.max(0, b.startHp - b.hp) * BATTLE.mentalLoss);
  s.items = s.items.filter((item) => !(b.used as string[]).includes(item));
  s.cheatsheets = s.cheatsheets.filter((c) => c !== b.course);
  s.rng = next(s.rng)[1];
  s.battle = null;
  events.push({ type: 'battleEnd', course: b.course, exam: b.exam, score, reason });
}
