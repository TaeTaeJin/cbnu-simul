import Phaser from 'phaser';
import { GRADUATION_CREDITS, earnedCredits, gpa } from '../../core';
import type { GameState } from '../../core/types';
import { label, menu, panel, type MenuItem } from '../menu';
import { TOOLTIP } from '../tooltip';
import { semesterName } from '../names';
import { recordPages } from '../recordText';

interface RecordsData {
  state: GameState;
  from: string; // 닫으면 돌아갈 장면
  page?: number;
}

/** 지금 화면 위에 띄운다. 그동안 아래 장면은 멈춘다. */
export function openRecords(scene: Phaser.Scene, state: GameState): void {
  // 아래 화면에 떠 있던 설명 상자는 치운다
  scene.children.list.filter((o) => o.name === TOOLTIP).forEach((o) => o.destroy());
  scene.scene.launch('records', { state, from: scene.scene.key });
  scene.scene.pause();
}

export class Records extends Phaser.Scene {
  constructor() {
    super('records');
  }

  create({ state, from, page }: RecordsData): void {
    const pages = recordPages(state);
    const at = page ?? pages.length - 1;
    this.add.rectangle(0, 0, 640, 360, 0x000000, 0.7).setOrigin(0); // 아래 장면은 멈춰 있어 눌리지 않는다
    panel(this, 16, 8, 608, 300).setFillStyle(0x2c0a16, 1);
    label(this, 30, 18, pages.length ? `선택 기록  ${semesterName(pages[at].semester)}` : '선택 기록', '#ffd94f', 16);
    label(this, 610, 20, `누적 평점 ${gpa(state.history).toFixed(2)} · 이수 학점 ${earnedCredits(state.history)} / ${GRADUATION_CREDITS}`, '#ffc4cf').setOrigin(1, 0);
    let y = 46;
    for (const line of pages[at]?.lines ?? ['아직 기록이 없습니다.']) {
      y += label(this, 30, y, line, '#fff0f2', 12, 580).height + 8;
    }

    const close = () => {
      this.scene.resume(from);
      this.scene.stop();
    };
    const turn = (to: number) => () => this.scene.restart({ state, from, page: to });
    const items: MenuItem[] = [
      { text: '이전 학기', help: '앞 학기를 봅니다.', enabled: at > 0, run: turn(at - 1) },
      { text: '다음 학기', help: '뒤 학기를 봅니다.', enabled: at >= 0 && at < pages.length - 1, run: turn(at + 1) },
      { text: '닫기', help: '기록을 닫습니다. (Esc)', run: close },
    ];
    menu(this, items, 110, 320, 138, 28, 3, false, 318);
    this.input.keyboard!.on('keydown-ESC', close);
  }
}
