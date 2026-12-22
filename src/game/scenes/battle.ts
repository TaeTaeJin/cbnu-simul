import Phaser from 'phaser';
import { availableActions, dodgeSpec, gradTotal, reduce, seenThrough } from '../../core';
import type { Action, Battle as Fight, GameState, SolveStyle } from '../../core/types';
import { BATTLE, MATCHUP, SEEN, SHOP, STYLES } from '../../data/balance';
import { BOSSES, PLAN, PRACTICE, SPECIALS } from '../../data/bosses';
import { COURSES } from '../../data/courses';
import { GRAD } from '../../data/final';
import { ARENA, PAPER, drawBoss, drawDodge, drawPaper, drawRoom, type Mood } from '../battle/art';
import { createDodge, step, DT, type Dodge, type Vec } from '../battle/engine';
import { BOSS_START, DODGE_HINT, PLAN_SHORT, STYLE_NAME, TONE, toneOf } from '../battle/guide';
import { px, setFace } from '../art';
import { POINT } from '../cursor';
import { effectsOn, STILL } from '../effects';
import { sfx } from '../sound';
import { ITEM_HELP } from '../help';
import { label, menu, panel, type MenuItem } from '../menu';
import { semesterName } from '../names';
import { banner, show, take, type SceneData } from '../play';
import { HEIGHT, WIDTH } from '../scale';
import { battleGuideSeen, markBattleGuideSeen } from '../tutorialSeen';

export interface BattleResult {
  score: number;
  reason: 'cleared' | 'turns' | 'down' | 'blank';
  mental: number; // 보스전 전 멘탈
  boss: number;
  exam: 'midterm' | 'final';
  checked: number; // 마지막 조각(검산)이 깎은 HP
  practice?: boolean; // 1-1 모의시험(D101)
  passed?: boolean; // 취업 전형의 통과 여부. 대학원은 합산이라 없다
  momentum?: number; // 같은 시험의 다른 과목에 더해진 점수(D112)
}
export interface BattleData extends SceneData {
  mood?: Mood;
  strike?: number; // 방금 들어간 피해. 획을 긋고 보스가 움찔한다(D97)
  result?: BattleResult;
}

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
};
const READY = 1.2; // 회피 전에 손을 옮길 시간
const RESUME = 3; // 가려졌다 돌아오면 세는 초
const PAPER_TIP = { x: ARENA.x, width: PAPER.w - 32 }; // 설명 상자는 시험지 안에

const percent = (rate: number) => `${rate >= 1 ? '+' : '-'}${Math.round(Math.abs(rate - 1) * 100)}%`;

function styleHelp(style: SolveStyle): string {
  if (style === 'solve') return '준비도와 능력치만큼 보스 HP를 깎고, 이어서 탄막을 피합니다.';
  const { damage, heal, bulletRate, bulletSpeed, hitDamage } = STYLES[style];
  const hurt = `피해 ${percent(damage)}${heal ? ` · 잃은 멘탈 ${heal} 회복` : ''}`;
  return `${hurt}\n이번 탄막: 탄 수 ${percent(bulletRate)}, 속도 ${percent(bulletSpeed)}, 맞는 피해 ${percent(hitDamage)}`;
}

/** 조각 상한까지의 예상 피해. 규칙을 다시 적지 않으려고 난수만 바꿔 reduce를 여러 번 돌려 평균한다. */
function estimate(state: GameState, command: SolveStyle | 'plan'): number {
  let sum = 0;
  for (let i = 1; i <= 16; i++) {
    const trial = { ...state, battle: { ...state.battle!, rng: Math.imul(i, 0x9e3779b9) >>> 0 } };
    const hit = reduce(trial, { type: 'battle', command }).events.find((e) => e.type === 'attack');
    sum += hit?.damage ?? 0;
  }
  return Math.round(sum / 16);
}

