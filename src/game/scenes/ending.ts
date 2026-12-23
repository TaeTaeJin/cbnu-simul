import Phaser from 'phaser';
import { creditsOf, gpa, letterGrade } from '../../core';
import type { EndingId, GameState } from '../../core/types';
import { COURSES } from '../../data/courses';
import { ENDINGS, JOB_LINES, LAB_LINES } from '../../data/endings';
import { GRADUATION_CREDITS } from '../../data/balance';
import { METHODS } from '../../data/methods';
import { setSeason } from '../art';
import { addCampus } from '../campus';
import { effectsOn, STILL } from '../effects';
import { topClub, topCompanion } from '../companions';
import { drawEnding, ENDING_ART } from '../endingArt';
import { finalScreen } from '../finalScreens';
import { label, menu, panel } from '../menu';
import { CLUB, JOB, shortName } from '../names';
import { act, opened, type SceneData } from '../play';
import { TRAITS } from '../../data/traits';
import { sfx } from '../sound';
import { openRecords } from './records';
import { openRetrospect } from './retrospect';

/** 다시 해 보고 싶게 하는 마지막 문장 */
const AFTER: Partial<Record<EndingId, string>> = {
  jobFail: '이번에 막힌 문제는 다음에 아는 문제가 된다.',
  gradFail: '읽다 만 논문에는 아직 책갈피가 꽂혀 있다.',
  burnout: '푹 자고 나면 하고 싶은 것이 다시 보일 것이다.',
  jobEarly: '졸업식 날에는 반차를 쓰기로 했다.',
  deferred: '남은 한 학기는 새 시간표를 짤 기회다.',
};

/** 4-2 성적 뒤의 모든 화면: 마지막 계절학기, 최종 전형, 엔딩 (D108, D115, D118). */
export class Ending extends Phaser.Scene {
  private draw?: (time: number) => void;

  constructor() {
    super('ending');
  }

  create(data: SceneData): void {
    const { state } = data;
    this.draw = undefined;
    addCampus(this, state.menhera, 60, 250, 'campus', false);
    if (state.phase === 'seasonal') return this.seasonal(data);
    if (state.phase === 'finalBoss') return finalScreen(this, data);
    this.ending(state);
  }

  update(time: number): void {
    this.draw?.(time);
  }

  private seasonal({ state, banner }: SceneData): void {
    panel(this, 100, 24, 440, 260);
    label(this, 320, 52, '마지막 계절학기', '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 92, '4-2가 끝난 겨울, 남은 것을 채웠습니다.\n이제 졸업할 수 있습니다.').setOrigin(0.5).setAlign('center');
    label(this, 320, 160, curriculum(state)).setOrigin(0.5);
    label(this, 320, 180, `이수 학점 ${creditsOf(state)} / ${GRADUATION_CREDITS} · 누적 평점 ${gpa(state.history).toFixed(2)} / 4.5`, '#ffd94f').setOrigin(0.5);
    label(this, 320, 224, banner ?? '', '#ffc4cf', 12, 424).setOrigin(0.5).setAlign('center');
    menu(this, [
      { text: '계속', help: '졸업 판정으로 갑니다.', run: () => act(this, state, { type: 'next' }) },
      { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) },
    ], 178, 320, 140, 28, 2);
  }

