// 이름 있는 가상의 동료(D129). 난수를 쓰지 않고 저장에 남는 값으로 정해, 같은 저장이면 같은 사람이 나온다.
import { assignmentCourse, choiceLog } from '../core';
import type { ClubId, GameState } from '../core/types';
import { COURSES } from '../data/courses';

interface Companion {
  name: string;
  intro: string; // 처음 나올 때의 한 줄 소개
  first: string; // 처음 함께할 때
  again: string; // 다시 만났을 때
  senior: string; // 3~4학년
  team: string; // 팀 프로젝트를 제안할 때
  study: string; // 스터디를 제안할 때
}

export const COMPANIONS: Companion[] = [
  { name: '윤슬', intro: '회의록을 도맡는 동기', first: '안녕, 회의록은 내가 쓸게!', again: '또 같은 팀이네? 이번에도 정리는 내가.', senior: '발표 자료 틀은 벌써 만들어 놨어.', team: '역할이랑 일정은 짜 놨어. 같이 만들자.', study: '오답만 모아 왔어. 같이 볼래?' },
  { name: '하람', intro: '느려도 끝까지 하는 동기', first: '나 코딩 느린데… 대신 끝까지 해.', again: '저번보다 빨라졌어. 진짜야!', senior: '이제 에러 로그는 나한테 가져와.', team: '나 혼자면 못 끝낼 것 같아. 같이 할래?', study: '난 느려서 남들 두 배로 봐야 해. 옆에 있어 줘.' },
  { name: '이랑', intro: '화면부터 그리는 동기', first: '일단 화면부터 그려 보면 어때?', again: '우리 손발 좀 맞는다?', senior: '졸업하고도 사이드 프로젝트 하자.', team: '머릿속에 화면은 다 있어. 코드가 필요해!', study: '그림으로 그려 가며 외우면 금방이야.' },
  { name: '가온', intro: '깃을 잘 다루는 동기', first: '깃 브랜치부터 나누고 시작하자.', again: '리뷰 남겼어. 커피는 네가 사.', senior: '면접에서 이 프로젝트 얘기 꼭 해.', team: '저장소는 만들어 놨어. 초대장 받아.', study: '문제 하나씩 맡아서 서로 설명하자.' },
  { name: '다솜', intro: '질문을 아끼지 않는 동기', first: '모르는 건 바로 물어보기, 약속!', again: '밤샘은 그만. 내일 학연산 공대에서 보자.', senior: '벌써 고학년이라니. 끝까지 가 보자.', team: '이런 거 있으면 좋겠다 싶은 적 없어? 만들자.', study: '모르는 거 다 적어 왔어. 열두 개야.' },
];
/** 무임승차 팀원도 이름이 있다. 수치는 코어가 정한다 */
const RIDER = { name: '태평', lines: ['아, 그거 오늘까지였어? 내일 볼게!', '나는 발표 때 맡을게. 아마도.', '미안, 알람을 못 들었어…'] };

/** 저장의 seed와 자리(학기, 몇 번째)로 고른다 */
const pick = (seed: number, semester: number, slot: number, count: number): number =>
  (Math.imul((seed ^ Math.imul(semester + 1, 0x9e3779b1) ^ Math.imul(slot + 1, 0x85ebca6b)) >>> 0, 0x2545f491) >>> 16) % count;

/** 팀 과목의 동료. 과목마다 정해져 있어 화면에 나온 사람과 meetings()가 센 사람이 같다 */
export const courseCompanion = (seed: number, course: number): number =>
  pick(seed, COURSES[course].semester, course, COMPANIONS.length);

/** 과목이 없는 만남(친구의 제안, 대외활동)의 자리. 행동해도 그 턴 동안 바뀌지 않는다 */
export const turnSlot = ({ phase }: GameState): number => 100 + (phase === 'turn1' ? 0 : phase === 'turn2' ? 1 : 2);

/** course가 있으면 그 과목의 동료, 없으면 이번 턴의 동료 */
export function companionOf(state: GameState, course: number | null = null): number {
  return course === null ? pick(state.seed, state.semester, turnSlot(state), COMPANIONS.length) : courseCompanion(state.seed, course);
}

