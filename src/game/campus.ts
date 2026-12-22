import type Phaser from 'phaser';
import { setSign } from './art';
import { effectsOn, STILL } from './effects';
import { drawScenery, drawWipe } from './rooms';
import { HEIGHT, WIDTH } from './scale';
import type { Scenery } from './scenery';

const WIPE_MS = 450;
let shown: Scenery = 'campus';
let changedAt = -WIPE_MS;

/** OS의 "움직임 줄이기". 화면 전환에만 쓴다(D97). */
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 움직이는 배경을 장면에 깐다. 장소가 바뀌면 짧은 픽셀 전환을 넣는다. down은 캐릭터의 멘헤라 표시. */
export function addCampus(scene: Phaser.Scene, down = false, heroX = 300, heroY = 264, place: Scenery = 'campus', sign = true): void {
  const key = 'campus';
  const texture = scene.textures.exists(key)
    ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture)
    : scene.textures.createCanvas(key, WIDTH, HEIGHT)!;
  scene.add.image(0, 0, key).setOrigin(0);
  if (place !== shown) {
    shown = place;
    changedAt = reducedMotion() ? -WIPE_MS : scene.game.loop.time;
  }
  if (!effectsOn()) changedAt = -WIPE_MS; // 멈춘 화면에 전환 그림이 남지 않게
  const draw = (time: number) => {
    setSign(sign);
    drawScenery(texture.context, time / 1000, place, down, heroX, heroY);
    const left = 1 - (time - changedAt) / WIPE_MS;
    if (left > 0) drawWipe(texture.context, Math.min(1, left));
    texture.refresh();
  };
  if (!effectsOn()) return draw(STILL * 1000); // 배경과 캐릭터를 한 장면으로 멈춘다(D104)
  // scene.time.now는 장면이 도는 동안만 갱신돼 create()에서는 옛 시각이다.
  draw(scene.game.loop.time);
  scene.events.on('update', draw);
  scene.events.once('shutdown', () => scene.events.off('update', draw));
}
