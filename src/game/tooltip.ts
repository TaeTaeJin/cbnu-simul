// 설명 상자와, 마우스·키보드로 수치 설명을 여는 영역(D72).
import type Phaser from 'phaser';
import { label } from './menu';

export const TOOLTIP = 'tooltip'; // 설명 상자를 이루는 객체의 이름

/** 설명 상자. 한 장면에 하나만 보인다. bottom은 상자 아랫변이라 그 아래의 버튼을 가리지 않는다. */
export interface TipArea {
  x: number; // 상자의 가운데
  width: number; // 글을 접는 너비
}

export function tooltip(
  scene: Phaser.Scene, bottom: number, area: TipArea = { x: 320, width: 608 },
): { show: (text: string) => void; hide: () => void } {
  const hide = () => scene.children.list.filter((o) => o.name === TOOLTIP).forEach((o) => o.destroy());
  const show = (text: string) => {
    hide();
    const words = label(scene, 0, 0, text, '#32101c', 12, area.width).setDepth(11).setName(TOOLTIP);
    const w = words.width + 16;
    const h = words.height + 8;
    const x = Math.round(area.x - w / 2);
    words.setPosition(x + 8, bottom - h + 4);
    const box = scene.add.rectangle(x, bottom - h, w, h, 0xfff0f2).setOrigin(0).setDepth(10).setStrokeStyle(2, 0xffd94f);
    box.setName(TOOLTIP);
  };
  return { show, hide };
}

export interface ValueArea {
  x: number;
  y: number;
  w: number;
  h: number;
  help: string;
}

/** 수치 위에 마우스를 올리거나 I 키로 차례로 고르면 설명이 뜬다. */
export function values(scene: Phaser.Scene, areas: ValueArea[], bottom: number): void {
  const tip = tooltip(scene, bottom);
  const mark = scene.add.rectangle(0, 0, 1, 1).setOrigin(0).setStrokeStyle(2, 0xffd94f).setDepth(9).setVisible(false);
  let current = -1;
  const unmark = () => {
    current = -1;
    mark.setVisible(false);
  };
  const close = () => {
    unmark();
    tip.hide();
  };
  const open = (i: number) => {
    current = i;
    const a = areas[i];
    mark.setPosition(a.x, a.y).setSize(a.w, a.h).setVisible(true);
    tip.show(a.help);
  };
  areas.forEach((a, i) => {
    const zone = scene.add.zone(a.x, a.y, a.w, a.h).setOrigin(0).setInteractive();
    zone.on('pointerover', () => open(i));
    zone.on('pointerout', close);
  });
  // Phaser는 한 프레임에 키가 여럿 들어오면 앞의 이벤트를 다시 보낸다. 한 번만 처리한다
  const handled = new WeakSet<KeyboardEvent>();
  scene.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
    if (handled.has(e)) return;
    handled.add(e);
    if (e.ctrlKey || e.altKey || e.metaKey || e.key === 'Shift') return; // Shift만 누른 것은 Shift+I의 앞부분
    // code는 한글 입력 상태에서도 같다
    const n = areas.length;
    if (e.code === 'KeyI') open(current < 0 ? (e.shiftKey ? n - 1 : 0) : (current + (e.shiftKey ? n - 1 : 1)) % n);
    else if (current >= 0) {
      // 방향키는 버튼 설명이 바로 이어받으므로 상자를 지우지 않는다
      if (e.key.startsWith('Arrow')) unmark();
      else close();
    }
  });
}
