import Phaser from 'phaser';
import { availableActions, vacationBlock, vacationPicksLeft } from '../../core';
import type { VacationId } from '../../core/types';
import { VACATION, WINTER_BONUS, type VacationEffect } from '../../data/balance';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { ABILITY, EXP, VACATION_NAME, semesterName } from '../names';
import { act, type SceneData } from '../play';

const STAT: Record<string, string> = { ...ABILITY, ...EXP, tag: '직군 태그', fatigue: '피로', mental: '멘탈', money: '머니' };

const gains = (effect: object): string => Object.entries(effect as Record<string, number>)
  .map(([id, v]) => `${STAT[id]}${v > 0 ? '+' : ''}${v}`).join(' ');

function effects({ award, ...rest }: VacationEffect): string {
  if (!award) return gains(rest);
  const { chance, ...prize } = award;
  return `${gains(rest)} · ${Math.round(chance * 100)}% ${gains(prize)}`;
}

/** 방학 카드 고르기. 여름은 두 장, 겨울은 한 장(D79, D90). */
export class Vacation extends Phaser.Scene {
  constructor() {
    super('vacation');
  }

  create({ state, message, banner }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const winter = state.semester % 2 === 1;
    const season = winter ? '겨울' : '여름';
    const left = vacationPicksLeft(state);
    panel(this, 100, 6, 440, 108).setFillStyle(0x2c0a16, 1);
    label(this, 320, 24, `${season}방학`, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 48, `${semesterName(state.semester)} 학기가 끝났습니다. ${left}장 더 고르세요.  보유 머니 ${state.money}`).setOrigin(0.5);
    if (winter) label(this, 320, 66, `겨울에는 무엇을 골라도 ${effects(WINTER_BONUS)}`, '#ffc4cf').setOrigin(0.5);
    label(this, 320, 84, banner ?? '', '#ffd94f', 12, 424).setOrigin(0.5);
    label(this, 320, 102, message ?? '', '#ffc4cf', 12, 424).setOrigin(0.5);

    const items: MenuItem[] = state.vacationCards.map((card: VacationId) => {
      const { cost, needsCoding } = VACATION[card];
      const change = effects(VACATION[card][winter ? 'winter' : 'summer']);
      const block = vacationBlock(state, card);
      const why = block === 'picked' ? ' (골랐음)' : block === 'money' ? ' (머니 부족)' : block === 'coding' ? ` (코딩 ${needsCoding} 필요)` : '';
      return {
        text: `${VACATION_NAME[card]}${cost ? `  머니-${cost}` : ''}${why}\n${change}`,
        help: `${season}방학 동안 ${VACATION_NAME[card]}.\n${change}${cost ? ` · 머니-${cost}` : ''}`,
        enabled: block === null,
        run: () => act(this, state, { type: 'vacation', card }),
      };
    });
    // 고를 수 있는 카드가 하나도 없을 때만 넘어간다
    if (availableActions(state).some((a) => a.type === 'next')) {
      items.push({ text: '다음 학기로', help: '고를 수 있는 카드가 없습니다.', run: () => act(this, state, { type: 'next' }) });
    }
    menu(this, items, 100, 120, 440, 36, 1, true, 116); // 설명은 카드를 가리지 않게 위에
  }
}
