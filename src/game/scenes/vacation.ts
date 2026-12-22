import Phaser from 'phaser';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { semesterName } from '../names';
import { act, type SceneData } from '../play';

/** 방학 선택은 M4 */
export class Vacation extends Phaser.Scene {
  constructor() {
    super('vacation');
  }

  create({ state }: SceneData): void {
    addCampus(this, state.menhera);
    panel(this, 170, 24, 300, 60);
    label(this, 320, 44, '방학', '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 68, `${semesterName(state.semester)} 학기가 끝났습니다.`).setOrigin(0.5);
    menu(this, [{ text: '새 학기 시작', run: () => act(this, state, { type: 'next' }) }], 250, 320, 140, 28);
  }
}
