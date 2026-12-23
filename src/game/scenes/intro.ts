import Phaser from 'phaser';
import type { GameState } from '../../core/types';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { show } from '../play';
import type { Scenery } from '../scenery';

/** 새 게임 인트로(D70). 네 번째 장면은 캐릭터 만들기다. */
const PAGES: [string, string, Scenery][] = [
  ['합격 통지', '충북대학교 소프트웨어학부\n합격을 축하합니다!', 'code'],
  ['캠퍼스 도착', '벚꽃이 흩날리는 3월,\n새내기의 첫 등굣길입니다.', 'campus'],
  ['앞으로의 4년', '8학기 동안 공부하고, 동아리에 들고, 방학을 보냅니다.\n마지막에는 취업에 도전하거나 대학원에 진학합니다.', 'lib'],
];

export class Intro extends Phaser.Scene {
  constructor() {
    super('intro');
  }

  create({ state, page = 0 }: { state: GameState; page?: number }): void {
    const [title, text, place] = PAGES[page];
    addCampus(this, false, 96, 250, place);
    // 배경의 주인공이 보이게 글은 위에 둔다
    panel(this, 100, 8, 440, 118);
    label(this, 320, 30, title, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 72, text).setOrigin(0.5).setAlign('center');
    label(this, 320, 112, `${page + 1} / ${PAGES.length}`, '#ffc4cf').setOrigin(0.5);

    const skip = () => show(this, state);
    const next = () => (page + 1 < PAGES.length ? this.scene.restart({ state, page: page + 1 }) : skip());
    menu(this, [
      { text: '다음', help: '다음 장면으로 갑니다. (Enter)', run: next },
      { text: '건너뛰기', help: '캐릭터 만들기로 바로 갑니다. (Esc)', run: skip },
    ], 222, 310, 96, 28, 2, false);
    this.input.keyboard!.on('keydown-ESC', skip);
  }
}
