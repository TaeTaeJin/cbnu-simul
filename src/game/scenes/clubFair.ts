import Phaser from 'phaser';
import { availableActions } from '../../core';
import type { Action, ClubId } from '../../core/types';
import { CLUBS } from '../../data/balance';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { ABILITY, CLUB, EXP, semesterName } from '../names';
import { act, type SceneData } from '../play';

/** 왼쪽 열은 학부 학술, 오른쪽 열은 중앙 동아리 (D58) */
const ORDER: ClubId[] = ['algo', 'sports', 'webapp', 'reading', 'ai', 'hobby', 'secsys'];

function effects(id: ClubId): string {
  const club = CLUBS[id];
  return [
    `인맥+${club.network}`,
    club.exp ? `${EXP[club.exp[0]]}+${club.exp[1]}` : '',
    club.mental ? `멘탈+${club.mental}` : '',
    ...club.ability.map(([ability, chance]) => `${ABILITY[ability]}${Math.round(chance * 100)}%`),
  ].filter(Boolean).join(' ');
}

export class ClubFair extends Phaser.Scene {
  constructor() {
    super('clubFair');
  }

  create({ state, message }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const fair = state.phase === 'clubFair';
    panel(this, 8, 8, 624, 82);
    label(this, 320, 24, fair ? '동아리 박람회' : `${semesterName(state.semester)} 학기 시작`, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 50, '학부 학술과 중앙에서 하나씩 가입할 수 있습니다. 가입하지 않아도 됩니다.').setOrigin(0.5);
    label(this, 320, 70, message ?? '', '#ffc4cf').setOrigin(0.5);
    panel(this, 8, 94, 310, 18);
    label(this, 16, 97, '학부 학술 동아리', '#ffd94f');
    panel(this, 322, 94, 310, 18);
    label(this, 330, 97, '중앙 동아리', '#ffd94f');

    const actions = availableActions(state);
    const items: MenuItem[] = ORDER.map((id) => {
      const { slot } = CLUBS[id];
      const joined = state.clubs[slot] === id;
      const action: Action | undefined = actions.find((a) =>
        joined ? a.type === 'leaveClub' && a.slot === slot : a.type === 'joinClub' && a.club === id);
      return {
        text: `${joined ? '✓ ' : ''}${CLUB[id]}${joined ? (action ? ' (누르면 탈퇴)' : ' (가입함)') : ''}\n${effects(id)}`,
        enabled: action !== undefined,
        run: () => act(this, state, action!),
      };
    });
    items.push({ text: fair ? '박람회 나가기' : '수강신청하러 가기', run: () => act(this, state, { type: 'next' }) });
    menu(this, items, 8, 116, 310, 44, 2);
  }
}
