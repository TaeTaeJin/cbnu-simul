// 행동 하나를 화면에서 고르려면 어떤 버튼을 차례로 눌러야 하는가.
// 새 행동이나 화면을 만들면 여기에 추가한다. 빠지면 점검이 "버튼 경로 없음"으로 실패한다.
const MODE = { direct: '직접', assist: 'AI 보조', delegate: '전적 위임' };
const NEXT = {
  create: '입학하기', clubFair: '박람회 나가기', semesterStart: '동아리 유지', register: '신청 완료', turn1: '턴 마치기',
  turn2: '턴 마치기', midterm: '계속', final: '계속', grades: '방학으로', seasonal: '계속',
};
/** Campus에서 하위 메뉴를 여는 버튼 */
export const SUBMENUS = ['공부', '도서관', '동아리방', '짧은 복습', '개발·프로젝트', '개발 공부', '개인 프로젝트', '팀 프로젝트', '동아리', '과제', '알바', '휴식·운동', '친구의 제안', '무난하게', '크게 벌이기', '턴 마치기', '상점', '유료 강의'];
/** Campus의 작은 단추와 단축키. 메뉴 번호가 없다 */
export const QUICK = { 상점: 'KeyS', 도움말: 'KeyH', 가방: 'KeyB' };
/** 보스전에서 하위 메뉴를 여는 버튼 */
export const BATTLE_SUBMENUS = ['백지 제출', '발표 포기', '기권', '면접 포기'];
/** 학기 시작에서 동아리 목록을 여는 버튼. 목록에서는 돌아가지 않고 BROWSE_NEXT로 나간다. */
export const BROWSE = ['동아리 바꾸기', '둘러보기'];
export const BROWSE_NEXT = '수강신청하러 가기';
/** 규칙 엔진의 행동이 아닌 버튼 */
export const NOT_ACTIONS = ['돌아가기', '다시 뽑기', '도움말', '선택 기록', '전체 화면', '효과 끄기', '효과 켜기', '보스전 안내', '안내 다시 보기', '소리', '도감', '크레딧', '4년의 회고', '지난번처럼 R'];

/** 최종 전형에서 넘어가는 버튼: 서류 결과는 "계속", 전형 앞은 "{전형} 시작" */
const finalNext = ({ finalRun: { step, lab, round } }, ROUND_NAMES, JOB_ROUNDS) =>
  (step === 'ready' ? `${ROUND_NAMES[lab ? ['oral', 'interview'][round] : JOB_ROUNDS[round].round]} 시작` : '계속');

