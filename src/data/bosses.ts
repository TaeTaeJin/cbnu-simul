import type { AbilityId, EventBossId, ExamId, ExamMode, RoundId, SolveStyle, SpecialId } from '../core/types';

/** 전략: 풀이 피해의 damage배 + 다음 풀이 boost배(족보가 있으면 cheatsheetBoost배) + 과목별 효과. 보스전당 1번 (D63, D82) */
export const PLAN = { damage: 0.6, boost: 1.5, cheatsheetBoost: 2 };
export const SPECIALS: Record<SpecialId, {
  name: string;
  help: string;
  bulletRate?: number; // 이번 회피의 탄 수 배율
  bulletSpeed?: number; // 이번 회피의 탄 속도 배율
  box?: number; // 이번 회피의 박스 배율
  preview?: true;
  boost?: number; // PLAN.boost 대신 쓰는 다음 풀이 배율
  replay?: true; // 직전 회피의 탄막을 그대로
  duration?: number; // 이번 회피의 시간 배율
  calm?: true;
  shield?: number; // 무효가 되는 피격 수
  skipDodge?: true; // 이번 턴의 회피 생략
  bonus?: { exp: 'teamwork' | 'project'; per: number }; // 경험만큼 추가 피해
}> = {
  debug: { name: '디버깅', help: '이번 탄막의 탄이 30% 줄어든다', bulletRate: 0.7 },
  weakness: { name: '진법 변환', help: '약점을 드러낸다. 족보가 없어도 다음 풀이 2배', boost: 2 },
  trace: { name: '손으로 추적', help: '이번 탄막의 다음 탄을 미리 본다', preview: true },
  forwarding: { name: '포워딩', help: '이번 탄막의 탄 속도 -20%', bulletSpeed: 0.8 },
  divide: { name: '분할 정복', help: '이번 탄막의 회피 박스 +25%', box: 1.25 },
  memo: { name: '메모이제이션', help: '직전 탄막이 그대로 다시 나온다. 2턴부터', replay: true },
  preempt: { name: '선점', help: '이번 회피 시간이 30% 짧아진다', duration: 0.7 },
  prune: { name: '가지치기', help: '이번 탄막의 탄이 절반이 된다', bulletRate: 0.5 },
  ask: { name: '질문하기', help: '약점을 드러낸다. 다음 풀이 2배', boost: 2 },
  normalize: { name: '정규화', help: '이번 탄막의 속도가 일정해진다', calm: true },
  sprint: { name: '스프린트', help: '다음 풀이를 두 번 쓴 만큼 넣는다', boost: 2 },
  earlyStop: { name: '조기 종료', help: '이번 회피를 건너뛴다', skipDodge: true },
  refactor: { name: '리팩터링', help: '이번 탄막이 늘어나지 않는다', calm: true },
  demo: { name: '데모', help: '협업 경험만큼 추가 피해', bonus: { exp: 'teamwork', per: 0.1 } },
  backup: { name: '백업 영상', help: '이번 회피의 첫 피격을 무효로 한다', shield: 1 },
  showcase: { name: '시연 성공', help: '프로젝트 경험만큼 추가 피해', bonus: { exp: 'project', per: 0.1 } },
};

export interface Boss {
  course: string; // COURSES의 id. 선택 보스는 ''
  exam: ExamId;
  event?: EventBossId; // 선택 보스 (D25)
  round?: RoundId; // 최종 전형 (D21, D22). 속도와 피해는 data/final.ts의 규모별 값
  ability?: AbilityId; // 선택·전형 보스만. 시험 보스는 과목의 능력치를 쓴다
  name: string;
  mode: ExamMode; // 시험 방식 (D148)
  pattern: string; // 탄막의 종류이자 보스 그림의 이름. 순서 문제(puzzles.ts)도 이 이름으로 찾는다
  patternName: string;
  weakness: string;
  speed: number; // px/s (03 §4)
  damage: number; // 피격 피해
  directions: [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3]; // 턴별 방향 단계 (D64)
  special: SpecialId;
  favors: SolveStyle; // 잘 먹히는 풀이 방식(D127)
  resists: SolveStyle; // 안 먹히는 풀이 방식
}

