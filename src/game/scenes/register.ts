import Phaser from 'phaser';
import { GRADUATION_CREDITS, availableActions, earnedCredits } from '../../core';
import { ELECTIVES } from '../../data/balance';
import { COURSES, type Course } from '../../data/courses';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { values } from '../tooltip';
import { ABILITY, JOB, semesterName } from '../names';
import { act, type SceneData } from '../play';

const info = (c: Course): string =>
  `${ABILITY[c.ability]} · ${c.tags.map((t) => JOB[t]).join('/') || '-'} · 난이도 ${c.difficulty}${c.team ? ' · 팀' : ''}`;

export class Register extends Phaser.Scene {
  constructor() {
    super('register');
  }

  create({ state }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const actions = availableActions(state);
    const done = actions.some((a) => a.type === 'next');
    const credits = state.courses.reduce((sum, p) => sum + COURSES[p.course].credits, 0);

    panel(this, 8, 8, 624, 138);
    label(this, 16, 16, `${semesterName(state.semester)} 수강신청`, '#ffd94f', 24);
    label(this, 624, 20, `${credits} / ${ELECTIVES.maxCredits}학점`, '#ffd94f').setOrigin(1, 0);
    const picked = state.courses.filter((p) => COURSES[p.course].kind === 'elec').length;
    const rule = done ? `전선은 ${ELECTIVES.max}과목, ${ELECTIVES.maxCredits}학점까지` : `전선 ${ELECTIVES.min}과목 이상 (지금 ${picked})`;
    label(this, 624, 36, `${rule} · 졸업까지 ${Math.max(0, GRADUATION_CREDITS - earnedCredits(state.history))}학점`, '#ffc4cf').setOrigin(1, 0);
    const fixed = state.courses.map((p) => COURSES[p.course]).filter((c) => c.kind !== 'elec');
    fixed.forEach((c, i) => {
      label(this, 16, 52 + i * 15, `${c.kind === 'req' ? '전필' : '교양'}  ${c.name}`);
      if (c.kind === 'req') label(this, 624, 52 + i * 15, info(c)).setOrigin(1, 0);
    });

    const items: MenuItem[] = COURSES.flatMap((c, course) => {
      if (c.semester !== state.semester || c.kind !== 'elec') return [];
      const taken = state.courses.some((p) => p.course === course);
      return [{
        text: `${taken ? '✓ ' : ''}${c.name}\n${info(c)}`,
        help: `${c.name}: ${taken ? '수강에서 뺍니다.' : '수강에 넣습니다.'}\n전선(전공선택) ${c.credits}학점 · ${info(c)}`,
        enabled: actions.some((a) => a.type === 'toggleElective' && a.course === course),
        run: () => act(this, state, { type: 'toggleElective', course }),
      }];
    });
    items.push({ text: '신청 완료', help: '수강신청을 끝내고 학기를 시작합니다.', enabled: done, run: () => act(this, state, { type: 'next' }) });
    menu(this, items, 8, 150, 310, 48, 2);
    values(this, [{ x: 12, y: 51, w: 180, h: fixed.length * 15, help: '전필(전공필수): 반드시 듣습니다. 전선(전공선택): 골라 듣습니다.\n교양: 전공 밖의 과목입니다.' }], 148);
  }
}
