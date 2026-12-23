import Phaser from 'phaser';
import { availableActions, creditCap, creditsTaken } from '../../core';
import { creditLine } from '../semesterStart';
import { ELECTIVES } from '../../data/balance';
import { COURSES, type Course } from '../../data/courses';
import { addCampus } from '../campus';
import { covered, label, menu, onKey, panel, type MenuItem } from '../menu';
import { values } from '../tooltip';
import { ABILITY, JOB, semesterName } from '../names';
import { act, type SceneData } from '../play';

/** 좁은 칸에 들어가게 줄인 직군 이름. 전체 이름은 설명에 있다 */
const TAG = { ...JOB, fe: '프론트', ai: 'AI' };

/** 태그가 max보다 많으면 '백엔드 외 3'으로 줄여 버튼의 두 줄을 지킨다. 전체는 설명에 있다 */
const listed = (c: Course, names: Record<string, string>, max: number): string =>
  (c.tags.length > max ? `${names[c.tags[0]]} 외 ${c.tags.length - 1}` : c.tags.map((t) => names[t]).join('/') || '-');
const info = (c: Course, brief = false): string => {
  if (c.pass) return brief ? `${c.credits}학점 · P/NP · 시험 없음 · 상한 밖` : 'P/NP · 시험 없음 · 상한에 안 들어감 · 졸업 학점에는 들어감';
  return `${ABILITY[c.ability]} · ${listed(c, JOB, brief ? 3 : 9)} · 난이도 ${c.difficulty}${c.team ? ' · 팀' : ''}`;
};

export class Register extends Phaser.Scene {
  constructor() {
    super('register');
  }

  create({ state }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const actions = availableActions(state);
    const done = actions.some((a) => a.type === 'next');
    const credits = creditsTaken(state);
    const cap = creditCap(state);
    const free = state.courses.filter((p) => COURSES[p.course].pass).length;

    panel(this, 8, 8, 624, 138);
    label(this, 16, 16, `${semesterName(state.semester)} 수강신청`, '#ffd94f', 24);
    label(this, 624, 20, `${credits} / ${cap}학점${free ? ` + P ${free}` : ''}`, '#ffd94f').setOrigin(1, 0);
    // 직접 골라 넣고 뺄 수 있는 전선. 세부전공의 전필과 재수강은 고정이다
    const choosable = (c: Course) => c.kind === 'elec' && (!state.track || c.reqFor !== state.track);
    const picked = state.courses.filter((p) => !p.retake && choosable(COURSES[p.course]) && !COURSES[p.course].pass).length;
    const rule = !done ? `전선 ${ELECTIVES.min}과목 이상 (지금 ${picked})`
      : state.semester <= 3 ? `전선은 ${ELECTIVES.max}과목, ${cap}학점까지` : cap > ELECTIVES.maxCredits ? `지난 학기 평점 덕분에 ${cap}학점까지` : `${cap}학점까지 (평점 3.5 이상이면 24)`;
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
        text: `${taken ? '✓ ' : ''}${c.name}\n${many ? c.pass ? `P/NP·${c.credits}학점·상한 밖` : `${listed(c, TAG, 2)}·${c.credits}학점${other(c) && '·타'}` : info(c, true)}`,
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
