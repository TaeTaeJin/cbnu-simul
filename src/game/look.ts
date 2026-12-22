// 상태와 행동에 맞는 계절(D95), 표정(D96), 행동 동작(D97)을 고른다.
import type { Action, GameEvent, GameState, Phase } from '../core/types';
import { MENHERA, MOOD_STAGES, FATIGUE_STAGES } from '../data/balance';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Face = 'normal' | 'focus' | 'happy' | 'tired' | 'sleepy' | 'surprised' | 'proud';
export type Clip = 'study' | 'code' | 'write' | 'ai' | 'exercise' | 'cafe' | 'club' | 'work' | 'rest' | 'leisure' | 'shop';

const LATE: Phase[] = ['turn2', 'final', 'grades', 'vacation'];

/** 1학기는 봄 → 여름, 2학기는 가을 → 겨울. */
export function seasonOf(semester: number, phase: Phase): Season {
  const late = LATE.includes(phase);
  return semester % 2 === 0 ? (late ? 'summer' : 'spring') : (late ? 'winter' : 'autumn');
}

/** 평소 표정. 지친 것이 기분보다 앞선다. */
export function faceOf(state: Pick<GameState, 'fatigue' | 'mental' | 'menhera'>): Face {
  if (state.fatigue >= FATIGUE_STAGES[1].at || state.menhera || state.mental <= MENHERA.on) return 'tired';
  return state.mental >= MOOD_STAGES[0].at ? 'happy' : 'normal';
}

const REACTION: Record<Clip, Face> = {
  study: 'focus', code: 'focus', write: 'focus', ai: 'sleepy', exercise: 'proud', cafe: 'surprised',
  club: 'happy', work: 'tired', rest: 'sleepy', leisure: 'happy', shop: 'happy',
};

export function clipOf(action: Action): Clip | undefined {
  switch (action.type) {
    case 'focusStudy':
    case 'studyAll':
    case 'review': return 'study';
    case 'devStudy':
    case 'project': return 'code';
    case 'teamProject':
    case 'clubActivity': return 'club';
    case 'acceptOffer': return 'job' in action ? 'code' : 'study';
    case 'assignment': return action.mode === 'direct' ? 'write' : 'ai';
    case 'exercise': return 'exercise';
    case 'work': return 'work';
    case 'rest': return 'rest';
    case 'leisure': return 'leisure';
    case 'caffeine': return 'cafe';
    case 'buy': return 'shop';
    default: return undefined;
  }
}

/** 행동 직후의 표정. 뜻밖의 일이 있으면 놀란다. 행동이 아니면 평소 표정. */
export function reactionOf(action: Action, events: GameEvent[], state: GameState): Face {
  if (events.some((e) => e.type === 'buddy' || e.type === 'cheatsheet' || e.type === 'offer' || e.type === 'award')) return 'surprised';
  const clip = clipOf(action);
  return clip ? REACTION[clip] : faceOf(state);
}
