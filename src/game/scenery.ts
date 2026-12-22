// 고른 행동에 따라 바뀌는 배경 (D67).
import type { Action, Place } from '../core/types';

export type Scenery = 'campus' | 'lib' | 'night' | 'club' | 'code' | 'class' | 'ai' | 'sleepai' | 'sleep' | 'cafe';

export const placeScenery = (place: Place): Scenery => (place === 'clubRoom' ? 'club' : 'lib');

export function sceneryOf(action: Action): Scenery {
  switch (action.type) {
    case 'focusStudy': return placeScenery(action.place);
    case 'review': return 'lib';
    case 'studyAll': return action.place === 'library' ? 'night' : 'club';
    case 'devStudy':
    case 'project': return 'code';
    case 'teamProject':
    case 'clubActivity': return 'club';
    case 'acceptOffer': return 'job' in action ? 'club' : 'lib';
    case 'assignment': return action.mode === 'direct' ? 'class' : action.mode === 'assist' ? 'ai' : 'sleepai';
    case 'work': return action.work === 'cafe' ? 'cafe' : action.work === 'tutor' ? 'class' : 'lib';
    case 'rest': return 'sleep';
    case 'caffeine': return 'cafe';
    default: return 'campus';
  }
}
