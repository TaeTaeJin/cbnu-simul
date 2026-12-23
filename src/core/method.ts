// 공부법이 시험에 주는 보정 (D111). 자동 판정과 보스전이 함께 쓴다.
import { ASSIGNMENT, FATIGUE_STAGES } from '../data/balance';
import { FAMILY_VALUE, METHODS } from '../data/methods';
import type { FamilyId, GameState } from './types';

/** 고른 공부법 가운데 그 계열의 수 (D160) */
export const familyCount = (s: GameState, id: FamilyId): number => s.methods.filter((m) => METHODS[m].family === id).length;

const FAMILY_OF: Record<keyof typeof FAMILY_VALUE, FamilyId> = {
  crunch: 'night', nightAp: 'night', focus: 'study', soft: 'study', bold: 'people', teamAp: 'people', opener: 'field',
};
/** 계열 보너스의 수치. 2개가 안 되면 0 */
export function familyBonus(s: GameState, key: keyof typeof FAMILY_VALUE): number {
  const count = familyCount(s, FAMILY_OF[key]);
  return count < 2 ? 0 : FAMILY_VALUE[key][count > 2 ? 1 : 0];
}

/** AI에 맡긴 과제의 준비도 벌점(D68) */
export const assignmentPenalty = (s: GameState): number => (s.assignmentDone
  ? ASSIGNMENT[s.assignmentDone].exam * (s.methods.includes('promptSmith') ? METHODS.promptSmith.value : 1)
  : 0);

/** 벼락치기와 밤샘 계열: 피로하면 시험 준비도가 오른다 */
export const crunch = (s: GameState): number => (s.fatigue < FATIGUE_STAGES[0].at ? 0
  : (s.methods.includes('lastMinute') ? METHODS.lastMinute.value : 0) + familyBonus(s, 'crunch'));
