import Phaser from 'phaser';
import { COURSES } from '../../data/courses';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { semesterName } from '../names';
import { act, type SceneData } from '../play';

/** 보스전이 붙기 전(M3)의 시험 결과 화면 */
export class Exam extends Phaser.Scene {
  constructor() {
    super('exam');
  }

  create({ state, message, banner }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    const exam = state.phase === 'midterm' ? 'midterm' : 'final';
    panel(this, 120, 12, 400, 296);
    label(this, 136, 22, `${semesterName(state.semester)} ${exam === 'midterm' ? '중간' : '기말'}고사`, '#ffd94f', 24);
    state.courses.filter((p) => p.readiness !== null).forEach((p, i) => {
      label(this, 136, 62 + i * 22, COURSES[p.course].name);
      label(this, 504, 62 + i * 22, p[exam]!.toFixed(1)).setOrigin(1, 0);
    });
    label(this, 136, 244, banner ?? '', '#ffd94f', 12, 368);
    label(this, 136, 262, message ?? '', '#ffc4cf', 12, 368);
    menu(this, [{ text: '계속', help: '다음으로 갑니다.', run: () => act(this, state, { type: 'next' }) }], 250, 320, 140, 28);
  }
}
