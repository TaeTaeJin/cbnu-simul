import type { FamilyId, MethodId } from '../core/types';

/** 공부법 (D111). 순서는 저장에 쓰인다. 뒤에만 추가한다. boss: 보스전에서 듣는 것 */
export const METHODS: Record<MethodId, { name: string; family: FamilyId; help: string; boss?: true; value: number }> = {
  errorNote: { name: '오답 노트', family: 'study', help: '보스전에서 맞을 때마다 다음 풀이 +2.5%', boss: true, value: 0.025 },
  questionKing: { name: '질문왕', family: 'people', help: '보스전에서 전략을 2번 쓴다. 이어 쓰면 다음 풀이 배율 +0.3', boss: true, value: 2 },
  modelAnswer: { name: '모범 답안', family: 'field', help: '정답 조각 상한 +1', boss: true, value: 1 },
  strongHeart: { name: '강심장', family: 'people', help: '보스전 시작 멘탈 +25', boss: true, value: 25 },
  caffeineBody: { name: '카페인 체질', family: 'night', help: '카페인의 피로가 30%로', value: 0.3 },
  earlyBird: { name: '새벽형', family: 'night', help: '턴이 끝날 때 피로 회복 +5', value: 5 },
  nightOwl: { name: '올빼미', family: 'night', help: '턴 AP +1, 턴이 끝날 때 멘탈 -4', value: 4 },
  summarizer: { name: '백지 복습', family: 'study', help: '짧은 복습의 준비도 +6', value: 6 },
  teamLeader: { name: '조장 체질', family: 'people', help: '팀 프로젝트와 동아리 활동의 경험 +20%', value: 0.2 },
  promptSmith: { name: '프롬프트 장인', family: 'field', help: '과제를 AI에 맡겨도 시험 준비도 벌점이 5분의 1', value: 0.2 },
  lastMinute: { name: '벼락치기', family: 'night', help: '피로 50 이상이면 시험 준비도 +10', boss: true, value: 10 },
  frugal: { name: '알뜰족', family: 'people', help: '턴마다 용돈 +8', value: 8 },
  walker: { name: '산책 습관', family: 'people', help: '휴식과 운동의 멘탈 +6', value: 6 },
  checker: { name: '검산 습관', family: 'study', help: '마지막 조각의 검산 피해 1.3배', boss: true, value: 1.3 },
  deepFocus: { name: '몰입', family: 'study', help: '집중 공부의 준비도 +8', value: 8 },
  sharpSolver: { name: '속독', family: 'field', help: '보스전 풀이 피해 +5%', boss: true, value: 0.05 },
  // 규칙을 바꾸는 카드(D128)
  graze: { name: '스치기', family: 'field', help: '탄막은 스치면 조각이 차고, 타이밍은 살짝 빗나가도 안 깎인다', boss: true, value: 1 },
  eraser: { name: '지우개', family: 'field', help: '탄막은 조각을 먹으면 탄이 지워지고, 순서는 한 번 틀려도 된다', boss: true, value: 1 },
  bigDesk: { name: '넓은 책상', family: 'study', help: '보스전의 회피 칸·타이밍 칸·제한 시간 +20%', boss: true, value: 1.2 },
  secondWind: { name: '기사회생', family: 'night', help: '보스전마다 한 번, 멘탈이 0이 될 때 25로 버틴다', boss: true, value: 25 },
};

/** 같은 계열이 2개, 3개일 때의 보너스 (D160). 3개면 2개의 것 대신 받는다 */
export const FAMILIES: Record<FamilyId, { name: string; two: string; three: string }> = {
  night: { name: '밤샘', two: '턴 AP +1', three: '턴 AP +2, 피로 50 이상이면 시험 준비도 +6' },
  study: { name: '학구', two: '집중 공부의 준비도 +3', three: '집중 공부의 준비도 +3, 높은 준비도도 덜 느려짐' },
  people: { name: '사람', two: '제안을 크게 벌일 때 성공 +10%p', three: '제안 성공 +20%p, 팀 프로젝트와 동아리 AP -1' },
  field: { name: '실전', two: '보스전 첫 풀이 피해 +6%', three: '보스전 첫 풀이 피해 +15%' },
};
/** [2개, 3개 이상]의 수치 */
export const FAMILY_VALUE = {
  crunch: [0, 6], // 밤샘: 시험 준비도
  nightAp: [1, 2],
  focus: [3, 3], // 학구: 집중 공부의 준비도
  soft: [0, 0.2], // 학구: 문턱을 넘은 뒤의 비율 가산
  bold: [0.1, 0.2], // 사람: 크게 벌이기의 성공 확률
  teamAp: [0, 1],
  opener: [0.06, 0.15], // 실전: 첫 풀이의 피해
} as const;
