import Phaser from 'phaser';
import { newGame } from '../../core';
import { setHeroGender } from '../art';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { show } from '../play';
import { loadSave } from '../store';

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0];

export class Title extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create({ confirm }: { confirm?: boolean }): void {
    const { state, notice } = loadSave();
    setHeroGender(state?.gender ?? 'm');
    addCampus(this);
    this.add.rectangle(320, 40, 360, 52, 0x2c0a16, 0.9);
    label(this, 320, 40, '대학생활 로그라이크', '#fff0f2', 24).setOrigin(0.5);

    const start = () => this.scene.start('intro', { state: newGame(randomSeed()), page: 0 });
    const warning = confirm ? '새 게임으로 입학하면 기존 저장을 덮어씁니다. 시작할까요?'
      : !navigator.cookieEnabled ? '쿠키가 꺼져 있어 저장할 수 없습니다.'
      : notice;
    if (warning) {
      panel(this, 100, 272, 440, 24);
      label(this, 320, 284, warning, '#ffd94f').setOrigin(0.5);
    }
    const items: MenuItem[] = confirm
      ? [
          { text: '아니요', help: '저장을 그대로 둡니다.', run: () => this.scene.restart({ confirm: false }) },
          { text: '새로 시작', help: '기존 저장을 덮어쓰고 처음부터 시작합니다.', run: start },
        ]
      : [
          ...(state ? [{ text: '이어하기', help: '저장한 곳부터 이어서 합니다.', run: () => show(this, state) }] : []),
          { text: '새 게임', help: '1학년 1학기부터 새로 시작합니다.', run: state || notice ? () => this.scene.restart({ confirm: true }) : start },
        ];
    menu(this, items, 320 - (items.length * 144 - 4) / 2, 304, 140, 28, items.length, false, 268);
    this.add.rectangle(320, 348, 420, 18, 0x2c0a16, 0.9);
    label(this, 320, 348, 'Safari는 저장(쿠키)을 7일 뒤 지울 수 있습니다.', '#ffc4cf').setOrigin(0.5);
  }
}
