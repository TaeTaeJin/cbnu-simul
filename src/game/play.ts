import type Phaser from 'phaser';
import { reduce } from '../core';
import type { Action, GameEvent, GameState } from '../core/types';
import { BUDDY } from '../data/balance';
import { COURSES } from '../data/courses';
import { setHeroGender } from './art';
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
}

export function show(scene: Phaser.Scene, state: GameState, extra: Omit<SceneData, 'state'> = {}): void {
  setHeroGender(state.gender);
  scene.scene.start(route(state.phase), { message: undefined, banner: undefined, sub: undefined, place: undefined, pops: undefined, tutorial: undefined, ...extra, state });
}

export function banner(events: GameEvent[]): string | undefined {
  const lines = events.flatMap((e) => {
    if (e.type === 'buddy') {
      return [`★ 좋은 동료를 만났다! 부담 ${Math.round((1 - BUDDY.costRate) * 100)}% 감소, 성장 +${Math.round((BUDDY.growthRate - 1) * 100)}%`];
    }
    if (e.type === 'missedAssignment') return [`${COURSES[e.course].name} 과제를 내지 않아 0점`];
    return e.type === 'cheatsheet' ? [`★ 족보 획득: ${COURSES[e.course].name}`] : [];
  });
  return lines.join('\n') || undefined;
}

export function act(scene: Phaser.Scene, state: GameState, action: Action): void {
  const { state: next, events } = reduce(state, action);
  if (events.some((e) => e.type === 'phase')) showSaveStatus(saveGame(next));
  const studied = action.type === 'acceptOffer' && 'course' in action;
  const diff = changes(state, next);
  show(scene, next, {
    message: (studied ? `${COURSES[action.course].name} 그룹 스터디를 함께 했다. ` : '') + diff.map((c) => c.text).join(' · '),
    pops: diff,
    banner: banner(events),
    // 동아리를 바꾸는 중에는 목록에 머문다
    sub: action.type === 'joinClub' || action.type === 'leaveClub' ? 'browse'
      : events.some((e) => e.type === 'offer') ? 'offer' : undefined,
    place: sceneryOf(action),
  });
}
