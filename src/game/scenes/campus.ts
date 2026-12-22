import Phaser from 'phaser';
import { availableActions } from '../../core';
import type { Action, AssignmentMode, GameState } from '../../core/types';
import { ASSIGNMENT, CAFFEINE, COST } from '../../data/balance';
import { COURSES } from '../../data/courses';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { ABILITY, CLUB, EXP, JOB } from '../names';
import { act, type SceneData } from '../play';

type Sub = 'focusStudy' | 'project' | 'assignment';
const MODE: Record<AssignmentMode, string> = { direct: '직접', assist: 'AI 보조', delegate: '전적 위임' };

export class Campus extends Phaser.Scene {
  constructor() {
    super('campus');
  }

  create({ state, message, sub }: SceneData & { sub?: Sub }): void {
    addCampus(this, state.menhera, 200, 196);
    this.status(state);
    this.sheet(state);

    const actions = availableActions(state);
    panel(this, 8, 248, 624, 48);
    const hint = !actions.some((a) => a.type === 'next') ? '과제를 먼저 내야 턴을 마칠 수 있습니다.' : '';
    const title = sub === 'focusStudy' ? '어느 과목을 팔까? (Esc: 돌아가기)'
      : sub === 'project' ? '어느 직군의 프로젝트? (Esc: 돌아가기)'
      : sub === 'assignment' ? '과제를 어떻게 할까? (Esc: 돌아가기)'
      : [message, hint].filter(Boolean).join('\n') || '이번 턴에 할 일을 고르세요.';
    label(this, 16, 251, title, '#fff0f2', 12, 608);

    const open = (next?: Sub) => this.scene.restart({ state, message, sub: next });
    const items = sub ? this.subItems(state, actions, sub, () => open()) : this.mainItems(state, actions, open);
    menu(this, items, 8, 298, 153, 28, 4, !sub);
    this.input.keyboard!.on('keydown-ESC', () => open());
  }

  private status(state: GameState): void {
    panel(this, 0, 0, 640, 30);
    const turn = state.phase === 'turn1' ? 1 : 2;
    label(this, 8, 8, `${Math.floor(state.semester / 2) + 1}-${(state.semester % 2) + 1} 행동 턴 ${turn}`, '#ffd94f');
    label(this, 632, 8, `AP ${state.ap}   멘탈 ${Math.round(state.mental)}${state.menhera ? ' (멘헤라)' : ''}   피로 ${Math.round(state.fatigue)}   ${state.money}머니`).setOrigin(1, 0);
  }

  private sheet(state: GameState): void {
    panel(this, 424, 34, 208, 212);
    const majors = state.courses.filter((p) => p.readiness !== null);
    label(this, 432, 42, '과목 준비도', '#ffd94f');
    majors.forEach((p, i) => {
      label(this, 432, 58 + i * 15, COURSES[p.course].name);
      label(this, 624, 58 + i * 15, String(Math.round(p.readiness!))).setOrigin(1, 0);
    });
    const grid = (top: number, entries: [string, number][]) =>
      entries.forEach(([name, value], i) => {
        const x = 432 + (i % 2) * 100;
        const y = top + Math.floor(i / 2) * 15;
        label(this, x, y, name);
        label(this, x + 92, y, String(Math.round(value))).setOrigin(1, 0);
      });
    label(this, 432, 92, '능력치', '#ffd94f');
    grid(108, (Object.keys(ABILITY) as (keyof typeof ABILITY)[]).map((id) => [ABILITY[id], state.abilities[id]]));
    label(this, 432, 170, `경험 · 동아리: ${state.club ? CLUB[state.club] : '없음'}`, '#ffd94f');
    grid(186, (Object.keys(EXP) as (keyof typeof EXP)[]).map((id) => [EXP[id], state.exp[id]]));
  }

  private mainItems(state: GameState, actions: Action[], open: (sub: Sub) => void): MenuItem[] {
    const can = (type: Action['type']) => actions.some((a) => a.type === type);
    const item = (text: string, type: Action['type'], run: () => void): MenuItem => ({ text, enabled: can(type), run });
    return [
      item(`집중 공부 ${COST.focusStudy}AP`, 'focusStudy', () => open('focusStudy')),
      item(`전 과목 공부 ${COST.studyAll}AP`, 'studyAll', () => act(this, state, { type: 'studyAll' })),
      item(`개인 프로젝트 ${COST.project}AP`, 'project', () => open('project')),
      item(state.assignmentDone ? '과제 (제출함)' : '과제', 'assignment', () => open('assignment')),
      item(`휴식 ${COST.rest}AP`, 'rest', () => act(this, state, { type: 'rest' })),
      item(`카페인 ${CAFFEINE.money}머니 AP+${CAFFEINE.ap}`, 'caffeine', () => act(this, state, { type: 'caffeine' })),
      item('턴 마치기', 'next', () => act(this, state, { type: 'next' })),
    ];
  }

  private subItems(state: GameState, actions: Action[], sub: Sub, back: () => void): MenuItem[] {
    const run = (action: Action) => () => act(this, state, action);
    let items: MenuItem[];
    if (sub === 'assignment') {
      items = (Object.keys(MODE) as AssignmentMode[]).map((mode) => ({
        text: `${MODE[mode]} ${ASSIGNMENT[mode].ap}AP`,
        enabled: actions.some((a) => a.type === 'assignment' && a.mode === mode),
        run: run({ type: 'assignment', mode }),
      }));
    } else {
      items = actions.flatMap((a) =>
        a.type === 'focusStudy' && sub === 'focusStudy' ? [{ text: COURSES[a.course].name, run: run(a) }]
        : a.type === 'project' && sub === 'project' ? [{ text: JOB[a.job], run: run(a) }]
        : []);
    }
    return [...items, { text: '돌아가기', run: back }];
  }
}
