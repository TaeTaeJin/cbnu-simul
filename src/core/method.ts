// 공부법이 시험에 주는 보정 (D111). 자동 판정과 보스전이 함께 쓴다.
import { ASSIGNMENT, FATIGUE_STAGES } from '../data/balance';
import { METHODS } from '../data/methods';
import type { GameState } from './types';

/** AI에 맡긴 과제의 준비도 벌점(D68) */
export const assignmentPenalty = (s: GameState): number => (s.assignmentDone
  ? ASSIGNMENT[s.assignmentDone].exam * (s.methods.includes('promptSmith') ? METHODS.promptSmith.value : 1)
  : 0);

/** 벼락치기: 피로하면 시험 준비도가 오른다 */
export const crunch = (s: GameState): number =>
  (s.methods.includes('lastMinute') && s.fatigue >= FATIGUE_STAGES[0].at ? METHODS.lastMinute.value : 0);
