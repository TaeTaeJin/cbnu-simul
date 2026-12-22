import Phaser from 'phaser';
import { availableActions } from '../../core';
import type { VacationId } from '../../core/types';
import { VACATION, WINTER_BONUS } from '../../data/balance';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { ABILITY, EXP, VACATION_NAME, semesterName } from '../names';
import { act, type SceneData } from '../play';

const STAT: Record<string, string> = { ...ABILITY, ...EXP, tag: '직군 태그', fatigue: '피로', mental: '멘탈', money: '머니' };

const effects = (effect: object): string =>
  Object.entries(effect as Record<string, number>).map(([id, v]) => `${STAT[id]}${v > 0 ? '+' : ''}${v}`).join(' ');

/** 방학 카드 중 하나를 고른다(D79) */
export class Vacation extends Phaser.Scene {
  constructor() {
    super('vacation');
  }

  create({ state, message }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const winter = state.semester % 2 === 1;
    const season = winter ? '겨울' : '여름';
    panel(this, 100, 12, 440, 96).setFillStyle(0x2c0a16, 1);
    label(this, 320, 32, `${season}방학`, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 58, `${semesterName(state.semester)} 학기가 끝났습니다. 하나를 고르세요.  보유 ${state.money}머니`).setOrigin(0.5);
    if (winter) label(this, 320, 76, `겨울에는 무엇을 골라도 ${effects(WINTER_BONUS)}`, '#ffc4cf').setOrigin(0.5);
    label(this, 320, 94, message ?? '', '#ffc4cf', 12, 424).setOrigin(0.5);

    const actions = availableActions(state);
    menu(this, state.vacationCards.map((card: VacationId) => {
      const { cost } = VACATION[card];
      const change = effects(VACATION[card][winter ? 'winter' : 'summer']);
      const can = actions.some((a) => a.type === 'vacation' && a.card === card);
      const price = cost ? `  ${cost}머니${can ? '' : ' (금전 부족)'}` : '';
      return {
        text: `${VACATION_NAME[card]}${price}\n${change}`,
        help: `${season}방학 동안 ${VACATION_NAME[card]}.\n${change}${cost ? ` · ${cost}머니` : ''}`,
        enabled: can,
        run: () => act(this, state, { type: 'vacation', card }),
      };
    }), 150, 130, 440, 44, 1, true, 354);
  }
}
