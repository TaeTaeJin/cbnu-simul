import Phaser from 'phaser';
import { availableActions, vacationBlock, vacationPicksLeft } from '../../core';
import { creditLine } from '../semesterStart';
import type { VacationId } from '../../core/types';
import { GRADUATION, VACATION, WINTER_BONUS, type VacationEffect } from '../../data/balance';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { ABILITY, EXP, VACATION_NAME, semesterName } from '../names';
import { act, type SceneData } from '../play';

const STAT: Record<string, string> = { ...ABILITY, ...EXP, tag: '직군 태그', fatigue: '피로', mental: '멘탈', money: '머니' };

/** 수치 말고 하는 일이 있는 카드(D44, D108) */
const DOES: Partial<Record<VacationId, string>> = {
  seasonal: `F 재수강 ${GRADUATION.seasonalRetakes}과목, 없으면 교양 ${GRADUATION.seasonalCredits}학점`,
  capstoneFix: '캡스톤Ⅰ 보완 발표(C+)',
};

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
    addCampus(this, state.menhera, 60, 250, 'campus', false);
    const winter = state.semester % 2 === 1;
    const season = winter ? '겨울' : '여름';
    const left = vacationPicksLeft(state);
    panel(this, 100, 6, 440, 108).setFillStyle(0x2c0a16, 1);
    label(this, 320, 24, `${season}방학`, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 48, `${semesterName(state.semester)} 학기가 끝났습니다. ${left}장 더 고르세요.  보유 머니 ${state.money}`).setOrigin(0.5);
    label(this, 320, 66, `${winter ? `겨울 공통 ${effects(WINTER_BONUS)} · ` : ''}${creditLine(state, true)}`, '#ffc4cf', 12, 432).setOrigin(0.5);
    label(this, 320, 84, banner ?? '', '#ffd94f', 12, 424).setOrigin(0.5);
    label(this, 320, 102, message ?? '', '#ffc4cf', 12, 424).setOrigin(0.5);

    // 계절학기는 뽑은 카드와 별도다. 캡스톤 보완이 걸린 방학에는 그것뿐이다
    const cards: VacationId[] = state.vacationCards.includes('capstoneFix') ? state.vacationCards : [...state.vacationCards, 'seasonal'];
    const items: MenuItem[] = cards.map((card) => {
      const { cost, needsCoding } = VACATION[card];
      const change = [DOES[card], effects(VACATION[card][winter ? 'winter' : 'summer'])].filter(Boolean).join(' · ');
      const block = vacationBlock(state, card);
      const why = block === 'picked' ? ' (골랐음)' : block === 'money' ? ' (머니 부족)' : block === 'coding' ? ` (코딩 ${needsCoding} 필요)` : '';
      return {
        text: `${VACATION_NAME[card]}${cost ? `  머니-${cost}` : ''}${why}\n${change}`,
        help: `${season}방학 동안 ${VACATION_NAME[card]}.\n${change}${cost ? ` · 머니-${cost}` : ''}`,
        enabled: block === null,
        run: () => act(this, state, { type: 'vacation', card }, { message, banner }),
      };
    });
    // 고를 수 있는 카드가 하나도 없을 때만 넘어간다
    if (availableActions(state).some((a) => a.type === 'next')) {
      items.push({ text: '다음 학기로', help: '고를 수 있는 카드가 없습니다.', run: () => act(this, state, { type: 'next' }) });
    }
    menu(this, items, 100, 120, 440, items.length > 6 ? 30 : items.length > 5 ? 34 : 36, 1, true, 116); // 설명은 카드를 가리지 않게 위에
  }
}
