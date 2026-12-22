import type { Phase } from '../core/types';

/** 다음 장면은 phase만 보고 정한다 (04 §6). M1에 화면이 없는 phase는 타이틀로 보낸다. */
export function route(phase: Phase): 'create' | 'campus' | 'clubFair' | 'grades' | 'title' {
  switch (phase) {
    case 'create':
      return 'create';
    case 'turn1':
    case 'turn2':
      return 'campus';
    case 'clubFair':
      return 'clubFair';
    case 'grades':
      return 'grades';
    default:
      return 'title';
  }
}