  /** 그림, 문구, 4년의 요약 (D121) */
  private ending(state: GameState): void {
    const id = state.ending!;
    const { name, text } = ENDINGS.find((e) => e.id === id)!;
    const run = state.finalRun;
    const extra = id === 'grad' && run?.lab ? LAB_LINES[run.lab]
      : id.startsWith('job') && id !== 'jobFail' && run?.job ? JOB_LINES[run.job] : '';
    const hopeful = id === 'jobFail' || id === 'gradFail' || id === 'burnout' || id === 'deferred';
    setSeason('spring');

    panel(this, 8, 8, 624, 36).setFillStyle(0x2c0a16, 1);
    // 새 특성이 열렸으면 제목을 왼쪽으로 옮기고 알린다(D161)
    label(this, opened.trait ? 20 : 320, 26, `엔딩 · ${name}`, '#ffd94f', 24).setOrigin(opened.trait ? 0 : 0.5, 0.5);
    if (opened.trait) label(this, 622, 26, `★ 새 입학 특성이 열렸습니다: ${TRAITS[opened.trait].name}`, '#8fe0a0').setOrigin(1, 0.5);

    const texture = this.textures.exists('ending')
      ? (this.textures.get('ending') as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas('ending', ENDING_ART.w, ENDING_ART.h)!;
    this.add.rectangle(8, 50, ENDING_ART.w + 8, ENDING_ART.h + 8, 0xfff0f2).setOrigin(0);
    this.add.image(12, 54, 'ending').setOrigin(0);
    const paint = (time: number) => {
      drawEnding(texture.context, id, time / 1000);
      texture.refresh();
    };
    if (effectsOn()) this.draw = paint;
    paint((effectsOn() ? this.game.loop.time / 1000 : STILL) * 1000);

    panel(this, 8, 262, 624, 52);
    const story = [text, extra, AFTER[id] ?? ''].filter(Boolean).join(' ');
    label(this, 320, 288, story, '#fff0f2', 12, 600).setOrigin(0.5).setAlign('center');

    this.summary(state);
    menu(this, [
      { text: '4년의 회고', help: '어떤 4년이었는지 돌아봅니다. 플레이 유형, 전환점, 학년별 이야기.', run: () => openRetrospect(this, state) },
      { text: '타이틀로', help: '크레딧을 보고 타이틀 화면으로 갑니다. 크레딧은 아무 키로 넘깁니다.', run: () => { opened.trait = null; this.scene.start('credits', { state }); } },
      { text: '도감', help: '지금까지 본 엔딩을 봅니다.', run: () => this.scene.start('dex', { back: state }) },
      { text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) },
    ], 34, 324, 140, 28, 4, false, 320);
    sfx(hopeful ? 'lose' : 'win');
  }

  private summary(state: GameState): void {
    panel(this, 302, 50, 330, 210);
    let y = 55;
    const line = (title: string, body: string) => {
      label(this, 310, y, title, '#ffc4cf');
      const words = label(this, 310, y + 14, body, '#fff0f2', 12, 316).setLineSpacing(1);
      y += words.height + 17;
    };
    line(`평점 ${gpa(state.history).toFixed(2)} / 4.5 · 이수 ${creditsOf(state)}학점`, curriculum(state));
    const tag = (Object.keys(JOB) as (keyof typeof JOB)[]).sort((a, b) => state.jobTags[b] - state.jobTags[a])[0];
    const feats = [state.hackathonWon ? '해커톤 90점 이상' : '', state.labContact ? '학부연구생' : ''].filter(Boolean);
    line('진로 준비', `프로젝트 ${Math.round(state.exp.project)} · 코딩 ${Math.round(state.exp.coding)} · ${JOB[tag]} 태그 ${Math.round(state.jobTags[tag])}${feats.length ? `\n${feats.join(' · ')}` : ''}`);
    const names = state.methods.map((m) => METHODS[m].name);
    line(`공부법 ${names.length}개`, names.length > 7 ? `${names.slice(0, 7).join(', ')} 외 ${names.length - 7}` : names.join(', ') || '없음');
    // 고비: 가장 낮은 점수의 시험, 재수강, 다시 도전
    const worst = state.history.filter((h) => h.score !== null).sort((a, b) => a.score! - b.score!)[0];
    const retakes = state.history.filter((h) => h.retake).length;
    line('고비였던 순간', [
      worst ? `${shortName(COURSES[worst.course].name)} ${Math.round(worst.score!)}점` : '',
      retakes ? `재수강 ${retakes}과목` : '',
      state.finalRun?.retried ? '떨어지고 다시 지원' : '',
    ].filter(Boolean).join(' · ') || '큰 고비 없이 지나왔다');
    const friend = topCompanion(state);
    const club = topClub(state);
    const people = [friend ? `${friend.name} ${friend.times}번` : '', club ? `${CLUB[club.club]} ${club.times}번` : ''].filter(Boolean);
    if (people.length) line('함께한 사람과 동아리', people.join(' · '));
  }
}

/** 졸업에 필요한 갈래별 이수(F는 뺀다) */
function curriculum(state: GameState): string {
  const passed = state.history.filter((h) => h.score === null || letterGrade(h.score) !== 'F').map((h) => COURSES[h.course]);
  const isReq = (c: (typeof COURSES)[number]) => c.kind === 'req' || (state.track !== null && c.reqFor === state.track);
  const count = (kind: 'elec' | 'gen') => passed.filter((c) => c.kind === kind && !isReq(c)).length;
  const required = COURSES.filter(isReq).length;
  return `전필 ${passed.filter(isReq).length}/${required} · 전선 ${count('elec')}과목 · 교양 ${count('gen')}과목`;
}
