// 선택 기록(D91)을 화면에 적는 글로 바꾼다.
import { choiceLog, letterGrade } from '../core';
import type { Choice, GameState, LogSlot } from '../core/types';
import { RETIRED_ITEMS, SHOP } from '../data/balance';
import { COURSES } from '../data/courses';
import { EVENTS } from '../data/events';
import { CLUB, JOB, PLACE_NAME, VACATION_NAME, WORK_NAME, shortName } from './names';

const SLOT: Record<LogSlot, string> = { turn1: '중간고사 전', turn2: '기말고사 전', vacation: '방학' };
const MODE = { direct: '직접', assist: 'AI 보조', delegate: '전적 위임' };

export function choiceName(c: Choice): string {
  switch (c.type) {
    case 'focusStudy': return `${PLACE_NAME[c.place]} 집중(${shortName(COURSES[c.course].name)})`;
    case 'studyAll': return `${PLACE_NAME[c.place]} 전 과목`;
    case 'review': return `짧은 복습(${shortName(COURSES[c.course].name)})`;
    case 'devStudy': return `개발 공부(${JOB[c.job]})`;
    case 'project': return `개인 프로젝트(${JOB[c.job]})`;
    case 'teamProject': return `팀 프로젝트(${JOB[c.job]})`;
    case 'clubActivity': return `동아리(${CLUB[c.club]})`;
    case 'exercise': return '운동';
    case 'work': return WORK_NAME[c.work];
    case 'leisure': return '여가';
    case 'rest': return '휴식';
    case 'caffeine': return '카페인';
    case 'assignment': return `과제 ${MODE[c.mode]}`;
    case 'buy': return c.item === 'lecture' ? `${SHOP.lecture.name}(${JOB[c.job]})` : `${{ ...SHOP, ...RETIRED_ITEMS }[c.item].name} 구입`;
    case 'acceptOffer': return 'job' in c ? `친구와 팀 프로젝트(${JOB[c.job]})` : `친구와 스터디(${shortName(COURSES[c.course].name)})`;
    case 'boldOffer': {
      const what = 'job' in c ? `팀 프로젝트(${JOB[c.job]})` : `스터디(${shortName(COURSES[c.course].name)})`;
      return `크게 벌인 ${what} ${c.success ? '성공' : '실패'}`;
    }
    case 'event': {
      const card = EVENTS.find((e) => e.id === c.event)!;
      return `[${card.title}] ${card.choices[c.choice].label}`;
    }
    case 'vacation': return VACATION_NAME[c.card];
  }
}

/** 같은 선택은 처음 고른 자리에 "×횟수"로 묶는다. */
export function grouped(names: string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)).join(', ');
}

/** 기록이나 성적이 있는 학기마다 한 쪽. */
export function recordPages(state: GameState): { semester: number; lines: string[] }[] {
  const log = choiceLog(state);
  const semesters = new Set([...log.map((e) => e.semester), ...state.history.map((h) => COURSES[h.course].semester)]);
  return [...semesters].sort((a, b) => a - b).map((semester) => {
    const lines = log.filter((e) => e.semester === semester)
      .map((e) => `${SLOT[e.slot]}: ${grouped(e.choices.map(choiceName))}`);
    const grades = state.history.filter((h) => COURSES[h.course].semester === semester)
      .map((h) => `${shortName(COURSES[h.course].name)} ${h.score === null ? 'P' : letterGrade(h.score)}`);
    if (grades.length) lines.push(`성적: ${grades.join(', ')}`);
    return { semester, lines };
  });
}
