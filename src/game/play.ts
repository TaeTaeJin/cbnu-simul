import type Phaser from 'phaser';
import { reduce } from '../core';
import type { Action, GameEvent, GameState } from '../core/types';
import { ACTIVITIES } from '../data/activities';
import { BUDDY, FREE_RIDER, SHOP } from '../data/balance';
import { COURSES } from '../data/courses';
import { SIZES } from '../data/final';
import { recordEnding } from './dexStore';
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

export function show(scene: Phaser.Scene, state: GameState, extra: Omit<SceneData, 'state'> = {}): void {
  dress(state);
  scene.scene.start(route(state.phase, state.battle !== null), { message: undefined, banner: undefined, sub: undefined, place: undefined, pops: undefined, tutorial: undefined, clip: undefined, from: undefined, ...extra, state });
}

export function banner(events: GameEvent[]): string | undefined {
  const lines = events.flatMap((e) => {
    if (e.type === 'buddy') {
      return [`★ 좋은 동료를 만났다! 부담 ${Math.round((1 - BUDDY.costRate) * 100)}% 감소, 성장 +${Math.round((BUDDY.growthRate - 1) * 100)}%`];
    }
    if (e.type === 'award') {
      return [`★ ${VACATION_NAME[e.card]} 성과! ${[e.money ? `머니+${e.money}` : '', e.soc ? `사회성+${e.soc}` : ''].filter(Boolean).join(' ')}`];
    }
    if (e.type === 'seasonal') {
      const retaken = e.courses.map((c) => COURSES[c].name).join(', ');
      return [`★ 계절학기: ${[retaken && `재수강 ${retaken}`, e.credits ? `교양 ${e.credits}학점` : ''].filter(Boolean).join(' · ')}`];
    }
    if (e.type === 'retry') return [`★ ${SIZES[e.size].name}(으)로 낮춰 한 번 더 지원합니다`];
    if (e.type === 'momentum') {
      return [`★ 보스전의 기세: 같은 시험의 다른 과목 ${e.bonus > 0 ? '+' : ''}${e.bonus}점`];
    }
    if (e.type === 'freeRider') {
      return [`무임승차 팀원을 만났다… 피로+${FREE_RIDER.fatigue}, 성장 -${Math.round((1 - FREE_RIDER.growth) * 100)}%`];
    }
    if (e.type === 'activityEnd') return [`${ACTIVITIES[e.activity].name} ${e.success ? '성공!' : '실패'} (${Math.round(e.score)}점)`];
    if (e.type === 'missedAssignment') return [`${COURSES[e.course].name} 과제를 내지 않아 0점`];
    return e.type === 'cheatsheet' ? [`★ 족보 획득: ${COURSES[e.course].name}`] : [];
  });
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

export function act(scene: Phaser.Scene, state: GameState, action: Action): void {
  const { state: next, events } = take(state, action);
  const studied = action.type === 'acceptOffer' && 'course' in action;
  const diff = changes(state, next);
  if (action.type === 'buy') diff.push({ text: `${SHOP[action.item].name} 구입`, good: true });
  show(scene, next, {
    message: (studied ? `${COURSES[action.course].name} 그룹 스터디를 함께 했다. ` : '') + diff.map((c) => c.text).join(' · '),
    pops: diff,
    banner: banner(events),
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
