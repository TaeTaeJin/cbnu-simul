// 꺼진 버튼의 이유(D106). 켜고 끄는 판정은 코어의 availableActions가 하고, 여기는 화면에 적을 말만 고른다.
import { assignmentCourse, studyCost, teamCost } from '../core';
import type { Action, GameState } from '../core/types';
import { ASSIGNMENT, CAFFEINE, COST, LEISURE_MONEY, TUTOR_NEEDS } from '../data/balance';

const needs = (s: GameState, ap: number): string => (s.ap < ap ? `AP가 모자랍니다 (필요 ${ap}, 남음 ${s.ap})` : '');

/** 지금 할 수 없는 행동의 이유. 모르면 빈 글. */
export function blocked(s: GameState, action: Partial<Action> & { type: Action['type'] }): string {
  switch (action.type) {
    case 'focusStudy': {
      const { course } = action as Partial<Extract<Action, { type: 'focusStudy' }>>;
      return needs(s, course === undefined ? COST.focusStudy : studyCost(s, course));
    }
    case 'studyAll':
      return needs(s, studyCost(s, null));
    case 'review':
    case 'devStudy':
    case 'project':
    case 'exercise':
    case 'rest':
      return needs(s, COST[action.type]);
    case 'teamProject':
      return needs(s, teamCost(s, 'teamProject'));
    case 'clubActivity': {
      const { slot } = action as Extract<Action, { type: 'clubActivity' }>;
      if (!s.clubs[slot]) return '이 갈래의 동아리에 가입하지 않았습니다';
      return s.clubDone[slot] ? '이번 턴에 이미 했습니다' : needs(s, teamCost(s, 'clubActivity'));
    }
    case 'work':
      return needs(s, COST.work)
        || ((action as Extract<Action, { type: 'work' }>).work === 'tutor' ? `학습 능력 ${TUTOR_NEEDS.lrn} 또는 평점 ${TUTOR_NEEDS.gpa} 이상이 필요합니다` : '');
    case 'leisure':
      return needs(s, COST.leisure) || (s.money < LEISURE_MONEY ? `머니가 모자랍니다 (필요 ${LEISURE_MONEY})` : '');
    case 'caffeine':
      if (s.usedCaffeine) return '이번 턴에 이미 마셨습니다';
      return s.money < CAFFEINE.money ? `머니가 모자랍니다 (필요 ${CAFFEINE.money})` : '';
    case 'assignment': {
      if (assignmentCourse(s) === null) return '이번 시험은 과제가 없습니다';
      if (s.assignmentDone) return '이번 과제는 이미 냈습니다';
      return needs(s, ASSIGNMENT[(action as Extract<Action, { type: 'assignment' }>).mode].ap);
    }
    default:
      return '';
  }
}
