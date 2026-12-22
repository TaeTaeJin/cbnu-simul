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

export class Grades extends Phaser.Scene {
  constructor() {
    super('grades');
  }

  create({ state, message, banner }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const last = state.semester >= LAST_SEMESTER;
    panel(this, 120, 12, 400, 296);
    label(this, 136, 22, `${semesterName(state.semester)} 성적`, '#ffd94f', 24);
    label(this, 504, 30, `누적 평점 ${gpa(state.history).toFixed(2)} / 4.5`, '#ffd94f').setOrigin(1, 0);
    label(this, 504, 46, `이수 학점 ${earnedCredits(state.history)} / ${GRADUATION_CREDITS}`, '#ffc4cf').setOrigin(1, 0);
    state.history
      .filter(({ course }) => COURSES[course].semester === state.semester)
      .forEach(({ course, score }, i) => {
        const y = 62 + i * 22;
        label(this, 136, y, COURSES[course].name);
        label(this, 440, y, score === null ? '-' : score.toFixed(1)).setOrigin(1, 0);
        label(this, 504, y, score === null ? 'P' : letterGrade(score)).setOrigin(1, 0);
      });
    label(this, 136, 240, banner ?? '', '#ffd94f', 12, 368);
    label(this, 136, 256, message ?? '', '#ffc4cf', 12, 368);
    if (last) label(this, 320, 296, '여기까지 준비된 이야기입니다. 3학년은 곧 이어집니다.', '#ffc4cf').setOrigin(0.5);
    menu(this, [last
      ? { text: '타이틀로', help: '타이틀 화면으로 갑니다.', run: () => this.scene.start('title', { confirm: false }) }
      : { text: '방학으로', help: '방학으로 넘어갑니다.', run: () => act(this, state, { type: 'next' }) },
    { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) }], 178, 320, 140, 28, 2);
  }
}
