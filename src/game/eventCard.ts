// 랜덤 이벤트 카드(D11, D131). 행동 턴이 시작될 때 뜨고, 하나를 골라야 다른 행동을 할 수 있다.
import type Phaser from 'phaser';
import { availableActions } from '../core';
import type { AbilityId, EventDef, EventId, ExpId, GameState } from '../core/types';
import { EVENTS } from '../data/events';
import { COMPANIONS, companionOf, riderLine } from './companions';
import { label, menu, panel, type MenuItem } from './menu';
import { ABILITY, EXP } from './names';
import { act, type SceneData } from './play';

type Effect = EventDef['choices'][number]['effect'];

const WORD: Record<string, string> = { ap: 'AP', money: '머니', fatigue: '피로', mental: '멘탈', readiness: '전 과목 준비도' };

export const effectText = (effect: Effect): string => Object.entries(effect)
  .map(([id, v]) => `${WORD[id] ?? EXP[id as ExpId] ?? ABILITY[id as AbilityId]}${v! > 0 ? '+' : ''}${v}`).join(' ');

/** 카드에 나오는 사람의 말. 동료는 저장에 남는 값으로 정해진다 */
const SAYS: Partial<Record<EventId, string>> = {
  seniorMeal: '나도 같이 가도 되지?',
  gameNight: '오늘 딱 한 판만! 진짜로.',
  serverDown: '서버가 안 열려… 어떡하지?',
  clubShow: '발표할 사람 진짜 없어?',
  juniorAsk: '후배 왔어. 너 포인터 잘 알잖아.',
  festival: '부스 구경 가자!',
  firstSnow: '눈 온다! 창밖 좀 봐.',
  ghostMember: '',
};

/** 8×8 도트 그림. '#'은 진한 색, '+'는 밝은 색 */
const ART: Record<EventId, [string, string, string]> = {
  seniorMeal: ['#d98c4a', '#fffdf3', '..++++..|.++++++.|########|#++++++#|.######.|..####..|........|........'],
  laptop: ['#3a3a46', '#8fd0ff', '.######.|.#++++#.|.#++#+#.|.#+#++#.|.######.|########|########|........'],
  cold: ['#8fa8b0', '#d8404a', '...##...|...##...|...#+...|...#+...|...#+...|..#++#..|..#++#..|...##...'],
  eventStaff: ['#b3213f', '#fffdf3', '#......#|.#....#.|..#..#..|..####..|..#++#..|..#++#..|..####..|........'],
  gameNight: ['#4a3a6a', '#ffd94f', '........|.######.|########|##+##+##|#+++##+#|##+#####|##....##|........'],
  ghostMember: ['#8b90a0', '#fffdf3', '..####..|.######.|.#+##+#.|.######.|.######.|.######.|.#.##.#.|........'],
  scholarship: ['#7aa05a', '#ffd94f', '########|#++++++#|#++##++#|#+####+#|#++##++#|#++++++#|########|........'],
  serverDown: ['#3b3f55', '#d8404a', '########|#++####|########|........|########|#++####|########|...##...'],
  festival: ['#d9702e', '#ffd94f', '...##...|..####..|.#++++#.|#++++++#|########|.#....#.|.#....#.|.#....#.'],
  heatWave: ['#d8404a', '#ffd94f', '#..##..#|..++++..|.++++++.|#++++++#|#++++++#|.++++++.|..++++..|#..##..#'],
  clubShow: ['#7a2440', '#ffd94f', '..####..|..#++#..|..#++#..|..####..|.#.##.#.|..####..|...##...|.######.'],
  ossIssue: ['#3a2b28', '#9ee6a8', '#.####.#|.#++++#.|..####..|########|..#++#..|##++++##|..####..|.#....#.'],
  juniorAsk: ['#4a6fa5', '#fffdf3', '..####..|.##++##.|.....##.|....##..|...##...|...##...|........|...##...'],
  firstSnow: ['#4a7f9c', '#fffdf3', '#..##..#|.#.++.#.|..#++#..|#++##++#|#++##++#|..#++#..|.#.++.#.|#..##..#'],
};

function picture(scene: Phaser.Scene, id: EventId, x: number, y: number): void {
  const [dark, light, rows] = ART[id];
  const color = (hex: string) => Number.parseInt(hex.slice(1), 16);
  scene.add.rectangle(x - 6, y - 6, 60, 60, 0xfff0f2).setOrigin(0);
  rows.split('|').forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== '.') scene.add.rectangle(x + i * 6, y + j * 6, 6, 6, color(c === '#' ? dark : light)).setOrigin(0);
  }));
}

export function eventCard(scene: Phaser.Scene, data: SceneData): void {
  const { state } = data;
  const card = EVENTS.find((e) => e.id === state.event)!;
  const says = SAYS[card.id];
  const quote = says === undefined ? ''
    : card.id === 'ghostMember' ? quoteOf(riderLine(state))
    : quoteOf({ name: COMPANIONS[companionOf(state)].name, line: says });

  panel(scene, 80, 36, 480, 208).setFillStyle(0x2c0a16, 1).setStrokeStyle(3, 0xffd94f);
  label(scene, 320, 58, card.title, '#ffd94f', 24).setOrigin(0.5);
  picture(scene, card.id, 106, 94);
  const text = label(scene, 180, 92, card.text, '#fff0f2', 12, 360).setLineSpacing(5);
  label(scene, 180, 98 + text.height, quote, '#ffc4cf', 12, 360);
  label(scene, 320, 164, data.banner ?? '', '#ffd94f', 12, 456).setOrigin(0.5, 0).setAlign('center');
  label(scene, 320, 228, 'AP를 쓰는 선택은 효과에 적혀 있습니다. 하나를 골라야 합니다.', '#b8959f').setOrigin(0.5);

  const actions = availableActions(state);
  const items = card.choices.map(({ label: name, effect, check }, choice): MenuItem => {
    const test = check ? `${ABILITY[check.ability]} ${check.min} 이상(지금 ${Math.floor(state.abilities[check.ability])}), 실패하면 ${effectText(check.fail)}` : '';
    return {
      text: `${name}\n${effectText(effect)}${check ? ` · ${ABILITY[check.ability]} ${check.min}+` : ''}`,
      help: [`${name}: ${effectText(effect)}`, test].filter(Boolean).join('\n'),
      enabled: actions.some((a) => a.type === 'event' && a.choice === choice),
      why: '머니가 모자랍니다',
      run: () => act(scene, state, { type: 'event', choice: choice as 0 | 1 }),
    };
  });
  menu(scene, items, 80, 256, 238, 44, 2, false, 252);
}

const quoteOf = ({ name, line }: { name: string; line: string }): string => `${name}: "${line}"`;

/** 고른 결과의 배너 */
export function eventBanner(id: EventId, choice: 0 | 1, success: boolean, state: GameState): string {
  const card = EVENTS.find((e) => e.id === id)!;
  const { label: name, effect, check } = card.choices[choice];
  const failed = !success && check;
  const ability = failed ? ` · ${ABILITY[check.ability]} ${Math.floor(state.abilities[check.ability])}/${check.min}로 실패` : '';
  return `★ ${card.title}: ${name}${ability} · ${effectText(failed ? check.fail : effect)}`;
}
