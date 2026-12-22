import type Phaser from 'phaser';
import { reduce, assignmentCourse } from '../core';
import type { Action, GameEvent, GameState } from '../core/types';
import { ACTIVITIES } from '../data/activities';
import { BUDDY, FREE_RIDER, SHOP } from '../data/balance';
import { COURSES } from '../data/courses';
import { SIZES } from '../data/final';
import { recordEnding } from './dexStore';
import { buddyLine, clubLine, riderLine } from './companions';
import { label } from './menu';
import { eventBanner } from './eventCard';
import { setFace, setHeroGender, setSeason } from './art';
import { clipOf, faceOf, reactionOf, seasonOf, type Clip } from './look';
import { VACATION_NAME } from './names';
import { route } from './route';
import { sceneryOf, type Scenery } from './scenery';
import { saveGame, showSaveStatus } from './store';
import { changes, type Change } from './summary';

export interface SceneData {
  state: GameState;
  message?: string;
  banner?: string; // 눈에 띄게 알릴 일
  sub?: string; // Campus 하위 메뉴
  place?: Scenery; // 마지막 행동의 배경. 없으면 캠퍼스
  pops?: Change[]; // 떠오를 수치. 행동 직후에만
  tutorial?: boolean; // 도움말에서 안내를 다시 열 때
  clip?: Clip; // 방금 한 행동의 짧은 동작(D97)
  from?: { mental: number; fatigue: number }; // 막대가 이 값에서 차오른다
}

/** 캐릭터와 계절 그림을 상태에 맞춘다. */
export function dress(state: GameState): void {
  setHeroGender(state.gender);
  setSeason(seasonOf(state.semester, state.phase));
  setFace(faceOf(state));
}

const RESULT_MARK = '◆';

/** 대외활동의 결과는 다음 화면에 눈에 띄는 상자로 띄운다(D126). 버튼을 가리지 않게 누를 수 없는 그림이고, 입력이 오면 사라진다 */
function highlight(target: Phaser.Scene, text: string | undefined): void {
  const lines = (text ?? '').split('\n').filter((l) => l.startsWith(RESULT_MARK));
  if (!lines.length) return;
  target.events.once('create', () => {
    const height = 34 + lines.length * 18;
    const parts = [
      target.add.rectangle(320, 130, 420, height, 0xfffdf3).setStrokeStyle(4, 0xd8404a),
      label(target, 320, 130 - height / 2 + 14, '대외활동 결과', '#b3213f', 16).setOrigin(0.5),
      label(target, 320, 138, lines.join('\n'), '#2c0a16').setOrigin(0.5).setAlign('center'),
    ];
    parts.forEach((p) => p.setDepth(20));
    const close = () => parts.forEach((p) => p.destroy());
    const timer = target.time.delayedCall(6000, close);
    const dismiss = () => {
      timer.remove();
      close();
      target.input.off('pointerdown', dismiss);
      target.input.keyboard!.off('keydown', dismiss);
    };
    target.input.once('pointerdown', dismiss);
    target.input.keyboard!.once('keydown', dismiss);
    target.events.once('shutdown', () => timer.remove());
  });
}

export function show(scene: Phaser.Scene, state: GameState, extra: Omit<SceneData, 'state'> = {}): void {
  dress(state);
  const key = route(state.phase, state.battle !== null);
  highlight(scene.scene.get(key), extra.banner);
  scene.scene.start(key, { message: undefined, banner: undefined, sub: undefined, place: undefined, pops: undefined, tutorial: undefined, clip: undefined, from: undefined, ...extra, state });
}