export class Battle extends Phaser.Scene {
  private view!: BattleData;
  private canvas!: Phaser.Textures.CanvasTexture;
  private dodge: Dodge | null = null;
  private mental!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private readonly held = new Set<string>();
  private wait = 0; // 시작·재개까지 남은 초
  private counting = false; // 재개 중이면 숫자를 센다
  private paused = false;
  private carry = 0;
  private strikeAt = -Infinity;
  private sent = false;

  constructor() {
    super('battle');
  }

  create(data: BattleData): void {
    const { state, sub = '' } = data;
    this.view = data;
    this.dodge = null;
    this.held.clear();
    this.paused = this.counting = this.sent = false;
    this.carry = 0;
    this.strikeAt = data.strike !== undefined && effectsOn() ? this.game.loop.time : -Infinity;
    if (!state.battle && sub !== 'result') return show(this, state);

    const key = 'battle';
    this.canvas = this.textures.exists(key)
      ? (this.textures.get(key) as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas(key, WIDTH, HEIGHT)!;
    this.add.image(0, 0, key).setOrigin(0);

    if (sub === 'result') this.result(data.result!);
    else this.fight(state.battle!, sub);
    this.paint(this.game.loop.time);
  }

  private fight(b: Fight, sub: string): void {
    const { state, message } = this.view;
    const boss = BOSSES[b.boss];
    const ink = '#3a2b28';
    this.status(b, b.hp);
    const paper = b.practice ? PRACTICE.name : boss.event || boss.round || toneOf(boss) === 'talk' ? boss.name : `${b.exam === 'midterm' ? '중간' : '기말'}고사`;
    label(this, 264, 13, `${semesterName(state.semester)} ${paper} ${TONE[toneOf(boss)].paper}`, ink);
    label(this, 514, 13, '정답 조각', ink).setOrigin(1, 0);

    if (b.step === 'dodge') {
      this.startDodge();
      return;
    }

    if (sub === 'guide' || (!sub && !battleGuideSeen() && b.turn === 1 && b.bossHp === BATTLE.bossHp)) {
      panel(this, 254, 56, 360, 236).setFillStyle(0x2c0a16, 1);
      label(this, 434, 76, '보스전 안내', '#ffd94f', 16).setOrigin(0.5);
      label(this, 266, 104, BOSS_START.join('\n\n'), '#fff0f2', 12, 338).setLineSpacing(5);
      label(this, 434, 278, '자세한 안내는 도움말에 있습니다.', '#ffc4cf').setOrigin(0.5);
      menu(this, [{ text: '알겠어요', help: '안내는 도움말에서 다시 볼 수 있습니다.', run: () => {
        markBattleGuideSeen();
        this.open('');
      } }], 364, 296, 140, 28, 1, false, 292, PAPER_TIP);
      return;
    }

    label(this, 434, 76, sub === 'giveUp' ? TONE[toneOf(boss)].quitAsk : sub === 'items' ? '무엇을 꺼낼까?' : b.practice ? '★ 모의시험 ★' : TONE[toneOf(boss)].ask, b.practice ? '#a8233f' : ink, 22).setOrigin(0.5);
    if (b.practice) {
      label(this, 434, 140, `연습입니다. 1턴만 풀고 ${BATTLE.dodgeMs / 1000}초 동안 피합니다.`, ink).setOrigin(0.5);
      label(this, 434, 160, '성적·멘탈·소지품에 아무 영향이 없습니다.', ink).setOrigin(0.5);
    }
    label(this, 264, 100, message ?? (sub === 'items' ? '소지품은 HP를 깎지 않고 턴도 쓰지 않습니다.' : ''), '#a8233f', 12, 340);
    if (!sub && b.turn === BATTLE.turns) {
      label(this, 434, 176, `마지막 회피: 조각 하나가 곧 점수 (보스 HP -${BATTLE.shard.check})`, '#2f7fd6').setOrigin(0.5);
    }
    if (sub === 'giveUp') label(this, 434, 160, boss.round ? `${boss.name}을 0점으로 마칩니다.` : boss.event ? `${boss.name}에서 물러나면 이번 활동은 실패입니다.` : `${boss.name} 시험 0점, 이 과목은 F입니다.`, ink).setOrigin(0.5);

    const actions = availableActions(state);
    const items = actions.flatMap((a) => (a.type === 'battleItem' ? [a.item] : []));
    let buttons: MenuItem[];
    if (sub === 'items') {
      buttons = [
        ...items.map((item) => {
          const wasted = item === 'summary' && b.readiness >= 100;
          return {
            text: wasted ? `${SHOP[item].name}\n준비도 100: 효과 없음` : SHOP[item].name,
            help: wasted ? '준비도가 이미 100이라 써도 오르지 않습니다.\n쓰면 없어집니다.' : ITEM_HELP[item],
            run: () => this.command({ type: 'battleItem', item }),
          };
        }),
        { text: '돌아가기', help: '커맨드로 돌아갑니다. (Esc)', run: () => this.open('') },
      ];
    } else if (sub === 'giveUp') {
      buttons = [
        { text: `${TONE[toneOf(boss)].quit} 확정`, help: '되돌릴 수 없습니다.', run: () => this.command({ type: 'battle', command: 'giveUp' }) },
        { text: '돌아가기', help: '계속 풉니다. (Esc)', run: () => this.open('') },
      ];
    } else {
      const special = SPECIALS[boss.special];
      const canPlan = actions.some((a) => a.type === 'battle' && a.command === 'plan');
      const bonus = [
        b.shards ? `조각 +${Math.round(b.shards * BATTLE.shard.bonus * 100)}%` : '',
        b.boost > 1 ? `강화 ${b.boost}배` : '',
      ].filter(Boolean).join(' · ');
      // 전략 뒤의 배율은 코어에 물어본다
      const boost = canPlan ? reduce(state, { type: 'battle', command: 'plan' }).state.battle?.boost : undefined;
      // 풀이 방식(D110)은 코어가 열어 준 것만 보인다
      const names = TONE[toneOf(boss)].styles;
      const styles = (Object.keys(STYLE_NAME) as SolveStyle[])
        .filter((style) => actions.some((x) => x.type === 'battle' && x.command === style));
      buttons = [
        ...styles.map((style): MenuItem => {
          const amount = estimate(state, style);
          const match = style === boss.favors ? '▲잘 먹힘' : style === boss.resists ? '▼안 먹힘' : '';
          const seen = seenThrough(state, style);
          const mark = [match ? match[0] : '', seen ? '간파' : ''].filter(Boolean).join(' ');
          return {
            text: style === 'solve' && bonus ? `${names.solve}: 약 ${amount} 피해\n${mark ? `${mark} ` : ''}${bonus}` : `${names[style]}\n약 ${amount} 피해${seen ? ` ${mark}` : match ? ` ${match}` : ''}`, // 버튼은 두 줄까지
            help: [styleHelp(style), seen ? `간파: 직전과 같은 방식이라 피해 ${percent(SEEN.damage)}` : '', style === boss.favors ? `▲ 이 문제에 잘 먹힙니다. 피해 ${percent(MATCHUP.favored[style] / STYLES[style].damage)}`
              : style === boss.resists ? `▼ 이 문제에는 안 먹힙니다. 피해 ${percent(MATCHUP.resisted)}` : ''].filter(Boolean).join('\n'),
            run: () => this.command({ type: 'battle', command: style }),
          };
        }),
        {
          text: `전략: ${special.name}\n${canPlan ? `약 ${estimate(state, 'plan')} · ${PLAN_SHORT[boss.special]}` : b.planUsed ? '이미 사용' : '2턴부터'}`,
          help: `풀이의 ${Math.round(PLAN.damage * 100)}% 피해 + 다음 풀이 ${boost ?? PLAN.boost}배. 보스전당 1번.\n${special.help}`,
          enabled: canPlan,
          run: () => this.command({ type: 'battle', command: 'plan' }),
        },
        {
          text: `소지품 ${items.length}개`,
          help: items.length ? '턴을 쓰지 않고 소지품을 씁니다.' : '상점에서 산 보스전 소지품이 없습니다.',
          enabled: items.length > 0,
          run: () => this.open('items'),
        },
        { text: TONE[toneOf(boss)].quit, help: boss.round ? '포기합니다. 이 전형은 0점.' : boss.event ? '포기합니다. 이번 활동은 실패합니다.' : '포기합니다. 이 시험 0점, 과목은 F.', run: () => this.open('giveUp') },
      ];
    }
    if (b.practice) { // 연습에는 소지품과 백지 제출이 없다
      buttons = [...buttons.slice(0, 2), {
        text: '모의시험 건너뛰기',
        help: '바로 기말고사 결과로 갑니다.',
        run: () => this.command({ type: 'skipPractice' }),
      }];
    }
    menu(this, buttons, 262, 210, 170, 44, 2, false, 206, PAPER_TIP);
    if (sub) this.input.keyboard!.on('keydown-ESC', () => this.open(''));
  }

  private status(b: Fight, hp: number): void {
    const boss = BOSSES[b.boss];
    const at = (y: number, text: string, color = '#fff8ea') => label(this, 122, y, text, color).setOrigin(0.5);
    at(166, b.practice ? PRACTICE.name : boss.name);
    at(198, `HP ${Math.ceil(b.bossHp)}`);
    at(218, `남은 턴 ${(b.practice ? PRACTICE.turns : BATTLE.turns) - b.turn + 1}`);
    this.mental = at(236, b.practice ? '맞은 횟수 0' : `멘탈 ${Math.ceil(hp)}`, hp <= 20 ? '#ffd0c8' : '#fff8ea');
    at(254, `준비도 ${Math.round(b.readiness)}`);
    if (b.cheatsheet) {
      at(270, `족보: ${boss.patternName}`, '#ffd94f');
      at(286, `약점: ${boss.weakness}`, '#ffd94f');
    }
    this.notice = label(this, ARENA.x, ARENA.y - 30, '', '#a8233f', 22).setOrigin(0.5).setDepth(1);
  }

  private result(r: BattleResult): void {
    const { state } = this.view;
    const ink = '#3a2b28';
    const boss = BOSSES[r.boss];
    const { event, round, name } = boss;
    const tone = TONE[toneOf(boss)];
    const reason = { cleared: tone.cleared, turns: tone.timeUp, down: tone.down, blank: toneOf(boss) === 'exam' ? '백지를 냈다. 이 과목은 F, 다음에 재수강한다.' : `${tone.quit}. 다음을 기약한다.` }[r.reason];
    const grad = round !== undefined && state.finalRun?.lab != null;
    // 면접에서 멘탈이 바닥나면 합계와 상관없이 불합격이다
    const downed = grad && round === 'interview' && r.reason === 'down';
    const title = r.practice ? PRACTICE.name : event || round || toneOf(boss) === 'talk' ? name : `${r.exam === 'midterm' ? '중간' : '기말'}고사`;
    label(this, 434, 76, `${semesterName(state.semester)} ${title} 결과`, ink, 16).setOrigin(0.5);
    label(this, 434, 96, r.practice ? '연습이라 성적에 남지 않습니다' : round ? '최종 전형' : event ? '대외활동 심사' : toneOf(boss) === 'talk' ? '발표 평가' : name, ink).setOrigin(0.5);
    label(this, 434, 136, `${r.score.toFixed(1)}점`, '#d8404a', 44).setOrigin(0.5);
    label(this, 434, 174, r.practice ? '이제 진짜 기말고사 결과를 봅니다.' : grad ? (downed ? '면접에서 멘탈이 바닥나 불합격.' : '전형을 마쳤다. 합격은 합산으로 정한다.') : round ? (r.passed ? '전형을 통과했다!' : '이번 전형은 여기까지.') : event && r.reason === 'blank' ? '기권했다. 이번 활동은 실패.' : reason, ink).setOrigin(0.5);
    if (r.momentum) label(this, 434, 212, `기세: 같은 시험의 다른 과목 ${r.momentum > 0 ? '+' : ''}${r.momentum}점`, r.momentum > 0 ? '#2f7fd6' : '#a8233f').setOrigin(0.5);
    if (grad && state.ending && !downed) { // 면접까지 마쳤으면 합산을 보여 준다
      const [oral, interview] = state.finalRun!.scores;
      const part = (v: number) => (v * GRAD.part).toFixed(1);
      label(this, 434, 208, `서류 + 구술 ${part(oral)} + 면접 ${part(interview)}${state.labContact ? ` + 컨택 ${GRAD.contact}` : ''}\n합계 ${gradTotal(state).toFixed(1)} / ${GRAD.pass} · ${state.ending === 'grad' ? '합격' : '불합격'}`, '#2f7fd6').setOrigin(0.5, 0).setAlign('center');
    }
    if (r.checked) label(this, 434, grad && state.ending ? 252 : 232, `검산: 마지막 조각으로 +${r.checked}점`, '#2f7fd6').setOrigin(0.5);
    if (!r.practice) {
      label(this, 434, 192, `멘탈 ${Math.round(r.mental)} → ${Math.round(state.mental)}`, ink).setOrigin(0.5);
      label(this, 434, 258, `보스전에서 잃은 멘탈은 ${Math.round(BATTLE.mentalLoss * 100)}%만 실제로 줄어듭니다.`, ink).setOrigin(0.5).setVisible(!(grad && state.ending));
    }
    menu(this, [{ text: '계속', help: '다음으로 갑니다.', run: () => {
      show(this, state, { banner: this.view.banner });
      setFace(r.score >= 80 ? 'proud' : r.score < 60 ? 'tired' : 'happy');
    } }], 364, 280, 140, 28, 1, false, 278, PAPER_TIP);
  }

  private open(sub: string): void {
    this.scene.restart({ ...this.view, sub, strike: undefined });
  }

  /** 풀이·전략·소지품·백지·탄막 결과를 코어에 보낸다. */
  private command(action: Action, note = ''): void {
    const { state } = this.view;
    const before = state.battle!;
    const { state: next, events } = take(state, action);
    const attack = events.find((e) => e.type === 'attack');
    if (attack) sfx('attack');
    const practice = events.find((e) => e.type === 'practiceEnd');
    if (practice) {
      if (practice.skipped) return show(this, next, { banner: this.view.banner });
      const result: BattleResult = { score: practice.score, reason: 'turns', mental: state.mental, boss: before.boss, exam: 'final', checked: 0, practice: true };
      this.scene.restart({ state: next, sub: 'result', result, mood: 'hit', banner: this.view.banner });
      return;
    }
    const end = events.find((e) => e.type === 'battleEnd');
    // 턴이 끝나며 온 알림(과제 0점 등)은 결과를 거쳐 시험 화면까지 넘긴다
    const notes = [this.view.banner, banner(events, state, action)].filter(Boolean).join('\n') || undefined;
    const mood: Mood = action.type === 'battleItem' ? 'snack'
      : action.type === 'battle' ? (action.command === 'plan' ? 'plan' : 'hit')
      : this.view.mood ?? 'hit';
    if (end) {
      const checked = end.reason === 'turns' && action.type === 'dodge' ? action.shards * BATTLE.shard.check : 0;
      const momentum = events.find((e) => e.type === 'momentum')?.bonus;
      const stage = events.find((e) => e.type === 'stageEnd');
      const gradRun = stage && next.finalRun?.lab != null; // 대학원 전형은 통과·탈락이 없고 끝에 합산한다
      const lost = gradRun ? next.ending === 'gradFail' : stage ? !stage.pass : end.reason === 'down' || end.reason === 'blank';
      sfx(lost ? 'lose' : gradRun && !next.ending ? 'shard' : 'win');
      const result: BattleResult = { score: end.score, reason: end.reason, mental: state.mental, boss: before.boss, exam: end.exam, checked, momentum, passed: stage?.pass };
      this.scene.restart({ state: next, sub: 'result', result, mood, banner: notes });
      return;
    }
    const subject = before.course < 0 ? BOSSES[before.boss].name : `${COURSES[before.course].name} 답안`;
    const revived = events.some((e) => e.type === 'revived') ? '★ 기사회생! 멘탈 10으로 버텼다. ' : '';
    const message = revived + (attack ? `${subject}: ${Math.round(attack.damage)}의 피해!`
      : action.type === 'battleItem' ? `${SHOP[action.item].name}: ${ITEM_HELP[action.item].split('\n')[0]}`
      : note);
    this.scene.restart({ state: next, mood, message, banner: notes, strike: attack && Math.round(attack.damage) });
  }

  private startDodge(): void {
    const spec = dodgeSpec(this.view.state)!;
    this.dodge = createDodge(spec);
    this.wait = READY;
    // 상자가 시험지를 거의 채우므로 글은 왼쪽 책상에 둔다
    if (this.view.state.battle!.turn === BATTLE.turns) label(this, 122, 326, '마지막 회피: 조각이 곧 점수!', '#bfe0ff').setOrigin(0.5);
    label(this, 122, 308, this.view.message ?? '', '#ffd94f', 12, 236).setOrigin(0.5).setAlign('center');
    label(this, 122, 342, '방향키/WASD · 파란 조각 모으기', '#fff8ea').setOrigin(0.5);
    // 첫 보스전의 첫 회피에만 화살표를 알려 준다
    const { semester, battle } = this.view.state;
    if (battle!.practice) {
      label(this, 122, 30, '★ 모의시험 ★', '#ffd94f', 22).setOrigin(0.5);
      // 버튼 상자가 아니라 글자다. Enter·Space로 잘못 건너뛰지 않게 누르거나 Esc로만 넘긴다
      const skip = () => this.command({ type: 'skipPractice' });
      label(this, 122, 58, '건너뛰기 (Esc)', '#fff0f2').setOrigin(0.5).setBackgroundColor('#7a2440').setPadding(6, 3, 6, 2)
        .setInteractive({ cursor: POINT }).on('pointerdown', skip);
      this.input.keyboard!.on('keydown-ESC', skip);
    }
    if (battle!.practice || (semester === 1 && battle!.exam === 'midterm' && battle!.turn === 1)) label(this, 122, 288, DODGE_HINT, '#fff8ea').setOrigin(0.5);

    const down = (e: KeyboardEvent) => {
      if (!(e.code in KEYS)) return;
      this.held.add(e.code);
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => this.held.delete(e.code);
    const hide = () => {
      this.held.clear();
      this.paused = true;
    };
    const back = () => {
      if (!this.paused || document.hidden) return;
      this.paused = false;
      this.wait = RESUME;
      this.counting = true;
    };
    const visibility = () => (document.hidden ? hide() : back());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', hide);
    window.addEventListener('focus', back);
    document.addEventListener('visibilitychange', visibility);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', hide);
      window.removeEventListener('focus', back);
      document.removeEventListener('visibilitychange', visibility);
    });
  }

