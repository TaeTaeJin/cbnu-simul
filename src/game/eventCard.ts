// 랜덤 이벤트 카드(D11, D131). 행동 턴이 시작될 때 뜨고, 하나를 골라야 다른 행동을 할 수 있다.
import type Phaser from 'phaser';
import { eventOptions, reduce } from '../core';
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

/** 골랐을 때 실제로 바뀌는 값. 문턱 위의 감속까지 보이게 코어의 reduce로 미리 해 본다 */
export function actualEffect(state: GameState, choice: 0 | 1): string {
  const { effect } = eventOptions(state)[choice];
  const { state: next, events } = reduce(state, { type: 'event', choice });
  const { check, gamble } = EVENTS.find((e) => e.id === state.event)!.choices[choice];
  const passed = events.some((e) => e.type === 'eventResult' && e.success);
  const shown = passed ? effect : (gamble ?? check)!.fail;
  const signed = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 10) / 10}`;
  return Object.keys(shown).map((id) => {
    if (id === 'readiness') {
      const gains = next.courses.flatMap((p, i) => (p.readiness === null ? [] : [p.readiness - state.courses[i].readiness!]));
      const low = Math.min(...gains);
      const high = Math.max(...gains);
      return `${WORD.readiness}${signed(low)}${Math.abs(high - low) >= 0.05 ? `~${signed(high)}` : ''}`;
    }
    const value = (s: GameState): number => (id === 'ap' || id === 'money' || id === 'fatigue' || id === 'mental' ? s[id]
      : id in s.exp ? s.exp[id as ExpId] : s.abilities[id as AbilityId]);
    return `${WORD[id] ?? EXP[id as ExpId] ?? ABILITY[id as AbilityId]}${signed(value(next) - value(state))}`;
  }).join(' ');
}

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
  weekendHack: '나 벌써 신청했어. 너도 이름 쓴다?',
  examRumor: '선배한테 들었는데… 진짜일까?',
  speechSub: '너밖에 없어. 부탁해!',
  juniorReturn: '후배가 너 찾더라. 표정이 밝던데?',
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
  weekendHack: ['#4a3a6a', '#9ee6a8', '#......#|########|#++++++#|#+#++#+#|#++##++#|#++++++#|########|..####..'],
  resale: ['#5b3326', '#8fd0ff', '########|#++++++#|#+++#++#|#++#+++#|#+++#++#|########|...##...|.######.'],
  examRumor: ['#8b90a0', '#fffdf3', '.######.|#++++++#|#+#+#+##|#++++++#|.######.|...##...|..##....|.##.....'],
  labDoor: ['#8a5e44', '#ffd94f', '.######.|.#++++#.|.#++++#.|.#++++#.|.#++#+#.|.#++++#.|.#++++#.|########'],
  speechSub: ['#3b3f55', '#d8404a', '..####..|..#++#..|..#++#..|..####..|.#.##.#.|..####..|...##...|..####..'],
  portfolio: ['#b3213f', '#fffdf3', '.######.|.#++++#.|.#+##+#.|.#++++#.|.#+##+#.|.#+#++#.|.#++++#.|.######.'],
  ghostReturn: ['#8b90a0', '#d98c4a', '..####..|.######.|.#+##+#.|.######.|.######.|.#++++#.|..####..|...##...'],
  labSeminar: ['#2f5548', '#eaf5ea', '########|#++++++#|#+#+##+#|#++++++#|#+##+#+#|#++++++#|########|.#....#.'],
  juniorReturn: ['#7aa05a', '#fffdf3', '...##...|..####..|.######.|########|.#++++#.|.#++++#.|.######.|........'],
  prMerged: ['#4a6fa5', '#9ee6a8', '.##..##.|.##..##.|..#..#..|..#..#..|..####..|...##...|..#++#..|..####..'],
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
  const options = eventOptions(state);
  const rules = card.choices.flatMap(({ label: name, effect, check, gamble }, i) => (gamble
    ? [`${name}: ${percent(options[i].chance!)} 확률로 ${effectText(effect)}\n실패하면 ${effectText(gamble.fail)} (${ABILITY[gamble.ability]}이 높을수록 잘 풀린다)`] : check
    ? [`${name}: ${ABILITY[check.ability]} ${check.min} 이상이면 ${effectText(effect)}, 아니면 ${effectText(check.fail)} (지금 ${Math.floor(state.abilities[check.ability])})`] : []));
  label(scene, 320, 204, rules.join('\n'), '#fff0f2', 12, 456).setOrigin(0.5).setAlign('center');
  label(scene, 320, 228, 'AP를 쓰는 선택은 효과에 적혀 있습니다. 하나를 골라야 합니다.', '#b8959f').setOrigin(0.5);

  const items = card.choices.map(({ label: name, check, gamble }, choice): MenuItem => {
    const { effect, blocked, short, chance } = options[choice];
    const c = choice as 0 | 1;
    const result = gamble ? `성공 ${percent(chance!)}, 실패하면 손해` : blocked ? effectText(effect) : actualEffect(state, c); // 위험한 선택은 결과를 미리 알려 주지 않는다
    const ability = check ? Math.floor(state.abilities[check.ability]) : 0;
    const note = [
      check ? (ability >= check.min ? `${ABILITY[check.ability]} ${check.min}+` : `${ABILITY[check.ability]} ${ability}/${check.min} 실패`) : '',
      short ? 'AP 부족' : '',
    ].filter(Boolean).join(' · ');
    return {
      text: `${name}\n${result}${note ? ` · ${note}` : ''}`,
      help: [
        `${name}: ${result}`,
        gamble ? `성공하면 ${effectText(effect)}, 실패하면 ${effectText(gamble.fail)}` : '',
        check ? `${ABILITY[check.ability]} ${check.min} 이상이면 ${effectText(effect)}, 모자라면 ${effectText(check.fail)}` : '',
        short ? 'AP가 모자라 다른 효과가 적용됩니다.' : '',
      ].filter(Boolean).join('\n'),
      enabled: blocked === null,
      why: blocked === 'ap' ? 'AP가 모자랍니다' : '머니가 모자랍니다',
      run: () => act(scene, state, { type: 'event', choice: c }),
    };
  });
  menu(scene, items, 80, 256, 238, 44, 2, false, 252);
}

const percent = (chance: number): string => `${Math.round(chance * 100)}%`;
const quoteOf = ({ name, line }: { name: string; line: string }): string => `${name}: "${line}"`;

/** 고른 결과의 배너. state는 고르기 전의 상태다 */
export function eventBanner(id: EventId, choice: 0 | 1, success: boolean, short: boolean, state: GameState): string {
  const card = EVENTS.find((e) => e.id === id)!;
  const { label: name, check, gamble } = card.choices[choice];
  const failed = !success && check;
  const why = [
    failed ? `${ABILITY[check.ability]} ${Math.floor(state.abilities[check.ability])}/${check.min}로 실패` : '',
    gamble ? (success ? '성공!' : '실패…') : '',
    short ? 'AP 부족' : '',
  ].filter(Boolean).join(' · ');
  return `★ ${card.title}: ${name}${why ? ` · ${why}` : ''} · ${actualEffect(state, choice)}`;
}
