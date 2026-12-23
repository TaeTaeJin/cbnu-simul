// 보스전 조작 안내. 첫 보스전 전에는 세 줄만, 나머지는 그 상황에서나 도움말에서 보여 준다.
import type { ExamMode, SolveStyle, SpecialId } from '../../core/types';
import { BATTLE, ORDER, STYLES } from '../../data/balance';
import { PLAN, SPECIALS } from '../../data/bosses';

export const BOSS_GUIDE = [
  '1. 풀이·전략을 고르면 보스 HP가 깎입니다.',
  '2. 이어서 과목에 따라 셋 중 하나를 합니다. 맞히면 파란 정답 조각, 틀리면 멘탈 감소.',
  `   탄막: ${BATTLE.dodgeMs / 1000}초 동안 방향키/WASD로 피하며 조각 모으기. 흰 점(연필촉)만 맞습니다.`,
  '   타이밍: 막대가 파란 칸에 올 때 Space나 클릭. 다섯 번.',
  `   순서: 섞인 ${ORDER.lines}줄을 맞는 순서대로 숫자키나 클릭.`,
  '3. 정답 조각은 다음 풀이를 강화합니다. 마지막 턴의 조각은 보스 HP를 바로 깎습니다.',
  '4. 멘탈이 0이 되면 시험이 거기서 끝납니다.',
  `5. ${BATTLE.turns}턴 안에 깎은 HP가 시험 점수입니다.`,
  '6. 잘 먹히는 풀이 방식은 판마다 다릅니다. 보스의 한마디가 힌트이고, 족보가 있으면 다 보입니다.',
  '   3학년부터는 같은 방식을 이어 쓰면 간파되어 피해가 줄어듭니다.',
];

/** 시험 방식을 처음 만날 때 한 번 보여 주는 안내(D148) */
export const BOSS_START: Record<ExamMode, { title: string; lines: string[] }> = {
  dodge: { title: '탄막 시험', lines: [
    '1. 풀이를 고르면 보스 HP가 깎이고, 이어서 방향키/WASD로 탄을 피합니다.',
    '2. 연필의 흰 점만 맞습니다. 맞으면 멘탈이 깎이고, 0이 되면 시험이 끝납니다.',
    `3. 파란 정답 조각을 ${BATTLE.shard.max}개 모으면 바로 끝나고, 다음 풀이가 강해집니다. 시험은 ${BATTLE.turns}턴이고 깎은 HP가 점수입니다.`,
  ] },
  timing: { title: '타이밍 시험', lines: [
    '1. 풀이를 고른 뒤, 막대가 파란 칸에 왔을 때 Space나 클릭으로 답합니다.',
    '2. 다섯 번 답합니다. 맞히면 정답 조각, 빗나가면 멘탈이 깎입니다. 맞힐수록 막대가 빨라집니다.',
    '3. 준비도가 높을수록 칸이 넓습니다. 정답 조각은 다음 풀이를 강화합니다.',
  ] },
  order: { title: '순서 맞추기 시험', lines: [
    `1. 풀이를 고른 뒤, 섞인 ${ORDER.lines}줄을 맞는 순서대로 고릅니다. 숫자키나 클릭.`,
    '2. 한 번에 맞힌 줄마다 정답 조각, 틀리면 멘탈이 깎이고 잠깐 쉽니다.',
    '3. 준비도가 높을수록 시간이 깁니다. 정답 조각은 다음 풀이를 강화합니다.',
  ] },
};
export const MODE_NAME: Record<ExamMode, string> = { dodge: '탄막 피하기', timing: '타이밍 맞추기', order: '순서 맞추기' };
/** 하는 동안 왼쪽 아래에 적는 조작 */
export const MODE_KEYS: Record<ExamMode, string> = {
  dodge: '방향키/WASD · 파란 조각 모으기', timing: 'Space나 클릭 · 파란 칸에서', order: '숫자키 1~5나 클릭',
};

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

const percent = (rate: number) => `${rate >= 1 ? '+' : '-'}${Math.round(Math.abs(rate - 1) * 100)}%`;

/** 풀이 방식이 이번 라운드에 주는 변화. 시험 방식마다 뜻이 다르다(코어의 dodgeSpec) */
export function styleHelp(style: SolveStyle, mode: ExamMode): string {
  if (style === 'solve') return `준비도와 능력치만큼 보스 HP를 깎고, 이어서 ${MODE_NAME[mode]}를 합니다.`;
  const { damage, heal, bulletRate, bulletSpeed, hitDamage } = STYLES[style];
  const round = {
    dodge: `탄 수 ${percent(bulletRate)}, 속도 ${percent(bulletSpeed)}`,
    timing: `칸 너비 ${percent(1 / Math.sqrt(bulletRate))}, 막대 속도 ${percent(bulletSpeed)}`,
    order: `제한 시간 ${percent(1 / bulletRate)}`,
  }[mode];
  return `피해 ${percent(damage)}${heal ? ` · 잃은 멘탈 ${heal} 회복` : ''}\n이번 ${{ dodge: '탄막', timing: '타이밍', order: '순서' }[mode]}: ${round}, 틀렸을 때 피해 ${percent(hitDamage)}`;
}

/** 전략의 [버튼에 적는 짧은 효과, 설명]. 탄막이 아닌 시험에서는 효과가 바뀐다(D148) */
export function planText(id: SpecialId, mode: ExamMode): [string, string] {
  const { bulletRate, bulletSpeed, box, duration, calm, preview, replay, skipDodge, shield, bonus, boost, help } = SPECIALS[id];
  if (bonus) return [bonus.exp === 'teamwork' ? '협업만큼 추가' : '프로젝트만큼 추가', help];
  if (boost) return [`다음 풀이 ${boost}배`, help];
  if (skipDodge) return ['이번 라운드 생략', '피하거나 맞힐 것 없이 다음 턴으로 간다'];
  if (shield) return ['첫 실수 무효', '이번에 처음 틀린 것은 멘탈이 깎이지 않는다'];
  if (mode === 'dodge') {
    if (bulletRate) return [bulletRate <= 0.5 ? '탄 절반' : `탄 ${percent(bulletRate)}`, help];
    if (bulletSpeed) return [`탄 속도 ${percent(bulletSpeed)}`, help];
    if (box) return [`회피 칸 ${percent(box)}`, help];
    if (duration) return [`회피 시간 ${percent(duration)}`, help];
    if (preview) return ['다음 탄 미리 보기', help];
    if (replay) return ['직전 탄막 반복', help];
    return ['속도 일정', help];
  }
  if (mode === 'timing') {
    if (bulletRate) return ['칸이 넓어짐', `파란 칸의 너비 ${percent(1 / Math.sqrt(bulletRate))}`];
    if (box) return ['칸이 넓어짐', `파란 칸의 너비 ${percent(box)}`];
    if (calm) return ['속도 일정', '맞혀도 막대가 빨라지지 않는다'];
    const pace = (bulletSpeed ?? 1) * (duration ?? 1);
    return [`막대 속도 ${percent(pace)}`, `이번 막대의 속도 ${percent(pace)}`];
  }
  if (bulletRate) return ['첫 줄 공개', '첫 줄을 미리 놓고 시작한다'];
  if (preview) return ['두 줄 공개', '두 줄을 미리 놓고 시작한다'];
  return [`제한 시간 ${percent(box ?? 1)}`, `이번 제한 시간 ${percent(box ?? 1)}`];
}
export const PLAN_NOTE = `풀이의 ${Math.round(PLAN.damage * 100)}% 피해`;
