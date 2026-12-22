import Phaser from 'phaser';
import type { ClubId } from '../../core/types';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { CLUB } from '../names';
import { act, type SceneData } from '../play';

export class ClubFair extends Phaser.Scene {
  constructor() {
    super('clubFair');
  }

  create({ state, message }: SceneData): void {
    addCampus(this, state.menhera, 120, 196);
    panel(this, 160, 16, 320, 76);
    label(this, 320, 34, '동아리 박람회', '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 68, '학술 동아리에 가입할까? 가입하지 않아도 됩니다.').setOrigin(0.5);
    if (message) {
      panel(this, 8, 108, 624, 36);
      label(this, 16, 111, message, '#fff0f2', 12, 608);
    }
    menu(this, [
      ...(Object.keys(CLUB) as ClubId[]).map((club) => ({
        text: `${CLUB[club]} 동아리`,
        run: () => act(this, state, { type: 'joinClub', club }),
      })),
      { text: '가입하지 않음', run: () => act(this, state, { type: 'next' }) },
    ], 220, 156, 200, 30);
  }
}
