// 이름 있는 가상의 동료(D129). 난수를 쓰지 않고 저장에 남는 값으로 정해, 같은 저장이면 같은 사람이 나온다.
import type { CourseRecord, GameState } from '../core/types';
import { COURSES } from '../data/courses';

interface Companion {
  name: string;
  first: string; // 처음 함께할 때
  again: string; // 다시 만났을 때
  senior: string; // 3~4학년
}

export const COMPANIONS: Companion[] = [
  { name: '윤슬', first: '안녕, 회의록은 내가 쓸게!', again: '또 같은 팀이네? 이번에도 정리는 내가.', senior: '발표 자료 틀은 벌써 만들어 놨어.' },
  { name: '하람', first: '나 코딩 느린데… 대신 끝까지 해.', again: '저번보다 빨라졌어. 진짜야!', senior: '이제 에러 로그는 나한테 가져와.' },
  { name: '이랑', first: '일단 화면부터 그려 보면 어때?', again: '우리 손발 좀 맞는다?', senior: '졸업하고도 사이드 프로젝트 하자.' },
  { name: '가온', first: '깃 브랜치부터 나누고 시작하자.', again: '리뷰 남겼어. 커피는 네가 사.', senior: '면접에서 이 프로젝트 얘기 꼭 해.' },
  { name: '다솜', first: '모르는 건 바로 물어보기, 약속!', again: '밤샘은 그만. 내일 학연산 공대에서 보자.', senior: '벌써 고학년이라니. 끝까지 가 보자.' },
];
/** 무임승차 팀원도 이름이 있다. 수치는 코어가 정한다 */
const RIDER = { name: '태평', lines: ['아, 그거 오늘까지였어? 내일 볼게!', '나는 발표 때 맡을게. 아마도.', '미안, 알람을 못 들었어…'] };

/** 저장의 seed와 자리(학기, 몇 번째)로 고른다 */
const pick = (seed: number, semester: number, slot: number, count: number): number =>
  (Math.imul((seed ^ Math.imul(semester + 1, 0x9e3779b1) ^ Math.imul(slot + 1, 0x85ebca6b)) >>> 0, 0x2545f491) >>> 16) % count;

/** slot은 과목 index나 지금까지의 턴 수 */
export function companionOf(state: GameState, slot: number): number {
  return pick(state.seed, state.semester, slot, COMPANIONS.length);
}

/** 지난 학기의 팀 과목에서 함께한 횟수. 기록 순서로 학기를 알 수 없어 과목의 개설 학기를 쓴다 */
export function meetings(seed: number, history: CourseRecord[]): number[] {
  const count = COMPANIONS.map(() => 0);
  for (const { course } of history) {
    const c = COURSES[course];
    if (c.team) count[pick(seed, c.semester, course, COMPANIONS.length)]++;
  }
  return count;
}

export function buddyLine(state: GameState, slot: number): { name: string; line: string } {
  const who = companionOf(state, slot);
  const { name, first, again, senior } = COMPANIONS[who];
  const met = meetings(state.seed, state.history)[who];
  return { name, line: state.semester >= 4 && met ? senior : met ? again : first };
}

export function riderLine(state: GameState, slot: number): { name: string; line: string } {
  return { name: RIDER.name, line: RIDER.lines[pick(state.seed, state.semester, slot, RIDER.lines.length)] };
}

export function topCompanion(state: GameState): { name: string; times: number } | null {
  const count = meetings(state.seed, state.history);
  const times = Math.max(...count);
  return times ? { name: COMPANIONS[count.indexOf(times)].name, times } : null;
}
