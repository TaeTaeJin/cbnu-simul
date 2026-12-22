// 왼쪽 위 학기 표시에서 여는 전체 일정표(D75). 마우스를 올리거나 누르거나 Tab.
import type Phaser from 'phaser';
import { POINT } from './cursor';
import type { GameState } from '../core/types';
import { covered, label } from './menu';
import { schedule } from './schedule';

export function scheduleOverlay(scene: Phaser.Scene, state: GameState): void {
  let parts: Phaser.GameObjects.GameObject[] = [];
  let pinned = false; // 누르거나 Tab으로 열면 마우스가 벗어나도 남는다
  covered.delete(scene); // 장면 객체는 다시 쓰인다
  const close = () => {
    covered.delete(scene);
    parts.forEach((p) => p.destroy());
    parts = [];
    pinned = false;
  };
  const open = () => {
    if (parts.length) return;
    covered.add(scene);
    const plan = schedule(state);
    const add = <T extends Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle>(part: T): T => {
      part.setDepth(part.type === 'Text' ? 21 : 20);
      parts.push(part);
      return part;
    };
    add(scene.add.rectangle(8, 32, 624, 208, 0x2c0a16).setOrigin(0).setStrokeStyle(2, 0xffd94f));
    add(label(scene, 20, 40, '전체 일정', '#ffd94f'));
    add(label(scene, 620, 40, `남은 행동 턴 ${plan.turnsLeft}`, '#ffd94f').setOrigin(1, 0));
    plan.semesters.forEach((s, i) => {
      const x = 20 + i * 76;
      add(scene.add.rectangle(x, 60, 70, 24, s.status === 'now' ? 0xffd94f : s.status === 'done' ? 0x5c2234 : 0x7a2440).setOrigin(0));
      add(label(scene, x + 35, 72, s.status === 'done' ? `✓ ${s.name}` : s.name, s.status === 'now' ? '#32101c' : '#fff0f2').setOrigin(0.5));
    });
    add(label(scene, 20, 96, '이번 학기에 남은 단계', '#ffc4cf'));
    const steps = add(label(scene, 20, 112, plan.remaining, '#fff0f2', 12, 600));
    add(label(scene, 20, steps.y + steps.height + 10, '앞으로의 주요 일정', '#ffc4cf'));
    plan.upcoming.forEach((text, i) => add(label(scene, 20, steps.y + steps.height + 26 + i * 15, text)));
  };
  const toggle = () => {
    if (pinned) return close();
    open();
    pinned = true;
  };

  const zone = scene.add.zone(0, 0, 200, 30).setOrigin(0).setInteractive({ cursor: POINT });
  zone.on('pointerover', open);
  zone.on('pointerout', () => leave());
  zone.on('pointerdown', toggle);
  // 캔버스 밖으로 바로 나가면 pointerout이 오지 않는다
  const leave = () => {
    if (!pinned) close();
  };
  scene.input.on('gameout', leave);
  scene.events.once('shutdown', () => scene.input.off('gameout', leave));
  const keyboard = scene.input.keyboard!;
  keyboard.addCapture('TAB'); // 브라우저가 초점을 옮기지 않게
  keyboard.on('keydown-TAB', toggle);
  keyboard.on('keydown-ESC', close);
}
