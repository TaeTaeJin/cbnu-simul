import Phaser from 'phaser';
import { newGame } from '../../core';
import { START } from '../../data/balance';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { ABILITY, JOB } from '../names';
import { act, show, type SceneData } from '../play';
import { randomSeed } from './title';

export class Create extends Phaser.Scene {
  constructor() {
    super('create');
  }

  create({ state }: SceneData): void {
    addCampus(this, false, 96, 250);
    panel(this, 190, 16, 434, 294);
    label(this, 206, 28, '캐릭터 생성', '#ffd94f', 24);
    label(this, 206, 62, `직군 성향: ${JOB[state.jobTrait]} / ${state.personality === 'extro' ? '외향형' : '내향형'}`);
    // 막대 눈금은 성향 보너스를 더한 시작 최댓값 기준
    const full = START.abilityMax + 1;
    (Object.keys(ABILITY) as (keyof typeof ABILITY)[]).forEach((id, i) => {
      const y = 92 + i * 24;
      const value = state.abilities[id];
      label(this, 206, y, ABILITY[id]);
      this.add.rectangle(310, y + 1, 260, 12, 0x5c2234).setOrigin(0);
      this.add.rectangle(310, y + 1, (260 * value) / full, 12, 0xffc4cf).setOrigin(0);
      label(this, 586, y, String(value));
    });
    menu(this, [
      { text: '입학하기', run: () => act(this, state, { type: 'next' }) },
      { text: '다시 뽑기', run: () => show(this, newGame(randomSeed())) },
    ], 248, 320, 156, 28, 2);
  }
}