export function buttonPath({ names, COURSES, SHOP, METHODS, TRAITS, ACTIVITIES, BOSSES, EVENTS, guide, LABS, ROUND_NAMES, JOB_ROUNDS, assignmentCourse }, a, s) {
  const job = names.JOB[a.job];
  const course = COURSES[a.course]?.name;
  // Campus의 버튼은 띄어쓰기 없는 긴 과목명을 줄여 쓴다(scenes/campus.ts의 buttonName)
  const tone = s.battle && guide.TONE[guide.toneOf(BOSSES[s.battle.boss])]; // 보스마다 말투가 다르다(D130)
  const short = course && names.shortName(course);
  // 학기 시작은 유지할지 바꿀지 먼저 묻는다(D77)
  const joined = s.clubs.dept || s.clubs.central;
  const browse = s.phase === 'semesterStart' ? [joined ? BROWSE[0] : BROWSE[1]] : [];
  const paths = {
    next: () => (s.phase.startsWith('turn') && s.half === 2 && assignmentCourse(s) !== null && !s.assignmentDone
      ? ['턴 마치기', '안 내고 마치기']
      : [s.phase === 'semesterStart' && !joined ? '가입 안 함' : s.phase === 'finalBoss' ? finalNext(s, ROUND_NAMES, JOB_ROUNDS) : s.phase === 'grades' && s.semester === 7 ? '졸업 판정' : NEXT[s.phase]]),
    chooseTrack: () => [a.track === 'ai' ? '인공지능 전공' : '소프트웨어 전공'],
    setCareer: () => {
      const label = a.career === 'grad' ? '대학원' : '취업';
      if (s.semester === 5) return ['취업 준비 시작']; // 상반기 공채 준비(D152)
      return s.career === null ? [label] : [...(s.phase === 'turn1' ? ['도움말'] : []), `진로를 ${label}(으)로`];
    },
    pickMethod: () => [METHODS[a.method].name],
    joinActivity: () => [`공고: ${ACTIVITIES[a.activity].name}`],
    setTrait: () => ['입학 특성', TRAITS[a.trait].name],
    setGender: () => [a.gender === 'f' ? '여자' : '남자'],
    vacation: () => [names.VACATION_NAME[a.card]],
    focusStudy: () => ['공부', names.PLACE_NAME[a.place], short],
    studyAll: () => ['공부', names.PLACE_NAME[a.place], '전 과목 공부'],
    review: () => ['공부', '짧은 복습', short],
    devStudy: () => ['개발·프로젝트', '개발 공부', job],
    project: () => ['개발·프로젝트', '개인 프로젝트', job],
    teamProject: () => ['개발·프로젝트', '팀 프로젝트', job],
    clubActivity: () => ['동아리', names.CLUB[s.clubs[a.slot]]],
    rest: () => ['휴식·운동', '휴식'],
    leisure: () => ['휴식·운동', '여가'],
    exercise: () => ['휴식·운동', '운동'],
    work: () => ['알바', names.WORK_NAME[a.work]],
    caffeine: () => ['카페인'],
    buy: () => ['상점', SHOP[a.item].name, ...(a.job ? [job] : [])],
    battle: () => ({ solve: [tone.styles.solve], rush: [tone.styles.rush], check: [tone.styles.check], plan: ['전략'], giveUp: [tone.quit, `${tone.quit} 확정`] })[a.command],
    event: () => [EVENTS.find((e) => e.id === s.event).choices[a.choice].label],
    skipPractice: () => ['모의시험 건너뛰기'],
    acceptHire: () => ['입사하기'],
    skipRecruit: () => [s.finalRun.step === 'hired' ? '사양하기' : '이번에는 넘기기'],
    assignment: () => ['과제', MODE[a.mode]],
    acceptOffer: () => ['친구의 제안', a.bold ? '크게 벌이기' : '무난하게', job ?? short],
    acceptSpecial: () => [names.ENDING_NAME?.[a.ending] ?? { founder: '창업', professor: '교수님의 러브콜', clubLegend: '동아리의 전설' }[a.ending]],
    declineSpecial: () => ['사양하고'],
    applyJob: () => [job, { startup: '스타트업', mid: '중견기업', big: '대기업' }[a.size]],
    applyGrad: () => [LABS[a.lab].name],
    declineOffer: () => ['친구의 제안', '거절하기'],
    toggleElective: () => [course],
    joinClub: () => [...browse, names.CLUB[a.club]],
    leaveClub: () => [...browse, names.CLUB[s.clubs[a.slot]]],
  };
  const path = paths[a.type]?.();
  if (!path || path.some((label) => !label)) throw new Error(`버튼 경로 없음: ${JSON.stringify(a)} (${s.phase}). tests/e2e/ui.mjs에 추가하세요`);
  return path;
}

/** 버튼 첫 줄이 label인가. "휴식 2AP", "AI (누르면 탈퇴)"나 "풀이: 약 20"처럼 뒤에 붙는 설명은 허용한다. */
export function matches(text, label) {
  const line = text.split('\n')[0];
  return line === label || (line.startsWith(label) && /^[ (:]/.test(line.slice(label.length)));
}
export const actionKey = (a) => Object.values(a).join(':');