/** 함께한 횟수: 지난 학기의 팀 과목과 받아들인 친구의 제안. 크게 벌이다 무너진 것은 빼고 */
export function meetings(state: GameState): number[] {
  const count = COMPANIONS.map(() => 0);
  for (const { course } of state.history) if (COURSES[course].team) count[courseCompanion(state.seed, course)]++;
  for (const { semester, slot, choices } of choiceLog(state)) {
    const offers = choices.filter((c) => c.type === 'acceptOffer' || (c.type === 'boldOffer' && c.success)).length;
    if (offers) count[pick(state.seed, semester, slot === 'turn1' ? 100 : 101, COMPANIONS.length)] += offers;
  }
  return count;
}

/** 소개를 이미 본 사람: 지난 팀 과목, 받아들인 제안, 이번 학기 첫 턴의 팀 과제. 그 밖의 만남은 상태로 알 수 없다 */
function seen(state: GameState, who: number): boolean {
  if (meetings(state)[who]) return true;
  const done = state.phase === 'turn2' && choiceLog(state).some((e) => e.semester === state.semester && e.slot === 'turn1'
    && e.choices.some((c) => c.type === 'assignment'));
  const course = done ? assignmentCourse({ ...state, phase: 'turn1' }) : null;
  return course !== null && COURSES[course].team === true && courseCompanion(state.seed, course) === who;
}

/** 처음 나오는 사람이면 한 줄 소개, 아니면 '' */
export const introOf = (state: GameState, who: number): string => (seen(state, who) ? '' : COMPANIONS[who].intro);

/** 소개는 확실한 만남에만 붙인다: 팀 과목의 과제와 친구의 제안(제안 화면에서). course가 없으면 소개 없음 */
export function buddyLine(state: GameState, course: number | null): { name: string; line: string; intro: string } {
  const who = companionOf(state, course);
  const { name, first, again, senior } = COMPANIONS[who];
  const met = seen(state, who);
  return { name, line: state.semester >= 4 && met ? senior : met ? again : first, intro: course === null ? '' : introOf(state, who) };
}

const CLUB_TALK = ['오늘 뒤풀이 갈 거지?', '이번 발표는 같이 준비하자.', '신입 왔대. 인사하러 가자.', '간식 사 왔어. 먹고 해.'];
/** 동아리 활동의 짧은 대사. 가끔(세 턴에 한 번쯤) 나오고 아니면 null */
export function clubLine(state: GameState, slot: number): string | null {
  const roll = pick(state.seed, state.semester, turnSlot(state) * 3 + slot, 3 * CLUB_TALK.length);
  return roll < CLUB_TALK.length ? `${COMPANIONS[companionOf(state)].name}: "${CLUB_TALK[roll]}"` : null;
}

export function riderLine(state: GameState, slot: number = turnSlot(state)): { name: string; line: string } {
  return { name: RIDER.name, line: RIDER.lines[pick(state.seed, state.semester, slot, RIDER.lines.length)] };
}

/** 크게 벌인 제안이 무너졌을 때. 잠수한 팀원의 말이 나온다(D159) */
export const boldFailLine = (state: GameState): string => {
  const { name, line } = riderLine(state);
  return `${name}: "${line}"`;
};

export function topCompanion(state: GameState): { name: string; times: number } | null {
  const count = meetings(state);
  const times = Math.max(...count);
  return times ? { name: COMPANIONS[count.indexOf(times)].name, times } : null;
}

/** 활동 횟수가 가장 많은 동아리 */
export function topClub(state: GameState): { club: ClubId; times: number } | null {
  const count = new Map<ClubId, number>();
  for (const { choices } of choiceLog(state)) {
    for (const c of choices) if (c.type === 'clubActivity') count.set(c.club, (count.get(c.club) ?? 0) + 1);
  }
  const top = [...count].sort((a, b) => b[1] - a[1])[0];
  return top ? { club: top[0], times: top[1] } : null;
}
