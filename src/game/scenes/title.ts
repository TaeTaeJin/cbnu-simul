import Phaser from 'phaser';
import { newGame } from '../../core';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { effectsOn, toggleEffects } from '../effects';
import { dress, show } from '../play';
import { loadSave } from '../store';
import { cycleSound, soundLabel } from '../sound';
import { toggleFullscreen } from '../../platform/fullscreen';

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0];

export class Title extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create({ confirm }: { confirm?: boolean }): void {
    const { state, notice } = loadSave();
    dress(state ?? newGame(1));
    addCampus(this);
    this.add.rectangle(320, 40, 360, 52, 0x2c0a16, 0.9);
    label(this, 320, 40, '대학생활 로그라이크', '#fff0f2', 24).setOrigin(0.5);

    const start = () => {
      const fresh = newGame(randomSeed());
      dress(fresh); // 겨울 저장 위에서 시작해도 인트로는 봄이다
      this.scene.start('intro', { state: fresh, page: 0 });
    };
    const warning = confirm ? '새 게임으로 입학하면 기존 저장을 덮어씁니다. 시작할까요?'
      : !navigator.cookieEnabled ? '쿠키가 꺼져 있어 저장할 수 없습니다.'
      : notice;
    if (warning) {
      panel(this, 100, 246, 440, 24);
      label(this, 320, 258, warning, '#ffd94f').setOrigin(0.5);
    }
    const items: MenuItem[] = confirm
      ? [
          { text: '아니요', help: '저장을 그대로 둡니다.', run: () => this.scene.restart({ confirm: false }) },
          { text: '새로 시작', help: '기존 저장을 덮어쓰고 처음부터 시작합니다.', run: start },
        ]
      : [
          ...(state ? [{ text: '이어하기', help: '저장한 곳부터 이어서 합니다.', run: () => show(this, state) }] : []),
          { text: '새 게임', help: '1학년 1학기부터 새로 시작합니다.', run: state || notice ? () => this.scene.restart({ confirm: true }) : start },
          { text: '도감', help: '지금까지 본 엔딩을 봅니다.', run: () => this.scene.start('dex', {}) },
          { text: '크레딧', help: '만든 사람과 쓴 것들을 봅니다. 아무 키로 넘깁니다.', run: () => this.scene.start('credits', {}) },
          { text: '전체 화면 (F)', help: '전체 화면을 켜고 끕니다.', run: toggleFullscreen },
          {
            text: effectsOn() ? '효과 끄기' : '효과 켜기',
            help: '배경, 캐릭터, 작은 효과의 움직임을 끄고 켭니다.',
            run: () => { toggleEffects(); this.scene.restart({ confirm: false }); },
          },
          { text: soundLabel(), help: '끔, 작게, 보통, 크게를 차례로 바꿉니다.', run: () => { cycleSound(); this.scene.restart({ confirm: false }); } },
        ];
    // 넷씩 두 줄
    if (confirm) menu(this, items, 178, 304, 140, 28, 2, false, 240);
    else menu(this, items, 320 - (4 * 144 - 4) / 2, 276, 140, 28, 4, false, 240);
    this.add.rectangle(320, 348, 572, 18, 0x2c0a16, 0.9);
    label(this, 320, 348, '비공식 게임이며 인물은 가상입니다 · Safari는 저장(쿠키)을 7일 뒤 지울 수 있습니다', '#ffc4cf').setOrigin(0.5);
  }
}
