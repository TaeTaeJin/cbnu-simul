// 보스전 조작 안내. 첫 보스전 전에는 세 줄만, 나머지는 그 상황에서나 도움말에서 보여 준다.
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
