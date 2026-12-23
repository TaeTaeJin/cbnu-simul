import type { MethodId } from '../core/types';

/** 공부법 (D111). 순서는 저장에 쓰인다. 뒤에만 추가한다. boss: 보스전에서 듣는 것 */
export const METHODS: Record<MethodId, { name: string; help: string; boss?: true; value: number }> = {
  errorNote: { name: '오답 노트', help: '보스전에서 맞을 때마다 다음 풀이 +6%', boss: true, value: 0.06 },
  questionKing: { name: '질문왕', help: '보스전에서 전략을 2번 쓴다', boss: true, value: 2 },
  modelAnswer: { name: '모범 답안', help: '정답 조각 상한 +1', boss: true, value: 1 },
  strongHeart: { name: '강심장', help: '보스전 시작 멘탈 +15', boss: true, value: 15 },
  caffeineBody: { name: '카페인 체질', help: '카페인의 피로가 절반', value: 0.5 },
  earlyBird: { name: '새벽형', help: '턴이 끝날 때 피로 회복 +5', value: 5 },
  nightOwl: { name: '올빼미', help: '턴 AP +1, 턴이 끝날 때 멘탈 -4', value: 4 },
  summarizer: { name: '백지 복습', help: '짧은 복습의 준비도 +6', value: 6 },
  teamLeader: { name: '조장 체질', help: '팀 프로젝트와 동아리 활동의 경험 +20%', value: 0.2 },
  promptSmith: { name: '프롬프트 장인', help: '과제를 AI에 맡겨도 시험 준비도 벌점이 절반', value: 0.5 },
  lastMinute: { name: '벼락치기', help: '피로 50 이상이면 시험 준비도 +8', boss: true, value: 8 },
  frugal: { name: '알뜰족', help: '턴마다 용돈 +8', value: 8 },
  walker: { name: '산책 습관', help: '휴식과 운동의 멘탈 +6', value: 6 },
  checker: { name: '검산 습관', help: '마지막 조각의 검산 피해가 두 배', boss: true, value: 2 },
  deepFocus: { name: '몰입', help: '집중 공부의 준비도 +8', value: 8 },
  sharpSolver: { name: '속독', help: '보스전 풀이 피해 +6%', boss: true, value: 0.06 },
  // 규칙을 바꾸는 카드(D128)
  graze: { name: '스치기', help: '탄막은 스치면 조각이 차고, 타이밍은 살짝 빗나가도 안 깎인다', boss: true, value: 1 },
  eraser: { name: '지우개', help: '탄막은 조각을 먹으면 탄이 지워지고, 순서는 한 번 틀려도 된다', boss: true, value: 1 },
  bigDesk: { name: '넓은 책상', help: '보스전의 회피 칸·타이밍 칸·제한 시간 +20%', boss: true, value: 1.2 },
  secondWind: { name: '기사회생', help: '보스전마다 한 번, 멘탈이 0이 될 때 10으로 버틴다', boss: true, value: 10 },
};
