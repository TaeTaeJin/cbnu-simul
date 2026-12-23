import type Phaser from 'phaser';
import { HEIGHT, WIDTH, placeCanvas } from './scale';

/**
 * 게임 캔버스를 실제 픽셀에 맞춰 놓는다. 배율이 2.5배처럼 정수가 아니면 도트 굵기가 2칸과 3칸으로 섞여
 * 깨져 보이므로, 정수배로 키운 사본을 부드럽게 줄여 위에 겹친다(D155). 입력은 아래의 원래 캔버스가 받는다.
 */
export function fitDisplay(game: Phaser.Game): void {
  const copy = document.createElement('canvas');
  const g = copy.getContext('2d')!;
  let last = '';
  Object.assign(copy.style, { position: 'fixed', pointerEvents: 'none', imageRendering: 'auto', display: 'none' });
  game.canvas.style.position = 'fixed';
  game.canvas.after(copy);

  game.events.on('postrender', () => {
    const p = placeCanvas(window.innerWidth, window.innerHeight, window.devicePixelRatio);
    const key = JSON.stringify(p);
    if (key !== last) {
      last = key;
      game.scale.setZoom(p.zoom);
      for (const { style } of [game.canvas, copy]) Object.assign(style, { left: `${p.left}px`, top: `${p.top}px` });
      Object.assign(copy.style, { width: `${WIDTH * p.zoom}px`, height: `${HEIGHT * p.zoom}px`, display: p.copy ? 'block' : 'none' });
      copy.width = WIDTH * (p.copy || 1);
      copy.height = HEIGHT * (p.copy || 1);
      g.imageSmoothingEnabled = false; // 크기를 바꾸면 초기화된다
      game.scale.refresh(); // 옮긴 자리로 마우스 좌표를 다시 잡는다
    }
    // WebGL 그림은 그린 직후에만 읽을 수 있어 postrender에서 옮긴다
    if (p.copy) g.drawImage(game.canvas, 0, 0, copy.width, copy.height);
  });
}
