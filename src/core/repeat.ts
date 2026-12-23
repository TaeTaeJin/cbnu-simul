// "지난번처럼" (D157). 지난 턴의 선택을 지금 상황에 맞는 행동으로 옮긴다. 상태를 바꾸지 않고 계획만 만든다.
import { assignmentCourse, atRisk, availableActions, MODES, reduce } from './game';
import { CLUBS } from '../data/balance';
import { parseChoices } from './log';
import type { Action, AssignmentMode, Choice, GameState } from './types';

/** 한 줄. action이 null이면 지금은 할 수 없어 뺀다 */
export interface RepeatStep { choice: Choice; action: Action | null }
/** 턴을 저절로 마치지 않는 이유 */
export type RepeatHold = 'offer' | 'assignment' | 'risk';
export interface RepeatPlan { steps: RepeatStep[]; ap: number; hold: RepeatHold | null }

/** 고를 때만 뜻이 있는 것은 반복하지 않는다: 구매, 친구의 제안, 이벤트, 방학 */
const SKIPPED: Choice['type'][] = ['buy', 'acceptOffer', 'boldOffer', 'event', 'vacation'];

/** 준비도가 가장 낮은 전공 과목 */
function weakest(s: GameState): number | null {
  const majors = s.courses.filter((p) => p.readiness !== null);
  return majors.length ? majors.reduce((a, b) => (b.readiness! < a.readiness! ? b : a)).course : null;
}

function toAction(s: GameState, c: Choice): Action | null {
  const place = (wanted: 'library' | 'clubRoom') => (s.clubs.dept || s.clubs.central ? wanted : 'library');
  const course = (wanted: number) =>
    (s.courses.some((p) => p.course === wanted && p.readiness !== null) ? wanted : weakest(s));
  switch (c.type) {
    case 'focusStudy': {
      const to = course(c.course);
      return to === null ? null : { type: 'focusStudy', course: to, place: place(c.place) };
    }
    case 'review': {
      const to = course(c.course);
      return to === null ? null : { type: 'review', course: to };
    }
    case 'studyAll': return { type: 'studyAll', place: place(c.place) };
    case 'clubActivity': return { type: 'clubActivity', slot: CLUBS[c.club].slot };
    case 'devStudy': case 'project': case 'teamProject': case 'exercise': case 'leisure': case 'rest':
    case 'caffeine': case 'work': case 'assignment':
      return c;
    default: return null;
  }
}

const same = (a: Action, b: Action) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/** 가장 최근에 과제를 한 방식 */
function lastMode(s: GameState): AssignmentMode {
  const found = [...s.log].reverse().flatMap((codes) => parseChoices(codes).reverse()).find((c) => c.type === 'assignment');
  return found?.type === 'assignment' ? found.mode : MODES[0];
}

/** 지난 턴을 되풀이하는 계획. 행동 턴이 아니거나, 카드를 먼저 골라야 하거나, 지난 턴의 기록이 없으면 null */
export function repeatPlan(s: GameState): RepeatPlan | null {
  if ((s.phase !== 'turn1' && s.phase !== 'turn2') || s.battle || s.event || !s.lastTurn) return null;
  const choices = parseChoices(s.lastTurn).filter((c) => !SKIPPED.includes(c.type));
  if (!choices.length) return null;
  // 과제는 두 턴에 하나라 이미 했으면 빼고, 마감 턴인데 아직이면 먼저 한다
  const due = assignmentCourse(s) !== null && !s.assignmentDone;
  const list = choices.filter((c) => c.type !== 'assignment' || due);
  if (due && s.half === 2) {
    const at = list.findIndex((c) => c.type === 'assignment');
    list.unshift(at < 0 ? { type: 'assignment', mode: lastMode(s) } : list.splice(at, 1)[0]);
  }
  let now = s;
  const steps = list.map((choice): RepeatStep => {
    const action = toAction(now, choice);
    if (!action || !availableActions(now).some((a) => same(a, action))) return { choice, action: null };
    now = reduce(now, action).state;
    return { choice, action };
  });
  if (!steps.some((step) => step.action)) return null;
  const hold = now.offer ? 'offer'
    : now.half === 2 && assignmentCourse(now) !== null && !now.assignmentDone ? 'assignment'
      : atRisk(now).length ? 'risk' : null;
  return { steps, ap: now.ap, hold };
}
