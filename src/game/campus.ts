import type Phaser from 'phaser';
import { drawCampus, drawHero } from './art';
import { HEIGHT, WIDTH } from './scale';

/** 움직이는 캠퍼스 배경을 장면에 깐다. down은 캐릭터의 멘헤라 표시. */
export function addCampus(scene: Phaser.Scene, down = false, heroX = 300, heroY = 264): void {
  const key = 'campus';
  const texture = scene.textures.exists(key)
    ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture)
    : scene.textures.createCanvas(key, WIDTH, HEIGHT)!;
  scene.add.image(0, 0, key).setOrigin(0);
  const draw = (time: number) => {
    drawCampus(texture.context, time / 1000);
    drawHero(texture.context, heroX, heroY, time / 1000, down);
    texture.refresh();
  };
  draw(scene.time.now);
  scene.events.on('update', draw);
  scene.events.once('shutdown', () => scene.events.off('update', draw));
}
