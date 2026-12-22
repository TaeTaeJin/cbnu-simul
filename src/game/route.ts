import type { Phase } from '../core/types';

/** 다음 장면은 phase만 보고 정한다 (04 §6). 아직 화면이 없는 phase는 타이틀로 보낸다. */
export function route(phase: Phase): 'create' | 'clubFair' | 'register' | 'campus' | 'exam' | 'grades' | 'vacation' | 'title' {
  switch (phase) {
    case 'create':
    case 'register':
    case 'grades':
    case 'vacation':
      return phase;
    case 'semesterStart':
    case 'clubFair':
      return 'clubFair';
    case 'turn1':
    case 'turn2':
      return 'campus';
    case 'midterm':
    case 'final':
      return 'exam';
    default:
      return 'title';
  }
}
