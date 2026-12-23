import Phaser from 'phaser';
import type { GameState } from '../../core/types';
import { loadDex } from '../dexStore';
import { label, menu, panel, type MenuItem } from '../menu';
import { retrospect } from '../retrospect';
import { TOOLTIP } from '../tooltip';
import { openRecords } from './records';

interface RetrospectData { state: GameState; from: string; page?: number }

/** 엔딩 화면 위에 띄운다. 그동안 아래 장면은 멈춘다 */
export function openRetrospect(scene: Phaser.Scene, state: GameState): void {
  scene.children.list.filter((o) => o.name === TOOLTIP).forEach((o) => o.destroy());
  scene.scene.launch('retrospect', { state, from: scene.scene.key });
  scene.scene.pause();
}

/** 4년의 회고 (D163). 글은 retrospect.ts가 만든다. 첫 쪽은 유형과 전환점, 다음 쪽은 학년별 이야기 */
export class Retrospect extends Phaser.Scene {
  constructor() {
    super('retrospect');
  }

  create({ state, from, page = 0 }: RetrospectData): void {
    const { title, subtitle, turnings, next, years } = retrospect(state, loadDex().seen);
    const pages = 1 + Math.ceil(years.length / 2);
    this.add.rectangle(0, 0, 640, 360, 0x000000, 0.7).setOrigin(0);
    panel(this, 16, 8, 608, 306).setFillStyle(0x2c0a16, 1);
    label(this, 30, 16, `${years.length < 4 ? '지나온 시간' : '4년'}의 회고`, '#ffc4cf');
    label(this, 610, 16, `${page + 1} / ${pages}`, '#ffc4cf').setOrigin(1, 0);
    let y = 40;
    const write = (text: string, color = '#fff0f2', x = 30) => {
      y += label(this, x, y, text, color, 12, 610 - x).setLineSpacing(5).height + 9;
    };
    if (page === 0) {
      label(this, 320, 52, title, '#ffd94f', 24).setOrigin(0.5);
      label(this, 320, 80, subtitle, '#fff0f2', 12, 580).setOrigin(0.5).setAlign('center');
      y = 104;
      write('전환점', '#ffd94f');
      if (!turnings.length) write('큰 굴곡 없이 꾸준히 걸어왔어요.');
      for (const { when, text } of turnings) {
        label(this, 30, y, when, '#8fd0ff');
        write(text, '#fff0f2', 64);
      }
      y = Math.max(y + 4, 232);
      write('다음 판에는', '#ffd94f');
      write(next);
    } else {
      for (const { year, text } of years.slice((page - 1) * 2, page * 2)) {
        write(`${year}학년`, '#ffd94f');
        write(text);
        y += 10;
      }
    }
    const close = () => {
      this.scene.resume(from);
      this.scene.stop();
    };
    const turn = (to: number) => () => this.scene.restart({ state, from, page: to });
    const items: MenuItem[] = [
      { text: '이전', help: '앞쪽을 봅니다.', enabled: page > 0, run: turn(page - 1) },
      { text: '다음', help: '뒤쪽을 봅니다.', enabled: page < pages - 1, run: turn(page + 1) },
      { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) },
      { text: '닫기', help: '회고를 닫습니다. (Esc)', run: close },
    ];
    menu(this, items, 34, 322, 140, 28, 4, false, 318);
    this.input.keyboard!.on('keydown-ESC', close);
  }
}
