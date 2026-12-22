import Phaser from 'phaser';
import { GRADUATION_CREDITS, earnedCredits, gpa, letterGrade } from '../../core';
import { COURSES } from '../../data/courses';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { semesterName } from '../names';
import { act, type SceneData } from '../play';
import { openRecords } from './records';

/** 지금은 2-2 성적까지 */
const LAST_SEMESTER = 3;

/** 열 이름과 오른쪽 끝(D105) */
const COLUMNS: [string, number][] = [['평소', 340], ['과제', 390], ['중간', 440], ['기말', 490], ['최종', 560], ['등급', 616]];

export class Grades extends Phaser.Scene {
  constructor() {
    super('grades');
  }

  create({ state, message, banner }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const last = state.semester >= LAST_SEMESTER;
    panel(this, 8, 12, 624, 296);
    label(this, 24, 22, `${semesterName(state.semester)} 성적`, '#ffd94f', 24);
    label(this, 616, 26, `누적 평점 ${gpa(state.history).toFixed(2)} / 4.5`, '#ffd94f').setOrigin(1, 0);
    label(this, 616, 42, `이수 학점 ${earnedCredits(state.history)} / ${GRADUATION_CREDITS}`, '#ffc4cf').setOrigin(1, 0);
    const right = (x: number, y: number, text: string, color?: string) => label(this, x, y, text, color).setOrigin(1, 0);
    label(this, 24, 62, '과목', '#ffc4cf');
    COLUMNS.forEach(([title, x]) => right(x, 62, title, '#ffc4cf'));
    const shown = (v: number | null | undefined) => (v === null || v === undefined ? '-' : String(Math.round(v)));
    state.history
      .filter(({ course }) => COURSES[course].semester === state.semester)
      .forEach(({ course, score }, i) => {
        const y = 80 + i * 20;
        const p = state.courses.find((c) => c.course === course);
        const graded = score !== null && p;
        label(this, 24, y, `${COURSES[course].name}${p?.blank ? ' (백지)' : ''}`);
        const cells = !graded ? ['-', '-', '-', '-', '-', 'P']
          : [shown(p.prep), p.assignment === null ? '평균' : shown(p.assignment), shown(p.midterm), shown(p.final), score.toFixed(1), letterGrade(score)];
        cells.forEach((text, n) => right(COLUMNS[n][1], y, text, n >= 4 ? '#ffd94f' : undefined));
      });
    label(this, 24, 226, '평소 30% · 과제 20% · 중간 25% · 기말 25% · 과제 "평균"은 낸 과제의 평균', '#ffc4cf');
    label(this, 24, 244, banner ?? '', '#ffd94f', 12, 592);
    label(this, 24, 272, message ?? '', '#ffc4cf', 12, 592);
    if (last) label(this, 320, 296, '여기까지 준비된 이야기입니다. 3학년은 곧 이어집니다.', '#ffc4cf').setOrigin(0.5);
    menu(this, [last
      ? { text: '타이틀로', help: '타이틀 화면으로 갑니다.', run: () => this.scene.start('title', { confirm: false }) }
      : { text: '방학으로', help: '방학으로 넘어갑니다.', run: () => act(this, state, { type: 'next' }) },
    { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) }], 178, 320, 140, 28, 2);
  }
}
