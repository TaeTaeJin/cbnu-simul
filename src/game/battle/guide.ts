// 보스전 조작 안내. 첫 보스전 전에는 세 줄만, 나머지는 그 상황에서나 도움말에서 보여 준다.
import type { SpecialId } from '../../core/types';
import { BATTLE } from '../../data/balance';

export const BOSS_GUIDE = [
  '1. 풀이·전략을 고르면 보스 HP가 깎입니다.',
  '2. 소지품은 HP를 깎지 않고 턴도 쓰지 않습니다.',
  `3. 풀이나 전략 뒤 ${BATTLE.dodgeMs / 1000}초 동안 방향키/WASD로 피합니다.`,
  '4. 흰 점(연필촉)만 맞습니다. 맞으면 멘탈이 깎입니다.',
  '5. 빨간 화살표는 곧 탄이 오는 방향입니다.',
  '6. 파란 정답 조각은 다음 풀이를 강화합니다.',
  '7. 마지막 회피의 조각은 보스 HP를 바로 깎습니다.',
  `8. ${BATTLE.turns}턴 안에 깎은 HP가 시험 점수입니다.`,
];

export const BOSS_START = [
  '1. 풀이를 고르면 보스 HP가 깎이고, 이어서 방향키/WASD로 탄을 피합니다.',
  '2. 연필의 흰 점만 맞습니다. 시험에서는 맞으면 멘탈이 깎입니다.',
  `3. 파란 정답 조각은 다음 풀이를 강화합니다. 시험은 ${BATTLE.turns}턴이고 깎은 HP가 점수입니다.`,
];

export const DODGE_HINT = '빨간 화살표 쪽에서 탄이 옵니다';

/** 풀이 방식(D110)의 설명. 수치는 data의 STYLES에서 온다. */
export const STYLE_NAME = { solve: '풀이', rush: '몰아 풀기', check: '검토' } as const;

/** 보스전의 말투(D130, D139). 발표, 대회, 면접은 시험 말투를 쓰지 않는다 */
export const TONE = {
  exam: { paper: '답안지', ask: '문제를 어떻게 풀까?', quit: '백지 제출', quitAsk: '정말 백지를 낼까요?', timeUp: '시험 시간이 끝났다.', down: '멘탈이 바닥나 답안을 멈췄다.', cleared: '문제를 모두 풀었다!', styles: STYLE_NAME },
  talk: { paper: '노트', ask: '어떻게 발표할까?', quit: '발표 포기', quitAsk: '정말 발표를 포기할까요?', timeUp: '발표 시간이 끝났다.', down: '멘탈이 바닥나 발표를 멈췄다.', cleared: '질문에 모두 답했다!', styles: { solve: '차근차근 설명', rush: '밀어붙이기', check: '되짚기' } },
  contest: { paper: '작업 노트', ask: '어떻게 승부할까?', quit: '기권', quitAsk: '정말 기권할까요?', timeUp: '대회 시간이 끝났다.', down: '멘탈이 바닥나 작업을 멈췄다.', cleared: '완벽하게 해냈다!', styles: { solve: '정석으로', rush: '밤새 몰기', check: '점검하기' } },
  interview: { paper: '노트', ask: '어떻게 답할까?', quit: '면접 포기', quitAsk: '정말 면접을 포기할까요?', timeUp: '면접 시간이 끝났다.', down: '멘탈이 바닥나 말을 잇지 못했다.', cleared: '모든 질문에 답했다!', styles: { solve: '차분히 답하기', rush: '몰아붙이기', check: '되짚기' } },
};

export function toneOf({ course, event, round }: { course: string; event?: string; round?: string }): keyof typeof TONE {
  if (event) return 'contest';
  if (round) return round === 'coding' ? 'exam' : 'interview';
  return course.startsWith('capstone') ? 'talk' : 'exam';
}

/** 전략 버튼에 적는 짧은 효과 */
export const PLAN_SHORT: Record<SpecialId, string> = {
  debug: '탄 30% 감소', weakness: '다음 풀이 2배', trace: '다음 탄 미리 보기', forwarding: '탄 속도 -20%', divide: '회피 칸 +25%',
  memo: '직전 탄막 반복', preempt: '회피 30% 단축', prune: '탄 절반', ask: '다음 풀이 2배', normalize: '속도 일정',
  sprint: '다음 풀이 2배', earlyStop: '회피 생략', refactor: '탄 안 늘어남', demo: '협업만큼 추가', backup: '첫 피격 무효', showcase: '프로젝트만큼 추가',
};
