// 판을 끝내고, 취업에서 떨어지면 규모를 낮춘다 (D21).
import { SIZES } from '../data/final';
import type { CompanySize, EndingId, GameEvent, GameState } from './types';

export function finishGame(s: GameState, ending: EndingId, events: GameEvent[]) {
  s.ending = ending;
  s.phase = 'ending';
  events.push({ type: 'ending', ending });
}

/** 대학원은 재도전이 없다. 취업은 한 단계 낮은 규모의 서류부터 한 번 더 */
export function failFinal(s: GameState, events: GameEvent[]) {
  const run = s.finalRun!;
  if (run.spring) { // 상반기 공채는 떨어져도 4-2와 하반기가 남는다(D152)
    run.step = 'missed';
    return;
  }
  if (run.lab) return finishGame(s, 'gradFail', events);
  const sizes = Object.keys(SIZES) as CompanySize[];
  const lower = sizes[sizes.indexOf(run.size!) - 1];
  if (run.retried || !lower) return finishGame(s, 'jobFail', events);
  Object.assign(run, { step: 'papers', size: lower, round: 0, scores: [], retried: true });
  events.push({ type: 'retry', size: lower });
}
