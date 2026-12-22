import Phaser from 'phaser';
import { availableActions } from '../../core';
import { creditLine } from '../semesterStart';
import { ELECTIVES } from '../../data/balance';
import { COURSES, type Course } from '../../data/courses';
import { addCampus } from '../campus';
import { covered, label, menu, onKey, panel, type MenuItem } from '../menu';
import { values } from '../tooltip';
import { ABILITY, JOB, semesterName } from '../names';
import { act, type SceneData } from '../play';

const info = (c: Course): string =>
  `${ABILITY[c.ability]} · ${c.tags.map((t) => JOB[t]).join('/') || '-'} · 난이도 ${c.difficulty}${c.team ? ' · 팀' : ''}`;

/** 좁은 칸에 태그 셋이 들어가게 줄인 직군 이름. 전체 이름은 설명에 있다 */
const TAG = { ...JOB, fe: '프론트', ai: 'AI' };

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
    // 직접 골라 넣고 뺄 수 있는 전선. 세부전공의 전필과 재수강은 고정이다
    const choosable = (c: Course) => c.kind === 'elec' && (!state.track || c.reqFor !== state.track);
    const picked = state.courses.filter((p) => !p.retake && choosable(COURSES[p.course])).length;
    const rule = !done ? `전선 ${ELECTIVES.min}과목 이상 (지금 ${picked})`
      : state.semester <= 3 ? `전선은 ${ELECTIVES.max}과목, ${ELECTIVES.maxCredits}학점까지` : `${ELECTIVES.maxCredits}학점까지`;
    label(this, 624, 36, rule, '#ffc4cf').setOrigin(1, 0);
    label(this, 180, 26, creditLine(state, true), '#ffc4cf');
    const fixed = state.courses.filter((p) => p.retake || !choosable(COURSES[p.course]));
    fixed.forEach((p, i) => {
      const c = COURSES[p.course];
      const kind = p.retake ? '재수강' : c.kind === 'gen' ? '교양' : '전필';
      label(this, 16, 50 + i * 15, `${kind}  ${c.name}${p.retake ? ' (최고 B+)' : ''}`);
      if (kind === '전필') label(this, 624, 50 + i * 15, info(c)).setOrigin(1, 0);
    });

    // 3학년부터는 전선이 많아 세 칸에 짧게 적는다
    const many = COURSES.filter((c) => c.semester === state.semester && choosable(c)).length > 7;
    const other = (c: Course) => (c.track && c.track !== state.track ? ' · 타전공' : '');
    const items: MenuItem[] = COURSES.flatMap((c, course) => {
      if (c.semester !== state.semester || !choosable(c)) return [];
      const taken = state.courses.some((p) => p.course === course);
      return [{
        text: `${taken ? '✓ ' : ''}${c.name}\n${many ? `${c.tags.map((t) => TAG[t]).join('/') || '-'}·${c.credits}학점${other(c) && '·타'}` : info(c)}`,
        help: `${c.name}: ${taken ? '수강에서 뺍니다.' : '수강에 넣습니다.'}\n전선(전공선택) ${c.credits}학점 · ${info(c)}${other(c)}`,
        enabled: actions.some((a) => a.type === 'toggleElective' && a.course === course),
        run: () => act(this, state, { type: 'toggleElective', course }),
      }];
    });
    items.push({ text: '신청 완료', help: '수강신청을 끝내고 학기를 시작합니다.', enabled: done, run: () => act(this, state, { type: 'next' }) });
    label(this, 624, 135, `${items.length > 9 ? '10번째부터는 방향키+Enter · ' : ''}0: 신청 완료`, '#ffc4cf').setOrigin(1, 0.5);
    onKey(this, (e) => {
      if (e.key === '0' && !e.repeat && done && !covered.has(this)) act(this, state, { type: 'next' });
    });
    if (many) menu(this, items, 8, 150, 205, 34, 3);
    else menu(this, items, 8, 150, 310, 48, 2);
    values(this, [{ x: 12, y: 49, w: 180, h: fixed.length * 15, help: '전필(전공필수): 반드시 듣습니다. 전선(전공선택): 골라 듣습니다.\n교양: 전공 밖의 과목입니다.' }], 148);
  }
}
