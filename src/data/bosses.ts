import type { ExamId, SpecialId } from '../core/types';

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
}> = {
  debug: { name: '디버깅', help: '이번 탄막의 탄이 30% 줄어든다', bulletRate: 0.7 },
  weakness: { name: '진법 변환', help: '약점을 드러낸다. 족보가 없어도 다음 풀이 2배', boost: 2 },
  trace: { name: '손으로 추적', help: '이번 탄막의 다음 탄을 미리 본다', preview: true },
  forwarding: { name: '포워딩', help: '이번 탄막의 탄 속도 -20%', bulletSpeed: 0.8 },
  divide: { name: '분할 정복', help: '이번 탄막의 회피 박스 +25%', box: 1.25 },
  memo: { name: '메모이제이션', help: '직전 탄막이 그대로 다시 나온다. 2턴부터', replay: true },
};

export interface Boss {
  course: string; // COURSES의 id
  exam: ExamId;
  name: string;
  pattern: string;
  patternName: string;
  weakness: string;
  speed: number; // px/s (03 §4)
  damage: number; // 피격 피해
  directions: [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3]; // 턴별 방향 단계 (D64)
  special: SpecialId;
}

/** 1-2~2-2의 보스 6개(D12). 3~4학년은 M4. */
export const BOSSES: readonly Boss[] = [
  {
    course: 'applied_prog', exam: 'midterm', name: '응용컴퓨터프로그래밍', pattern: 'semicolonRain',
    patternName: '세미콜론 비', weakness: '빠진 세미콜론', speed: 85, damage: 5, directions: [1, 1, 2], special: 'debug',
  },
  {
    course: 'computer_systems', exam: 'final', name: '컴퓨터시스템개론', pattern: 'bitStream',
    patternName: '0과 1 스트림', weakness: '2의 보수', speed: 90, damage: 5, directions: [1, 1, 2], special: 'weakness',
  },
  {
    course: 'data_structures', exam: 'midterm', name: '자료구조', pattern: 'stackQueue',
    patternName: '스택 낙하와 큐 행렬', weakness: '넣고 빼는 순서', speed: 100, damage: 6, directions: [1, 2, 2],
    special: 'trace',
  },
  {
    course: 'computer_arch', exam: 'final', name: '컴퓨터구조', pattern: 'pipeline',
    patternName: '파이프라인 5열', weakness: '데이터 해저드', speed: 105, damage: 6, directions: [1, 2, 2],
    special: 'forwarding',
  },
  {
    course: 'algorithms', exam: 'midterm', name: '알고리즘 1페이즈', pattern: 'sortBars',
    patternName: '정렬 막대', weakness: '최악의 입력', speed: 115, damage: 6, directions: [1, 2, 3], special: 'divide',
  },
  {
    course: 'algorithms', exam: 'final', name: '알고리즘 2페이즈', pattern: 'graphSearch',
    patternName: '그래프 탐색 추적탄', weakness: '방문 표시', speed: 125, damage: 6, directions: [1, 2, 3], special: 'memo',
  },
];

/** 1-1 모의시험(D101). boss의 패턴과 그림을 쓰고 탄은 느리다. course는 COURSES의 id */
export const PRACTICE = { name: '모의시험', boss: 0, course: 'basic_prog', turns: 1, speed: 65 };