  update(time: number, delta: number): void {
    const d = this.dodge;
    if (d && !this.sent) {
      // 점검용: 정해 둔 결과가 있으면 바로 끝낸다. 배포 빌드에서는 사라진다
      if (import.meta.env.MODE === 'e2e' && this.game.registry.has('dodgeResult')) {
        const forced = this.game.registry.get('dodgeResult') as { hits: number; shards: number };
        this.finish(forced.hits, forced.shards);
        return;
      }
      const seconds = Math.min(delta, 100) / 1000;
      if (this.paused) this.notice.setText('일시정지');
      else if (this.wait > 0) {
        this.wait -= seconds;
        this.notice.setText(this.counting ? String(Math.ceil(this.wait)) : '준비!');
      } else {
        this.counting = false;
        this.notice.setText('');
        this.carry += seconds;
        const input: Vec = { x: 0, y: 0 };
        for (const code of this.held) {
          input.x += KEYS[code][0];
          input.y += KEYS[code][1];
        }
        input.x = Math.sign(input.x);
        input.y = Math.sign(input.y);
        const { hits, shards } = d;
        for (; this.carry >= DT && !d.done; this.carry -= DT) step(d, input);
        if (d.hits > hits) sfx('hit');
        if (d.shards > shards) sfx('shard');
      }
      const b = this.view.state.battle!;
      const hp = Math.max(0, b.hp - Math.max(0, d.hits - (d.spec.shield ?? 0)) * d.spec.hitDamage);
      // 피격은 연필과 멘탈 표시만 깜빡인다(D86)
      this.mental.setText(b.practice ? `맞은 횟수 ${d.hits}` : `멘탈 ${Math.ceil(hp)}`).setAlpha(d.invincible > 0 && Math.floor(d.invincible * 12) % 2 ? 0.25 : 1);
      if (d.done || hp <= 0) {
        this.finish(d.hits, d.shards);
        return;
      }
    }
    this.paint(time);
  }

