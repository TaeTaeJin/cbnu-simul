import type Phaser from 'phaser';
import { icon, type IconName } from './icons';
import { tooltip } from './tooltip';

export const FONT = 'Galmuri11';

export function label(scene: Phaser.Scene, x: number, y: number, text: string, color = '#fff0f2', size = 12, width?: number): Phaser.GameObjects.Text {
  const wordWrap = width ? { width, useAdvancedWrap: true } : undefined; // 띄어쓰기 없는 긴 과목명
  return scene.add.text(x, y, text, { fontFamily: `${FONT}, sans-serif`, fontSize: `${size}px`, color, lineSpacing: 3, wordWrap });
}

export const panel = (scene: Phaser.Scene, x: number, y: number, w: number, h: number) =>
  scene.add.rectangle(x, y, w, h, 0x2c0a16, 0.92).setOrigin(0);

/** 방향키로 옮긴 뒤의 번호. 격자 밖으로는 나가지 않는다. */
export function moveFocus(index: number, key: string, count: number, cols: number): number {
  const step = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : key === 'ArrowUp' ? -cols : key === 'ArrowDown' ? cols : 0;
  const next = index + step;
  return next >= 0 && next < count ? next : index;
}

export interface MenuItem {
  text: string;
  help: string; // 마우스를 올리거나 방향키로 고르면 뜨는 설명(D72)
  icon?: IconName;
  enabled?: boolean;
  run: () => void;
}

/** 덮는 창(일정표)이 열린 장면. 그동안 버튼과 뒤로 가기를 받지 않는다. */
export const covered = new WeakSet<Phaser.Scene>();

/** 장면 시작 직후의 클릭은 앞 장면에서 시작한 더블클릭이라 버린다. */
const CLICK_GUARD_MS = 300;
const remembered = { scene: '', focus: 0 };

/**
 * 마우스와 키보드(방향키+Enter, 숫자키 1~9)로 고르는 버튼 격자. 장면당 하나만 쓴다.
 * keepFocus면 같은 장면이 다시 시작될 때 고른 번호를 유지한다. 하위 메뉴는 false.
 */
export function menu(
  scene: Phaser.Scene, items: MenuItem[], x: number, y: number, w: number, h: number, cols = 1, keepFocus = true,
  tipBottom = y - 2, // 설명 상자의 아랫변. 안내 문장이 있는 화면은 그 위나 버튼 아래를 준다
): void {
  const gap = 4;
  const born = performance.now();
  const usable = (i: number) => items[i] !== undefined && items[i].enabled !== false;
  const kept = keepFocus && remembered.scene === scene.scene.key && usable(remembered.focus);
  let focus = kept ? remembered.focus : Math.max(0, items.findIndex((_, i) => usable(i)));
  if (remembered.scene !== scene.scene.key) Object.assign(remembered, { scene: scene.scene.key, focus });
  const tip = tooltip(scene, tipBottom);
  const boxes = items.map((item, i) => {
    const left = x + (i % cols) * (w + gap);
    const top = y + Math.floor(i / cols) * (h + gap);
    // 꺼진 버튼은 불투명한 바탕을 깔아 어둡게만 보이게 한다. e2e는 상자의 alpha로 켜짐을 읽는다
    if (item.enabled === false) scene.add.rectangle(left, top, w, h, 0x2c0a16).setOrigin(0);
    const box = scene.add.rectangle(left, top, w, h, 0x7a2440).setOrigin(0).setInteractive({ useHandCursor: true });
    const prefix = i < 9 ? `${i + 1}. ` : '';
    const indent = item.icon ? 19 : 8;
    const text = label(scene, left + indent, top + h / 2, prefix + item.text, '#fff0f2', 12, w - indent - (item.icon ? 2 : 6))
      .setOrigin(0, 0.5).setLineSpacing(0);
    // e2e가 버튼 상자 바로 다음을 글자로 읽으므로 아이콘은 글자 뒤에 만든다
    const picture = item.icon ? icon(scene, left + 4, top + h / 2 - 6, item.icon) : undefined;
    if (item.enabled === false) {
      box.setAlpha(0.4);
      text.setAlpha(0.65);
      picture?.setAlpha(0.4);
    }
    box.on('pointerover', () => {
      select(i);
      tip.show(item.help);
    });
    box.on('pointerout', tip.hide);
    box.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button === 0 && performance.now() - born >= CLICK_GUARD_MS) activate(i);
    });
    return box;
  });

  function select(i: number): void {
    focus = i;
    if (keepFocus) remembered.focus = i;
    boxes.forEach((box, n) => box.setStrokeStyle(2, n === focus ? 0xffd94f : 0xb8536f));
  }
  function activate(i: number): void {
    if (!usable(i) || covered.has(scene)) return;
    select(i);
    items[i].run();
  }

  select(focus);
  scene.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
    if (e.ctrlKey || e.altKey || e.metaKey || covered.has(scene)) return; // 브라우저 단축키, 덮는 창
    if (e.key === 'Enter' || e.key === ' ') {
      if (!e.repeat) activate(focus);
    } else if (e.key >= '1' && e.key <= '9') {
      if (!e.repeat) activate(Number(e.key) - 1);
    } else {
      if (!e.key.startsWith('Arrow')) return;
      select(moveFocus(focus, e.key, items.length, cols));
      tip.show(items[focus].help);
    }
  });
}
