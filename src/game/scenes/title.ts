import Phaser from 'phaser';
import { newGame } from '../../core';
import { addCampus } from '../campus';
import { label, menu } from '../menu';
import { show } from '../play';

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0];

export class Title extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create(): void {
    addCampus(this);
    this.add.rectangle(320, 40, 360, 52, 0x2c0a16, 0.9);
    label(this, 320, 40, '대학생활 로그라이크', '#fff0f2', 24).setOrigin(0.5);
    menu(this, [{ text: '새 게임', run: () => show(this, newGame(randomSeed())) }], 250, 320, 140, 28);
  }
}
