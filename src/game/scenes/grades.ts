import Phaser from 'phaser';
import { gpa, letterGrade } from '../../core';
import { COURSES } from '../../data/courses';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import type { SceneData } from '../play';

export class Grades extends Phaser.Scene {
  constructor() {
    super('grades');
  }

  create({ state }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    panel(this, 120, 12, 400, 296);
    label(this, 136, 22, '성적 발표', '#ffd94f', 24);
    label(this, 504, 30, `평점 ${gpa(state.history).toFixed(2)} / 4.5`, '#ffd94f').setOrigin(1, 0);
    state.history.forEach(({ course, score }, i) => {
      const y = 62 + i * 22;
      label(this, 136, y, COURSES[course].name);
      label(this, 440, y, score === null ? '-' : score.toFixed(1)).setOrigin(1, 0);
      label(this, 504, y, score === null ? 'P' : letterGrade(score)).setOrigin(1, 0);
    });
    label(this, 320, 286, '여기까지 M1입니다. 다음 학기는 준비 중입니다.', '#ffc4cf').setOrigin(0.5);
    menu(this, [{ text: '타이틀로', run: () => this.scene.start('title') }], 250, 320, 140, 28);
  }
}