/** state와 action은 동료를 고르는 데 쓴다(D129) */
export function banner(events: GameEvent[], state: GameState, action: Action): string | undefined {
  // 과제면 그 과목의 동료. 친구의 제안은 화면에 나온 이번 턴의 동료
  const course = action.type === 'assignment' ? assignmentCourse(state) : null;
  const lines = events.flatMap((e) => {
    if (e.type === 'buddy') {
      const { name, line, intro } = buddyLine(state, course);
      return [`★ ${name}${intro ? `(${intro})` : ''}: "${line}"`, `★ 좋은 동료를 만났다! 부담 ${Math.round((1 - BUDDY.costRate) * 100)}% 감소, 성장 +${Math.round((BUDDY.growthRate - 1) * 100)}%`];
    }
    if (e.type === 'award') {
      return [`★ ${VACATION_NAME[e.card]} 성과! ${[e.money ? `머니+${e.money}` : '', e.soc ? `사회성+${e.soc}` : ''].filter(Boolean).join(' ')}`];
    }
    if (e.type === 'seasonal') {
      const retaken = e.courses.map((c) => COURSES[c].name).join(', ');
      return [`★ 계절학기: ${[retaken && `재수강 ${retaken}`, e.credits ? `교양 ${e.credits}학점` : ''].filter(Boolean).join(' · ')}`];
    }
    if (e.type === 'eventResult') return [eventBanner(e.event, e.choice, e.success, e.short, state)];
    if (e.type === 'retry') return [`★ ${SIZES[e.size].name}(으)로 낮춰 한 번 더 지원합니다`];
    if (e.type === 'momentum') {
      return [`★ 보스전의 기세: 같은 시험의 다른 과목 ${e.bonus > 0 ? '+' : ''}${e.bonus}점`];
    }
    if (e.type === 'freeRider') {
      const { name, line } = riderLine(state, course ?? undefined);
      return [`${name}: "${line}"`, `무임승차 팀원을 만났다… 피로+${FREE_RIDER.fatigue}, 성장 -${Math.round((1 - FREE_RIDER.growth) * 100)}%`];
    }
    if (e.type === 'activityEnd') return [`${RESULT_MARK} ${ACTIVITIES[e.activity].name} ${e.success ? '성공!' : '실패'} (${Math.round(e.score)}점)`];
    if (e.type === 'missedAssignment') return [`${COURSES[e.course].name} 과제를 내지 않아 0점`];
    return e.type === 'cheatsheet' ? [`★ 족보 획득: ${COURSES[e.course].name}`] : [];
  });
  const talk = action.type === 'clubActivity' ? clubLine(state, action.slot === 'dept' ? 0 : 1) : null;
  if (talk) lines.push(talk);
  return lines.join('\n') || undefined;
}

/** 행동을 코어에 보내고, 저장할 때면 저장한다. 보스전 도중에는 저장하지 않는다(D83). */
export function take(state: GameState, action: Action): ReturnType<typeof reduce> {
  const result = reduce(state, action);
  for (const e of result.events) if (e.type === 'ending') recordEnding(e.ending); // 도감은 진행 저장과 따로(D121)
  // 최종 전형은 phase가 그대로라 보스전 밖에서는 고를 때마다 저장한다
  const choosing = result.state.phase === 'finalBoss' && !result.state.battle;
  if (choosing || result.events.some((e) => e.type === 'phase' || e.type === 'battleEnd' || e.type === 'practiceEnd')) showSaveStatus(saveGame(result.state));
  return result;
}

/** carry는 앞 선택의 결과. 방학 카드 두 장처럼 한 화면에 이어 보여 줄 때 쓴다 */
export function act(scene: Phaser.Scene, state: GameState, action: Action, carry: { message?: string; banner?: string } = {}): void {
  const { state: next, events } = take(state, action);
  const studied = action.type === 'acceptOffer' && 'course' in action;
  const diff = changes(state, next);
  if (action.type === 'buy') diff.push({ text: `${SHOP[action.item].name} 구입`, good: true });
  show(scene, next, {
    message: [carry.message, (studied ? `${COURSES[action.course].name} 그룹 스터디를 함께 했다. ` : '')
      + (action.type === 'vacation' ? `${VACATION_NAME[action.card]}: ` : '') + diff.map((c) => c.text).join(' · ')].filter(Boolean).join(' / '),
    pops: diff,
    banner: [carry.banner, banner(events, state, action)].filter(Boolean).join('\n') || undefined,
    // 동아리를 바꾸는 중에는 목록에 머문다
    sub: action.type === 'joinClub' || action.type === 'leaveClub' ? 'browse'
      : action.type === 'buy' ? 'shop'
      : events.some((e) => e.type === 'offer') ? 'offer' : undefined,
    place: sceneryOf(action),
    clip: clipOf(action),
    from: { mental: state.mental, fatigue: state.fatigue },
  });
  setFace(reactionOf(action, events, next)); // 장면은 다음 프레임에 그려진다
}
