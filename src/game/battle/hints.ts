// 보스의 한마디 (D158). 그 판에서 잘 먹히는 방식을 돌려 말한다. 늘 참이고, 다른 방식으로 읽히는 말은 쓰지 않는다.
import { matchup } from '../../core';
import type { GameState, SolveStyle } from '../../core/types';
import { BOSSES } from '../../data/bosses';
import { toneOf, type TONE } from './guide';

/** solve: 순서대로 차근차근 / rush: 빠르게 많이 / check: 다시 보고 고치기 */
export const HINTS: Record<keyof typeof TONE, Record<SolveStyle, string[]>> = {
  exam: {
    solve: ['풀이 과정을 한 줄씩 다 적으시오.', '지름길은 없다. 정석대로 푸시오.', '부분 점수는 과정에 있습니다.'],
    rush: ['문항은 많고 시간은 짧습니다.', '막히면 넘어가고, 일단 많이 푸시오.', '망설이는 동안 종이 울립니다.'],
    check: ['함정이 있습니다. 답을 다시 보시오.', '실수 하나가 답을 바꿉니다.', '다 풀었다고? 처음부터 다시 읽어 보게.'],
  },
  talk: {
    solve: ['처음부터 순서대로 설명해 주세요.', '하나씩 천천히 듣고 싶네요.', '배경부터 결과까지 빠짐없이 부탁합니다.'],
    rush: ['시간이 없으니 핵심만 빠르게 갑시다.', '다들 지루해하네요. 힘 있게 몰아 주세요.', '결론부터! 기세를 보여 주세요.'],
    check: ['방금 한 말, 다시 확인해 줄래요?', '그 숫자가 정말 맞습니까?', '앞에서 한 말과 다른 것 같은데요.'],
  },
  contest: {
    solve: ['기본기가 튼튼한 작품을 찾습니다.', '화려함보다 순서대로 쌓은 것이 좋습니다.', '기초부터 차근차근 만든 팀이 남습니다.'],
    rush: ['마감까지 얼마 안 남았습니다!', '많이 만들어 본 팀이 이깁니다.', '생각은 그만, 손을 더 빨리 움직이세요.'],
    check: ['돌아가는지 다시 확인하셨나요?', '작은 버그 하나에 감점합니다.', '제출하기 전에 한 번 더 살펴보세요.'],
  },
  interview: {
    solve: ['서두르지 말고 처음부터 차근차근 말해 보세요.', '생각한 순서대로 들려주세요.', '한 단계씩 짚어 가며 설명해 주시겠어요?'],
    rush: ['짧고 빠르게 답해 주세요.', '다음 질문, 또 다음 질문 갑니다.', '망설임 없는 사람을 찾고 있습니다.'],
    check: ['방금 답을 스스로 다시 살펴보시겠어요?', '틀린 데가 없는지 한 번 더 생각해 보세요.', '정말 그런가요? 근거를 다시 확인해 보시죠.'],
  },
};

/** 같은 판의 같은 보스는 늘 같은 말을 한다 */
export function bossHint(s: Pick<GameState, 'seed'>, boss: number): string {
  const lines = HINTS[toneOf(BOSSES[boss])][matchup(s, boss).favors];
  return lines[((s.seed >>> 5) + boss * 7) % lines.length];
}
