// 엔딩 도감(D23, D121). 못 본 엔딩은 이름을 가리고 힌트 한 줄만 준다.
import Phaser from 'phaser';
import type { GameState } from '../../core/types';
import { ENDINGS } from '../../data/endings';
import { addCampus } from '../campus';
import { loadDex } from '../dexStore';
import { drawEnding, ENDING_ART } from '../endingArt';
import { STILL } from '../effects';
import { label, menu, panel } from '../menu';
import { show } from '../play';
import { traitOf } from '../traits';
import { TRAITS } from '../../data/traits';

export class Dex extends Phaser.Scene {
  constructor() {
    super('dex');
  }

  create({ back }: { back?: GameState }): void {
    addCampus(this);
    const { seen, clears } = loadDex();
    panel(this, 8, 6, 624, 310).setFillStyle(0x2c0a16, 0.97);
    label(this, 20, 12, '엔딩 도감', '#ffd94f', 24);
    label(this, 620, 18, `본 엔딩 ${seen.length} / ${ENDINGS.length} · 끝낸 판 ${clears}`, '#ffc4cf').setOrigin(1, 0);
    ENDINGS.forEach(({ id, name, hint }, i) => {
      const x = 18 + (i % 4) * 153;
      const y = 46 + Math.floor(i / 4) * 89;
      const known = seen.includes(id);
      this.add.rectangle(x, y, 146, 84, known ? 0x7a2440 : 0x1c0610).setOrigin(0).setStrokeStyle(1, 0xb8536f);
      if (known) {
        // 엔딩 그림을 작게 줄여 붙인다
        const key = `dex-${id}`;
        if (this.textures.exists(key)) this.textures.remove(key); // 성별을 바꾸면 모습도 바뀐다
        const texture = this.textures.createCanvas(key, ENDING_ART.w / 4, ENDING_ART.h / 4)!;
        texture.context.scale(0.25, 0.25);
        drawEnding(texture.context, id, STILL);
        texture.refresh();
        this.add.image(x + 73, y + 2, key).setOrigin(0.5, 0);
        label(this, x + 73, y + 60, name, '#ffd94f').setOrigin(0.5);
        label(this, x + 73, y + 75, `특성: ${TRAITS[traitOf(id)].name}`, '#8fe0a0').setOrigin(0.5);
      } else {
        label(this, x + 73, y + 24, '???', '#b8536f', 22).setOrigin(0.5);
        label(this, x + 73, y + 60, hint, '#ffc4cf', 12, 138).setOrigin(0.5).setAlign('center');
      }
    });
    const leave = () => (back ? show(this, back) : this.scene.start('title', { confirm: false }));
    menu(this, [{ text: '돌아가기', help: '이전 화면으로 갑니다. (Esc)', run: leave }], 250, 324, 140, 28, 1, false, 320);
    this.input.keyboard!.on('keydown-ESC', leave);
  }
}
