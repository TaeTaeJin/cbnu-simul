import Phaser from 'phaser';
import { newGame, reduce } from '../../core';
import type { TraitId } from '../../core/types';
import { TRAITS } from '../../data/traits';
import { loadDex } from '../dexStore';
import { traitHint, traitOpen } from '../traits';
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

  create({ state, sub }: SceneData): void {
    if (sub === 'trait') return this.traits(state);
    addCampus(this, false, 96, 250);
    panel(this, 190, 16, 434, 294);
    label(this, 206, 28, '캐릭터 생성', '#ffd94f', 24);
    label(this, 206, 58, `직군 성향: ${JOB[state.jobTrait]} / ${state.personality === 'extro' ? '외향형' : '내향형'}`);
    const { name, good, bad } = TRAITS[state.trait];
    label(this, 206, 74, state.trait === 'plain' ? `입학 특성: ${name}` : `입학 특성: ${name}\n+ ${good} / - ${bad}`, '#8fe0a0');
    // 막대 눈금은 성향 보너스를 더한 시작 최댓값 기준
    const full = START.abilityMax + 1;
    (Object.keys(ABILITY) as (keyof typeof ABILITY)[]).forEach((id, i) => {
      const y = 118 + i * 23;
      const value = state.abilities[id];
      label(this, 206, y, ABILITY[id]);
      this.add.rectangle(310, y + 1, 260, 12, 0x5c2234).setOrigin(0);
      this.add.rectangle(310, y + 1, (260 * value) / full, 12, 0xffc4cf).setOrigin(0);
      label(this, 586, y, String(value));
    });
    menu(this, [
      { text: '입학하기', help: '이 능력치와 성향으로 시작합니다.', run: () => act(this, state, { type: 'next' }) },
      {
        text: '다시 뽑기',
        help: '능력치와 성향을 새로 뽑습니다.',
        run: () => { // 성별과 특성은 그대로 둔다
          const fresh = reduce(newGame(randomSeed()), { type: 'setGender', gender: state.gender }).state;
          show(this, state.trait === 'plain' ? fresh : reduce(fresh, { type: 'setTrait', trait: state.trait }).state);
        },
      },
      ...(['m', 'f'] as const).map((gender) => ({
        text: `${state.gender === gender ? '✓ ' : ''}${gender === 'm' ? '남자' : '여자'}`,
        help: '캐릭터 그림만 바뀝니다. 능력치와 규칙은 같습니다.',
        run: () => act(this, state, { type: 'setGender', gender }),
      })),
      { text: '입학 특성', help: '장단점이 하나씩 있는 특성을 고릅니다. 엔딩을 볼 때마다 새 특성이 열립니다.', run: () => this.scene.restart({ state, sub: 'trait' }) },
    ], 104, 320, 100, 28, 5);
  }

  /** 입학 특성 고르기 (D161). 잠긴 것은 어떤 엔딩에서 열리는지 힌트만 준다 */
  private traits(state: SceneData['state']): void {
    addCampus(this, false, 96, 250);
    const dex = loadDex();
    const ids = Object.keys(TRAITS) as TraitId[];
    const count = ids.filter((id) => traitOpen(id, dex)).length;
    panel(this, 8, 8, 624, 304);
    label(this, 20, 16, '입학 특성', '#ffd94f', 24);
    label(this, 620, 22, `열린 특성 ${count} / ${ids.length} · 엔딩을 볼 때마다 열립니다`, '#ffc4cf').setOrigin(1, 0);
    const back = () => this.scene.restart({ state, sub: undefined });
    menu(this, [
      ...ids.map((id) => {
        const { name, good, bad } = TRAITS[id];
        const open = traitOpen(id, dex);
        return {
          text: open ? `${state.trait === id ? '✓ ' : ''}${name}\n＋ ${good}\n－ ${bad}` : `잠김\n힌트: ${traitHint(id)}`,
          help: open ? `${name}으로 입학합니다.`.replace('으로', '(으)로') : `도감의 힌트: ${traitHint(id)}`,
          enabled: open && state.trait !== id,
          why: open ? '지금 고른 특성입니다' : '힌트의 엔딩을 보면 열립니다',
          run: () => act(this, state, { type: 'setTrait', trait: id }),
        };
      }),
      { text: '돌아가기', help: '캐릭터 생성으로 돌아갑니다. (Esc)', run: back },
    ], 14, 46, 200, 62, 3, false, 356);
    this.input.keyboard!.on('keydown-ESC', back);
  }
}
