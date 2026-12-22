// 행동 하나를 화면에서 고르려면 어떤 버튼을 차례로 눌러야 하는가.
// 새 행동이나 화면을 만들면 여기에 추가한다. 빠지면 점검이 "버튼 경로 없음"으로 실패한다.
const MODE = { direct: '직접', assist: 'AI 보조', delegate: '전적 위임' };
const NEXT = {
  create: '입학하기', clubFair: '박람회 나가기', semesterStart: '수강신청하러 가기', register: '신청 완료', turn1: '턴 마치기',
  turn2: '턴 마치기', midterm: '계속', final: '계속', grades: '방학으로', vacation: '새 학기 시작',
};
/** Campus에서 하위 메뉴를 여는 버튼 */
export const SUBMENUS = ['공부', '도서관', '동아리방', '개발·프로젝트', '개발 공부', '개인 프로젝트', '팀 프로젝트', '동아리', '과제', '알바', '휴식·운동', '★ 친구의 제안'];
/** 규칙 엔진의 행동이 아닌 버튼 */
export const NOT_ACTIONS = ['돌아가기', '다시 뽑기'];

export function buttonPath({ names, COURSES }, a, s) {
  const job = names.JOB[a.job];
  const course = COURSES[a.course]?.name;
  // Campus의 버튼은 띄어쓰기 없는 긴 과목명을 줄여 쓴다(scenes/campus.ts의 buttonName)
  const short = course && (course.includes(' ') ? course : names.shortName(course));
  const paths = {
    next: () => [NEXT[s.phase]],
    focusStudy: () => ['공부', names.PLACE_NAME[a.place], short],
    studyAll: () => ['공부', names.PLACE_NAME[a.place], '전 과목 공부'],
    devStudy: () => ['개발·프로젝트', '개발 공부', job],
    project: () => ['개발·프로젝트', '개인 프로젝트', job],
    teamProject: () => ['개발·프로젝트', '팀 프로젝트', job],
    clubActivity: () => ['동아리', names.CLUB[s.clubs[a.slot]]],
    rest: () => ['휴식·운동', '휴식'],
    leisure: () => ['휴식·운동', '여가'],
    exercise: () => ['휴식·운동', '운동'],
    work: () => ['알바', names.WORK_NAME[a.work]],
    caffeine: () => ['카페인'],
    assignment: () => ['과제', MODE[a.mode]],
    acceptOffer: () => ['★ 친구의 제안', job ?? short],
    declineOffer: () => ['★ 친구의 제안', '거절하기'],
    toggleElective: () => [course],
    joinClub: () => [names.CLUB[a.club]],
    leaveClub: () => [names.CLUB[s.clubs[a.slot]]],
  };
  const path = paths[a.type]?.();
  if (!path || path.some((label) => !label)) throw new Error(`버튼 경로 없음: ${JSON.stringify(a)} (${s.phase}). tests/e2e/ui.mjs에 추가하세요`);
  return path;
}

/** 버튼 첫 줄이 label인가. "휴식 2AP", "AI (누르면 탈퇴)"처럼 뒤에 붙는 설명은 허용한다. */
export function matches(text, label) {
  const line = text.split('\n')[0];
  return line === label || (line.startsWith(label) && /^[ (]/.test(line.slice(label.length)));
}
export const actionKey = (a) => Object.values(a).join(':');
