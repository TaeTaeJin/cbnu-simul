import type Phaser from 'phaser';
import { POINT } from './cursor';
import { pressed } from './fx';
import { icon, type IconName } from './icons';
import { signs } from './signs';
import { sfx } from './sound';
import { tooltip, type TipArea } from './tooltip';

export const FONT = 'Galmuri11';

export function label(scene: Phaser.Scene, x: number, y: number, text: string, color = '#fff0f2', size = 12, width?: number): Phaser.GameObjects.Text {
  const wordWrap = width ? { width, useAdvancedWrap: true } : undefined; // 띄어쓰기 없는 긴 과목명
  return scene.add.text(x, y, text, { fontFamily: `${FONT}, sans-serif`, fontSize: `${size}px`, color, lineSpacing: 3, wordWrap });
}

export const panel = (scene: Phaser.Scene, x: number, y: number, w: number, h: number) =>
  scene.add.rectangle(x, y, w, h, 0x2c0a16).setOrigin(0); // 뒤의 간판 글씨가 비치지 않게 불투명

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
  why?: string; // 꺼진 이유. 설명 상자에 함께 적는다(D106)
  run: () => void;
}

/** keydown을 한 번씩만 받는다. Phaser는 한 프레임에 키가 여럿 들어오면 앞의 이벤트를 다시 보낸다. */
export function onKey(scene: Phaser.Scene, handler: (e: KeyboardEvent) => void): void {
  const handled = new WeakSet<KeyboardEvent>();
  scene.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
    if (handled.has(e)) return;
    handled.add(e);
    handler(e);
  });
}

/** 덮는 창(일정표)이 열린 장면. 그동안 버튼과 뒤로 가기를 받지 않는다. */
export const covered = new WeakSet<Phaser.Scene>();

/** 장면 시작 직후의 클릭은 앞 장면에서 시작한 더블클릭이라 버린다. */
const CLICK_GUARD_MS = 300;
const remembered = { scene: '', focus: 0 };

/** 비용·이득 자리에 색 글자를 덧그린다. 버튼 글은 하나의 Text로 남고 덧그린 글은 그 뒤에 만든다. */
function colorSigns(scene: Phaser.Scene, text: Phaser.GameObjects.Text): Phaser.GameObjects.Text[] {
  const lines = text.getWrappedText();
  const lineHeight = text.height / lines.length;
  const top = text.y - text.height / 2;
  return lines.flatMap((line, row) => signs(line).map((sign) => {
    const mark = label(scene, 0, 0, line.slice(0, sign.start), sign.color ?? (sign.good ? '#9ee6a8' : '#ffa3a3'));
    const left = sign.start ? mark.width : 0;
    return mark.setText(sign.text).setPosition(text.x + left, top + row * lineHeight);
  }));
}

/**
 * 마우스와 키보드(방향키+Enter, 숫자키 1~9)로 고르는 버튼 격자. 장면당 하나만 쓴다.
 * keepFocus면 같은 장면이 다시 시작될 때 고른 번호를 유지한다. 하위 메뉴는 false.
 */
export function menu(
  scene: Phaser.Scene, items: MenuItem[], x: number, y: number, width: number | number[], h: number, cols = 1, keepFocus = true,
  tipBottom = y - 2, // 설명 상자의 아랫변. 안내 문장이 있는 화면은 그 위나 버튼 아래를 준다
  tipArea?: TipArea, // 설명 상자의 가운데와 글 너비. 없으면 화면 전체
): void {
  const gap = 4;
  const widthOf = (col: number) => (typeof width === 'number' ? width : width[col]);
  const leftOf = (col: number) => x + Array.from({ length: col }, (_, c) => widthOf(c) + gap).reduce((a, b) => a + b, 0);
  const born = performance.now();
  const usable = (i: number) => items[i] !== undefined && items[i].enabled !== false;
  // 꺼진 버튼은 설명의 첫 줄과 이유를 두 줄로 보여 준다
  const helpOf = ({ enabled, why, help }: MenuItem) => (enabled === false && why ? `${help.split('\n')[0]}\n✕ ${why}` : help);
  const kept = keepFocus && remembered.scene === scene.scene.key && usable(remembered.focus);
  let focus = kept ? remembered.focus : Math.max(0, items.findIndex((_, i) => usable(i)));
  if (remembered.scene !== scene.scene.key) Object.assign(remembered, { scene: scene.scene.key, focus });
  const tip = tooltip(scene, tipBottom, tipArea);
  const boxes = items.map((item, i) => {
    const left = leftOf(i % cols);
    const w = widthOf(i % cols);
    const top = y + Math.floor(i / cols) * (h + gap);
    // 꺼진 버튼은 불투명한 바탕을 깔아 어둡게만 보이게 한다. e2e는 상자의 alpha로 켜짐을 읽는다
    if (item.enabled === false) scene.add.rectangle(left, top, w, h, 0x2c0a16).setOrigin(0);
    const box = scene.add.rectangle(left, top, w, h, 0x7a2440).setOrigin(0).setInteractive({ cursor: POINT });
    const prefix = i < 9 ? `${i + 1}. ` : '';
    const indent = item.icon ? 19 : 8;
    const text = label(scene, left + indent, top + h / 2, prefix + item.text, '#fff0f2', 12, w - indent - (item.icon ? 2 : 6))
      .setOrigin(0, 0.5).setLineSpacing(0);
    // e2e가 버튼 상자 바로 다음을 글자로 읽으므로 아이콘은 글자 뒤에 만든다
    const picture = item.icon ? icon(scene, left + 4, top + h / 2 - 6, item.icon) : undefined;
    const marks = colorSigns(scene, text);
    if (item.enabled === false) {
      marks.forEach((mark) => mark.setAlpha(0.8));
      box.setAlpha(0.4);
      text.setColor('#d9bcc4');
      picture?.setAlpha(0.4);
    }
    box.on('pointerover', () => {
      select(i);
      tip.show(helpOf(item));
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
    if (covered.has(scene)) return;
    if (!usable(i)) {
      if (items[i]) tip.show(helpOf(items[i])); // 꺼진 이유
      return;
    }
    select(i);
    sfx('click');
    pressed(scene.game.canvas, leftOf(i % cols), y + Math.floor(i / cols) * (h + gap), widthOf(i % cols), h);
    items[i].run();
  }

  select(focus);
  onKey(scene, (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || covered.has(scene)) return; // 브라우저 단축키, 덮는 창
    if (e.key === 'Enter' || e.key === ' ') {
      if (!e.repeat) activate(focus);
    } else if (e.key >= '1' && e.key <= '9') {
      if (!e.repeat) activate(Number(e.key) - 1);
    } else {
      if (!e.key.startsWith('Arrow')) return;
      select(moveFocus(focus, e.key, items.length, cols));
      tip.show(helpOf(items[focus]));
    }
  });
}