/** 시험 보스(D12, D17)와 선택 보스(D25). 3·4학년은 전공에 따라 갈린다. 뒤에만 추가한다. */
export const BOSSES: readonly Boss[] = [
  {
    course: 'applied_prog', exam: 'midterm', name: '응용컴퓨터프로그래밍', mode: 'order', pattern: 'semicolonRain',
    patternName: '세미콜론 비', weakness: '빠진 세미콜론', speed: 85, damage: 5, directions: [1, 1, 2], special: 'debug', favors: 'solve', resists: 'rush',
  },
  {
    course: 'computer_systems', exam: 'final', name: '컴퓨터시스템개론', mode: 'dodge', pattern: 'bitStream',
    patternName: '0과 1 스트림', weakness: '2의 보수', speed: 90, damage: 5, directions: [1, 1, 2], special: 'weakness', favors: 'check', resists: 'solve',
  },
  {
    course: 'data_structures', exam: 'midterm', name: '자료구조', mode: 'dodge', pattern: 'stackQueue',
    patternName: '스택 낙하와 큐 행렬', weakness: '넣고 빼는 순서', speed: 100, damage: 6, directions: [1, 2, 2],
    special: 'trace', favors: 'rush', resists: 'check',
  },
  {
    course: 'computer_arch', exam: 'final', name: '컴퓨터구조', mode: 'timing', pattern: 'pipeline',
    patternName: '파이프라인 5열', weakness: '데이터 해저드', speed: 105, damage: 6, directions: [1, 2, 2],
    special: 'forwarding', favors: 'solve', resists: 'check',
  },
  {
    course: 'algorithms', exam: 'midterm', name: '알고리즘 1페이즈', mode: 'order', pattern: 'sortBars',
    patternName: '정렬 막대', weakness: '최악의 입력', speed: 115, damage: 6, directions: [1, 2, 3], special: 'divide', favors: 'rush', resists: 'solve',
  },
  {
    course: 'algorithms', exam: 'final', name: '알고리즘 2페이즈', mode: 'dodge', pattern: 'graphSearch',
    patternName: '그래프 탐색 추적탄', weakness: '방문 표시', speed: 125, damage: 6, directions: [1, 2, 3], special: 'memo', favors: 'check', resists: 'rush',
  },
  {
    course: 'operating_systems', exam: 'midterm', name: '운영체제', mode: 'timing', pattern: 'deadlockWalls',
    patternName: '교착 상태 벽', weakness: '순환 대기', speed: 120, damage: 6, directions: [2, 3, 3], special: 'preempt', favors: 'solve', resists: 'rush',
  },
  {
    course: 'artificial_intelligence', exam: 'final', name: '인공지능', mode: 'dodge', pattern: 'searchTree',
    patternName: '탐색 트리 분기', weakness: '지역 최적해', speed: 125, damage: 6, directions: [2, 3, 3], special: 'prune', favors: 'check', resists: 'solve',
  },
  {
    course: 'system_analysis', exam: 'final', name: '시스템분석및설계', mode: 'order', pattern: 'changingArrows',
    patternName: '요구사항 변경 화살', weakness: '모호한 요구사항', speed: 120, damage: 6, directions: [2, 3, 3], special: 'ask', favors: 'rush', resists: 'check',
  },
  {
    course: 'machine_learning', exam: 'midterm', name: '머신러닝 1', mode: 'timing', pattern: 'gradientWaves',
    patternName: '경사 하강 파도', weakness: '학습률', speed: 125, damage: 6, directions: [2, 3, 3], special: 'normalize', favors: 'solve', resists: 'check',
  },
  {
    course: 'software_engineering', exam: 'midterm', name: '소프트웨어공학 1', mode: 'order', pattern: 'milestoneWalls',
    patternName: '마일스톤 벽', weakness: '무리한 일정', speed: 120, damage: 6, directions: [2, 3, 3], special: 'sprint', favors: 'rush', resists: 'solve',
  },
  {
    course: 'machine_learning', exam: 'final', name: '머신러닝 2', mode: 'dodge', pattern: 'overfitSpiral',
    patternName: '과적합 나선', weakness: '검증 데이터', speed: 130, damage: 6, directions: [2, 3, 3], special: 'earlyStop', favors: 'check', resists: 'rush',
  },
  {
    course: 'software_engineering', exam: 'final', name: '소프트웨어공학 2', mode: 'dodge', pattern: 'bugSwarm',
    patternName: '버그 증식', weakness: '회귀 버그', speed: 130, damage: 6, directions: [2, 3, 3], special: 'refactor', favors: 'solve', resists: 'rush',
  },
  {
    course: 'capstone_1', exam: 'midterm', name: '캡스톤Ⅰ 중간발표', mode: 'timing', pattern: 'questionVolley',
    patternName: '질문 공세', weakness: '준비 안 한 질문', speed: 125, damage: 6, directions: [3, 3, 3], special: 'demo', favors: 'check', resists: 'solve',
  },
  {
    course: 'capstone_1', exam: 'final', name: '캡스톤Ⅰ 최종발표', mode: 'dodge', pattern: 'questionBarrage',
    patternName: '질문 연타', weakness: '꼬리 질문', speed: 130, damage: 6, directions: [3, 3, 3], special: 'demo', favors: 'rush', resists: 'check',
  },
  {
    course: 'capstone_2', exam: 'midterm', name: '캡스톤Ⅱ 시연', mode: 'order', pattern: 'errorFall',
    patternName: '화면 오류 낙하', weakness: '시연 직전의 수정', speed: 135, damage: 6, directions: [3, 3, 3], special: 'backup', favors: 'solve', resists: 'check',
  },
  {
    course: 'capstone_2', exam: 'final', name: '졸업작품전시회', mode: 'timing', pattern: 'audienceWaves',
    patternName: '관람객 파도', weakness: '한 줄 설명', speed: 140, damage: 6, directions: [3, 3, 3], special: 'showcase', favors: 'rush', resists: 'solve',
  },
  {
    course: '', exam: 'final', event: 'hackathon', ability: 'ps', name: '해커톤', mode: 'timing', pattern: 'hackathonRush',
    patternName: '마감 직전', weakness: '범위 줄이기', speed: 90, damage: 6, directions: [1, 2, 2], special: 'debug', favors: 'check', resists: 'rush',
  },
  {
    course: '', exam: 'final', event: 'contest', ability: 'cre', name: '공모전', mode: 'order', pattern: 'contestBoard',
    patternName: '심사 게시판', weakness: '한 장 요약', speed: 90, damage: 6, directions: [1, 2, 2], special: 'divide', favors: 'solve', resists: 'rush',
  },
  {
    course: '', exam: 'final', round: 'coding', ability: 'ps', name: '코딩테스트', mode: 'order', pattern: 'codingTest',
    patternName: '시간 제한', weakness: '예외 입력', speed: 105, damage: 6, directions: [3, 3, 3], special: 'trace', favors: 'check', resists: 'solve',
  },
  {
    course: '', exam: 'final', round: 'technical', ability: 'ps', name: '기술면접', mode: 'dodge', pattern: 'technicalInterview',
    patternName: '꼬리 질문', weakness: '모르는 것을 아는 척', speed: 105, damage: 6, directions: [3, 3, 3], special: 'divide', favors: 'rush', resists: 'check',
  },
  {
    course: '', exam: 'final', round: 'personality', ability: 'com', name: '인성면접', mode: 'timing', pattern: 'personalityInterview',
    patternName: '압박 질문', weakness: '외운 답', speed: 105, damage: 6, directions: [3, 3, 3], special: 'ask', favors: 'solve', resists: 'check',
  },
  {
    course: '', exam: 'final', round: 'oral', ability: 'log', name: '전공구술', mode: 'dodge', pattern: 'oralExam',
    patternName: '칠판 앞', weakness: '기초 정의', speed: 105, damage: 6, directions: [3, 3, 3], special: 'weakness', favors: 'rush', resists: 'solve',
  },
  {
    course: '', exam: 'final', round: 'interview', ability: 'com', name: '면접', mode: 'timing', pattern: 'labInterview',
    patternName: '지원 동기', weakness: '논문 한 편', speed: 105, damage: 6, directions: [3, 3, 3], special: 'ask', favors: 'check', resists: 'rush',
  },
];

/** 1-1 모의시험(D101). boss의 패턴과 그림을 쓰고 탄은 느리다. course는 COURSES의 id */
export const PRACTICE = { name: '모의시험', boss: 0, course: 'basic_prog', turns: 1, speed: 65 };

