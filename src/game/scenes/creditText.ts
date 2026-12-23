import type { GameState } from '../../core/types';
import { ENDINGS } from '../../data/endings';
import { topClub, topCompanion } from '../companions';
import { CLUB, josa } from '../names';

export type Line = [text: string, size?: number, color?: string];

/** 크레딧의 글. 엔딩을 본 뒤면 이번 판의 이야기가 앞에 온다(D164) */
export function creditSections(state?: GameState): Line[][] {
  const ending = state?.ending ? ENDINGS.find((e) => e.id === state.ending) : undefined;
  const friend = state && topCompanion(state);
  const club = state && topClub(state);
  const people: Line[] = [
    ...(friend ? [[`${josa(friend.name, '과', '와')} ${friend.times}번 한 팀`] as Line] : []),
    ...(club ? [[`${CLUB[club.club]} 동아리에서 ${club.times}번`] as Line] : []),
  ];
  return [
    [['대학생활 로그라이크', 24, '#ffd94f'], ['cbnu-simul']],
    ...(ending ? [[['이번 이야기', 12, '#ffc4cf'], [ending.name, 24], [ending.text]] as Line[]] : []),
    ...(people.length ? [[['함께한 사람들', 12, '#ffc4cf'], ...people] as Line[]] : []),
    [['기획 · 제작 · 개발', 12, '#ffc4cf'], ['TaeTaeJin', 24]],
    [['글꼴', 12, '#ffc4cf'], ['Galmuri11'], ['Lee Minseo · SIL Open Font License 1.1']],
    [['게임 엔진', 12, '#ffc4cf'], ['Phaser 3'], ['Phaser Studio Inc. · MIT License']],
    [['그림과 소리', 12, '#ffc4cf'], ['모두 코드로 직접 만들었습니다']],
    [['알림', 12, '#ffc4cf'], ['충북대학교와 관계없는 비공식 게임이며'], ['등장인물은 모두 가상입니다']],
    [['플레이해 주셔서', 12, '#ffd94f'], ['감사합니다', 24, '#ffd94f']],
  ];
}
