import Phaser from 'phaser';
import { GRADUATION_CREDITS, availableActions, creditsOf, gpa, letterGrade } from '../../core';
import type { TrackId } from '../../core/types';
import { COURSES } from '../../data/courses';
import { addCampus } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { TRACK, semesterName } from '../names';
import { act, type SceneData } from '../play';
import { semesterReview } from '../review';
import { openRecords } from './records';
import { TRACK_HELP } from '../semesterStart';

/** 열 이름과 오른쪽 끝(D105) */
const COLUMNS: [string, number][] = [['평소', 340], ['과제', 390], ['중간', 440], ['기말', 490], ['최종', 560], ['등급', 616]];

export class Grades extends Phaser.Scene {
  constructor() {
    super('grades');
  }

  create({ state, message, banner }: SceneData): void {
    addCampus(this, state.menhera, 60, 250);
    panel(this, 8, 12, 624, 296);
    label(this, 24, 22, `${semesterName(state.semester)} 성적`, '#ffd94f', 24);
    label(this, 616, 26, `누적 평점 ${gpa(state.history).toFixed(2)} / 4.5`, '#ffd94f').setOrigin(1, 0);
    label(this, 616, 42, `이수 학점 ${creditsOf(state)} / ${GRADUATION_CREDITS}`, '#ffc4cf').setOrigin(1, 0);
    const right = (x: number, y: number, text: string, color?: string) => label(this, x, y, text, color).setOrigin(1, 0);
    label(this, 24, 62, '과목', '#ffc4cf');
    COLUMNS.forEach(([title, x]) => right(x, 62, title, '#ffc4cf'));
    const shown = (v: number | null | undefined) => (v === null || v === undefined ? '-' : String(Math.round(v)));
    // 지난 학기 과목을 다시 들은 것도 보이게 이번 학기의 수강 목록을 따른다(D109)
    const taken = state.courses.flatMap((p) => {
      const record = state.history.find((h) => h.course === p.course);
      return record ? [{ p, record }] : [];
    });
    const gap = taken.length > 9 ? 14 : taken.length > 8 ? 16 : taken.length > 7 ? 18 : 20;
    taken.forEach(({ p, record: { course, score } }, i) => {
        const y = 80 + i * gap;
        const graded = score !== null;
        label(this, 24, y, `${COURSES[course].name}${p.retake ? ' (재수강, 최고 B+)' : ''}${p.blank ? ' (백지)' : ''}`);
        const cells = !graded ? ['-', '-', '-', '-', '-', 'P']
          : [shown(p.prep), p.assignment === null ? '평균' : shown(p.assignment), shown(p.midterm), shown(p.final), score.toFixed(1), letterGrade(score)];
        cells.forEach((text, n) => right(COLUMNS[n][1], y, text, n >= 4 ? '#ffd94f' : undefined));
      });
    label(this, 24, 226, '평소 30% · 과제 20% · 중간 25% · 기말 25% · 과제 "평균"은 낸 과제의 평균', '#ffc4cf');
    const review = label(this, 24, 243, [banner, ...semesterReview(state)].filter(Boolean).join('\n'), '#ffd94f', 12, 592);
    // 2-2에는 아래에 전공 안내가 있어 자리가 있을 때만 적는다
    if (message && review.height < 34 && state.semester !== 3) label(this, 24, 286, message, '#ffc4cf', 12, 592);
    // 2-2 끝에는 전공을 골라야 넘어간다(D14)
    const actions = availableActions(state);
    const tracks = state.semester === 3 ? (Object.keys(TRACK) as TrackId[]) : [];
    if (tracks.length) {
      label(this, 320, 296, state.track ? `고른 전공: ${TRACK[state.track]}` : '세부 전공을 고르세요.', '#ffd94f').setOrigin(0.5);
    }
    const ready = actions.some((a) => a.type === 'next');
    const items: MenuItem[] = [
      ...tracks.map((track): MenuItem => ({
        text: `${state.track === track ? '✓ ' : ''}${TRACK[track]} 전공`,
        help: TRACK_HELP[track],
        enabled: state.track !== track,
        run: () => act(this, state, { type: 'chooseTrack', track }),
      })),
      {
        text: state.semester === 7 ? '졸업 판정' : '방학으로',
        help: state.semester === 7 ? '졸업 학점을 확인합니다.' : '방학으로 넘어갑니다.',
        enabled: ready,
        why: '전공을 먼저 고르세요',
        run: () => act(this, state, { type: 'next' }),
      },
      { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) },
    ];
    menu(this, items, 320 - (items.length * 144 - 4) / 2, 320, 140, 28, items.length);
  }
}
