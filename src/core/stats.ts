import { EXP_MAX, EXP_SOFT, GEAR, MENHERA, TAG_MAX, TOLERANCE } from '../data/balance';
import { TRAITS } from '../data/traits';
import type { ExpId, GameState, JobId } from './types';

/** 학년이 오를수록 덜 지치고 덜 상처받는다(D142) */
export const tolerance = (s: GameState): number => TOLERANCE[Math.floor(s.semester / 2)];

/** 멘탈을 바꾸고 멘헤라를 켜거나 끈다(D31). */
export function changeMental(s: GameState, delta: number) {
  s.mental = Math.min(100, Math.max(0, s.mental + (delta < 0 ? delta * tolerance(s) : delta)));
  if (s.mental <= MENHERA.on) s.menhera = true;
  else if (s.mental >= MENHERA.off) s.menhera = false;
}

export function changeFatigue(s: GameState, delta: number) {
  s.fatigue = Math.min(100, Math.max(0, s.fatigue + (delta > 0 ? delta * tolerance(s) : delta)));
}

/** 장비(D147)와 입학 특성(D161)이 키우는 경험 */
const gearRate = (s: GameState, id: ExpId): number =>
  (TRAITS[s.trait].exp?.[id] ?? 1) * (id === 'infra' && s.items.includes('homelab') ? GEAR.homelab.infra
    : id === 'ai' && s.items.includes('laptop') ? GEAR.laptop.ai : 1);

/** 경험 지표를 올린다. EXP_SOFT를 넘은 분량은 덜 오른다(D114). */
export function gainExp(s: GameState, id: ExpId, base: number) {
  const amount = base * gearRate(s, id);
  const free = Math.min(amount, Math.max(0, EXP_SOFT.from - s.exp[id]));
  s.exp[id] = Math.min(EXP_MAX, s.exp[id] + free + (amount - free) * EXP_SOFT.rate);
}

export function gainTag(s: GameState, id: JobId, base: number) {
  const rate = s.items.includes('homelab') && (GEAR.homelab.jobs as readonly JobId[]).includes(id) ? GEAR.homelab.tag : 1;
  s.jobTags[id] = Math.min(TAG_MAX, s.jobTags[id] + base * rate);
}