  private finish(hits: number, shards: number): void {
    const d = this.dodge!;
    this.sent = true;
    const capped = Math.min(hits, d.spec.maxHits);
    const got = Math.min(shards, d.spec.maxShards);
    const saved = Math.min(capped, d.spec.shield ?? 0);
    const taken = capped ? `${capped}번 맞았다.${saved ? ` ${saved}번은 무효.` : ''}` : '한 번도 맞지 않았다!';
    this.command({ type: 'dodge', hits: capped, shards: got }, `${taken} 정답 조각 ${got}개.`);
  }

  private paint(time: number): void {
    const t = time / 1000;
    const g = this.canvas.context;
    const { state, result, mood = 'hit' } = this.view;
    const b = state.battle;
    const boss = b?.boss ?? result!.boss;
    const hp = b ? b.bossHp : BATTLE.bossHp - result!.score;
    const still = effectsOn() ? t : STILL; // 탄막과 답안만 움직인다(D104)
    drawRoom(g, still, mood);
    // 풀이가 들어간 직후: 보스만 움찔한다. 화면은 흔들지 않는다(D86)
    const since = (time - this.strikeAt) / 1000;
    const flinch = since < 0.3 ? (Math.floor(since * 30) % 2 ? 6 : -6) : 0;
    drawBoss(g, still, boss, hp > 66 ? 0 : hp > 33 ? 1 : 2, 122 + flinch, 100);
    px(g, '#5b3a24', 42, 176, 160, 10);
    px(g, '#d8404a', 42, 176, 1.6 * hp, 10);
    drawPaper(g);
    const shards = this.dodge ? this.dodge.shards : b?.shards ?? 0;
    if (b) {
      for (let i = 0; i < BATTLE.shard.max; i++) {
        px(g, '#3a2b28', 522 + i * 16, 14, 12, 12);
        px(g, i < shards ? '#2f7fd6' : '#fffdf3', 524 + i * 16, 16, 8, 8);
      }
    }
    if (this.dodge) {
      drawDodge(g, this.dodge, t);
      px(g, '#e3d9bd', 264, 344, 340, 6);
      px(g, '#d8404a', 264, 344, 340 * Math.max(0, 1 - this.dodge.t / (this.dodge.spec.durationMs / 1000)), 6);
    }
    if (since < 0.9) this.strike(g, since);
    this.canvas.refresh();
  }

  private strike(g: CanvasRenderingContext2D, since: number): void {
    const grown = Math.min(1, since / 0.18);
    if (since < 0.4) {
      for (let line = 0; line < 2; line++) {
        for (let k = 0; k < grown * 24; k++) {
          px(g, line ? '#ffd94f' : '#fff', 66 + k * 5 + line * 10, 140 - k * 3.4 + line * 14, 8, 6);
        }
      }
    }
    g.font = '32px Galmuri11, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#2c0a16';
    const y = 92 - Math.min(1, since / 0.6) * 40;
    g.fillText(`-${this.view.strike}`, 184, y + 2);
    g.fillStyle = '#ffd94f';
    g.fillText(`-${this.view.strike}`, 182, y);
  }
}
