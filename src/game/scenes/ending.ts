import Phaser from 'phaser';
import { creditsOf, gpa } from '../../core';
import { GRADUATION_CREDITS } from '../../data/balance';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { act, type SceneData } from '../play';
import { openRecords } from './records';

/** 4-2 성적 뒤의 마지막 계절학기, 졸업 판정, 유예, 휴학 (D108, D115). */
export class Ending extends Phaser.Scene {
  constructor() {
    super('ending');
  }

  create({ state, banner }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const [title, ...lines] = state.phase === 'seasonal' ? [
      '마지막 계절학기', '4-2가 끝난 겨울, 남은 것을 채웠습니다.', '이제 졸업할 수 있습니다.',
    ] : state.ending === 'burnout' ? [
      '번아웃 휴학', '지친 몸과 마음으로 두 학기를 버텼습니다.', '잠시 학교를 쉬기로 했습니다.', '이번 이야기는 여기까지입니다.',
    ] : state.ending === 'deferred' ? [
      '졸업 유예', '졸업 학점이 모자랍니다.', '한 학기를 더 다니기로 했습니다.', '이번 이야기는 여기까지입니다.',
    ] : [
      '졸업 확정', '8학기를 마치고 졸업 학점을 채웠습니다.', '마지막 관문과 엔딩은 곧 이어집니다.',
    ];
    panel(this, 100, 24, 440, 260);
    label(this, 320, 52, title, '#ffd94f', 24).setOrigin(0.5);
    lines.forEach((line, i) => label(this, 320, 88 + i * 18, line, '#fff0f2').setOrigin(0.5));
    label(this, 320, 180, `이수 학점 ${creditsOf(state)} / ${GRADUATION_CREDITS} · 누적 평점 ${gpa(state.history).toFixed(2)} / 4.5`, '#ffd94f').setOrigin(0.5);
    label(this, 320, 224, banner ?? '', '#ffc4cf', 12, 424).setOrigin(0.5).setAlign('center');
    menu(this, [
      state.phase === 'seasonal'
        ? { text: '계속', help: '졸업 판정으로 갑니다.', run: () => act(this, state, { type: 'next' }) }
        : { text: '타이틀로', help: '타이틀 화면으로 갑니다.', run: () => this.scene.start('title', { confirm: false }) },
      { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) },
    ], 178, 320, 140, 28, 2);
  }
}
