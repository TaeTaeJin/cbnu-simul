import Phaser from 'phaser';
import type { GameState } from '../../core/types';
import type { Season } from '../look';
import { setSeason } from '../art';
import { addCampus } from '../campus';
import { effectsOn, STILL } from '../effects';
import { drawEnding, ENDING_ART } from '../endingArt';
import { label } from '../menu';
import { creditSections, type Line } from './creditText';

const SECONDS = 25; // 끝까지 올라가는 시간
const HOLD = 3; // 마지막 줄을 멈춰 두는 시간
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const PAGE_MS = 4000; // 효과를 껐을 때 한 쪽을 보여 주는 시간

/** 엔딩에서 타이틀로 가는 길에 저절로 올라간다. 아무 키나 클릭으로 바로 넘긴다 */
export class Credits extends Phaser.Scene {
  private tick?: (seconds: number) => void;

  constructor() {
    super('credits');
  }

  create({ state }: { state?: GameState }): void {
    setSeason('spring');
    addCampus(this, false, 60, 250);
    this.add.rectangle(0, 0, 640, 360, 0x14040a, 0.78).setOrigin(0);
    let center = 320;
    if (state?.ending) {
      const key = 'credits-art';
      if (this.textures.exists(key)) this.textures.remove(key);
      const art = this.textures.createCanvas(key, ENDING_ART.w, ENDING_ART.h)!;
      drawEnding(art.context, state.ending, STILL);
      art.refresh();
      this.add.rectangle(20, 76, ENDING_ART.w + 8, ENDING_ART.h + 8, 0xfff0f2).setOrigin(0);
      this.add.image(24, 80, key).setOrigin(0);
      center = 472;
    }
    label(this, 8, 350, '아무 키나 누르면 넘어갑니다', '#b8959f').setOrigin(0, 1).setDepth(2); // 글이 지나가지 않는 왼쪽 아래

    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      this.scene.start('title', { confirm: false });
    };
    // 앞 화면에서 누른 클릭과 키가 이어져 바로 넘어가지 않게
    this.time.delayedCall(400, () => {
      this.input.on('pointerdown', leave);
      this.input.keyboard!.on('keydown', leave);
    });

    const sections = creditSections(state);
    const draw = (section: Line[], top: number) => {
      let y = top;
      const made = section.map(([text, size = 12, color = '#fff0f2']) => {
        const words = label(this, center, y, text, color, size, center === 320 ? 560 : 300).setOrigin(0.5, 0).setAlign('center');
        y += words.height + 6;
        return words;
      });
      return { made, bottom: y };
    };
    if (!effectsOn()) { // 움직이지 않고 한 쪽씩
      let shown: Phaser.GameObjects.Text[] = [];
      const page = (i: number) => {
        shown.forEach((t) => t.destroy());
        if (i >= sections.length) return leave();
        shown = draw(sections[i], 130).made;
        this.time.delayedCall(PAGE_MS, () => page(i + 1));
      };
      this.tick = undefined;
      return page(0);
    }
    const roll = this.add.container(0, 0);
    let y = 200; // 첫 제목은 처음부터 보인다
    let last = y;
    for (const section of sections) {
      last = y;
      const { made, bottom } = draw(section, y);
      roll.add(made);
      y = bottom + 44;
    }
    const distance = last - 150; // 마지막 인사가 가운데쯤에 멈춘다
    this.tick = (t) => {
      const at = Math.min(1, t / SECONDS);
      roll.y = -Math.round(distance * at);
      setSeason(SEASONS[Math.min(3, Math.floor(at * 4))]);
      if (t > SECONDS + HOLD) leave();
    };
    this.elapsed = 0;
  }

  private elapsed = 0;

  update(_: number, delta: number): void {
    this.elapsed += Math.min(delta, 100) / 1000;
    this.tick?.(this.elapsed);
  }
}
