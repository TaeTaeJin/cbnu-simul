import Phaser from 'phaser';
import { assignmentCourse, availableActions, buddyChance, isTeamAssignment } from '../../core';
import type { Action, AssignmentMode, ClubSlot, GameState, Place, WorkId } from '../../core/types';
import {
  ASSIGNMENT, CAFFEINE, CLUBS, COST, GROUP_STUDY, LEISURE_MONEY, PLACE, TUTOR_NEEDS, WORK,
} from '../../data/balance';
import { COURSES } from '../../data/courses';
import { addCampus, reducedMotion } from '../campus';
import { label, menu, panel, type MenuItem } from '../menu';
import { ABILITY, CLUB, EXP, JOB, PLACE_NAME, WORK_NAME, semesterName, shortName } from '../names';
import { act, type SceneData } from '../play';
import { placeScenery } from '../scenery';
import type { Change } from '../summary';

/** 버튼용 과목명. 띄어쓰기 없는 긴 이름은 두 줄에 안 들어가 줄인다. */
const buttonName = (name: string): string => (name.includes(' ') ? name : shortName(name));

const MODE: Record<AssignmentMode, string> = { direct: '직접', assist: 'AI 보조', delegate: '전적 위임' };

interface View {
  title: string;
  items: MenuItem[];
  back?: string; // 상위 하위 메뉴. ''는 첫 메뉴
}

export class Campus extends Phaser.Scene {
  constructor() {
    super('campus');
  }

  create(data: SceneData): void {
    const { state, sub = '' } = data;
    const place = sub.startsWith('study:') ? placeScenery(sub.slice(6) as Place) : data.place;
    addCampus(this, state.menhera, 200, 196, place);
    this.status(state);
    this.sheet(state);

    const view = this.view(data, sub);
    // 두 줄까지는 고정, 더 길면 위로 늘린다
    const words = label(this, 16, 0, view.title, '#fff0f2', 12, 608).setDepth(1);
    const height = Math.max(40, words.height + 6);
    panel(this, 8, 282 - height, 624, height);
    words.setY(285 - height);
    const open = (next: string) => this.scene.restart({ ...data, banner: undefined, pops: undefined, sub: next });
    if (view.back !== undefined) {
      view.items.push({ text: '돌아가기', run: () => open(view.back!) });
      this.input.keyboard!.on('keydown-ESC', () => open(view.back!));
    }
    menu(this, view.items, 8, 284, sub ? 153 : 121, 34, sub ? 4 : 5, !sub);
    if (data.pops) this.floatUp(data.pops);
    if (data.banner) this.flash(data.banner);
  }

  private view(data: SceneData, sub: string): View {
    const { state, message } = data;
    const actions = availableActions(state);
    const open = (next: string) => () => this.scene.restart({ ...data, banner: undefined, pops: undefined, sub: next });
    const run = (action: Action) => () => act(this, state, action);
    /** 지금 할 수 있는 행동이면 켜진 버튼 */
    const button = (text: string, action: Action): MenuItem => ({
      text,
      enabled: actions.some((a) => Object.entries(action).every(([k, v]) => (a as Record<string, unknown>)[k] === v)),
      run: run(action),
    });
    const group = (text: string, next: string, types: Action['type'][]): MenuItem =>
      ({ text, enabled: actions.some((a) => types.includes(a.type)), run: open(next) });
    const majors = state.courses.filter((p) => p.readiness !== null).map((p) => p.course);
    const jobs = (make: (job: keyof typeof JOB) => Action) =>
      (Object.keys(JOB) as (keyof typeof JOB)[]).map((job) => button(JOB[job], make(job)));

    if (sub === 'study') {
      const spot = PLACE.clubRoom;
      return {
        title: `어디서 공부할까?  도서관: 멘탈${PLACE.library.mental}\n동아리방: 멘탈+${spot.mental}, 인맥+${spot.network}, ${spot.slack * 100}% 확률로 놀게 됨, 족보 기회`,
        items: (Object.keys(PLACE_NAME) as Place[]).map((place) => ({
          text: PLACE_NAME[place],
          enabled: actions.some((a) => (a.type === 'focusStudy' || a.type === 'studyAll') && a.place === place),
          run: open(`study:${place}`),
        })),
        back: '',
      };
    }
    if (sub.startsWith('study:')) {
      const place = sub.slice(6) as Place;
      return {
        title: `${PLACE_NAME[place]}: 과목 집중 ${COST.focusStudy}AP, 전 과목 ${COST.studyAll}AP`,
        items: [
          ...majors.map((course) => button(buttonName(COURSES[course].name), { type: 'focusStudy', course, place })),
          button('전 과목 공부', { type: 'studyAll', place }),
        ],
        back: 'study',
      };
    }
    if (sub === 'dev') {
      return {
        title: `무엇을 만들까? 팀 프로젝트에서 좋은 동료를 만날 확률 ${Math.round(buddyChance(state) * 100)}%.\n만나면 부담이 줄고 더 배웁니다.`,
        items: [
          group(`개발 공부 ${COST.devStudy}AP`, 'devStudy', ['devStudy']),
          group(`개인 프로젝트 ${COST.project}AP`, 'project', ['project']),
          group(`팀 프로젝트 ${COST.teamProject}AP\n동료 ${Math.round(buddyChance(state) * 100)}%`, 'teamProject', ['teamProject']),
        ],
        back: '',
      };
    }
    if (sub === 'devStudy' || sub === 'project' || sub === 'teamProject') {
      const name = sub === 'devStudy' ? '개발 공부' : sub === 'project' ? '개인 프로젝트' : '팀 프로젝트';
      return { title: `${name}: 어느 직군?`, items: jobs((job) => ({ type: sub, job })), back: 'dev' };
    }
    if (sub === 'club') {
      return {
        title: `동아리 활동 ${COST.clubActivity}AP. 가입한 곳마다 턴당 한 번.`,
        items: (['dept', 'central'] as ClubSlot[]).map((slot) => {
          const id = state.clubs[slot];
          const kind = slot === 'dept' ? '학부' : '중앙';
          const text = id ? `${CLUB[id]}${state.clubDone[slot] ? ' (했음)' : `\n인맥+${CLUBS[id].network}`}` : `${kind}: 가입 안 함`;
          return button(text, { type: 'clubActivity', slot });
        }),
        back: '',
      };
    }
    if (sub === 'assignment') {
      const course = assignmentCourse(state);
      const team = isTeamAssignment(state) ? ` (팀 과제, 좋은 동료 ${Math.round(buddyChance(state) * 100)}%)` : '';
      const target = course === null ? '' : `${COURSES[course].name}${team}`;
      return {
        title: `${target} 과제를 어떻게 할까?\nAI에 맡기면 이번 턴 시험에서 그 과목 준비도가 깎입니다.`,
        items: (Object.keys(MODE) as AssignmentMode[]).map((mode) => {
          const { ap, exam } = ASSIGNMENT[mode];
          return button(`${MODE[mode]} ${ap}AP${exam ? `\n시험 -${exam}` : ''}`, { type: 'assignment', mode });
        }),
        back: '',
      };
    }
    if (sub === 'work') {
      return {
        title: `아르바이트 ${COST.work}AP. 과외는 학습 능력 ${TUTOR_NEEDS.lrn} 이상이나 평점 ${TUTOR_NEEDS.gpa} 이상.`,
        items: (Object.keys(WORK_NAME) as WorkId[]).map((work) =>
          button(`${WORK_NAME[work]}\n+${WORK[work].money}머니 피로+${WORK[work].fatigue}`, { type: 'work', work })),
        back: '',
      };
    }
    if (sub === 'rest') {
      return {
        title: '어떻게 쉴까?',
        items: [
          button(`휴식 ${COST.rest}AP`, { type: 'rest' }),
          button(`여가 ${COST.leisure}AP\n${LEISURE_MONEY}머니`, { type: 'leisure' }),
          button(`운동 ${COST.exercise}AP\n체력 +1`, { type: 'exercise' }),
        ],
        back: '',
      };
    }
    if (sub === 'offer' && state.offer) {
      const team = state.offer === 'teamProject';
      const offered = team
        ? jobs((job) => ({ type: 'acceptOffer', job }))
        : majors.map((course) => button(buttonName(COURSES[course].name), { type: 'acceptOffer', course }));
      return {
        title: team
          ? `★ 친구: "같이 팀 프로젝트 하자!"  ${COST.offerTeam}AP, 좋은 동료 확정. 직군을 고르면 수락.`
          : `★ 친구: "같이 스터디 하자!"  ${COST.offerStudy}AP, 준비도+${GROUP_STUDY.readiness}, 멘탈+${GROUP_STUDY.mental}, 인맥+${GROUP_STUDY.network}. 과목을 고르면 수락.`,
        items: [...offered, button('거절하기', { type: 'declineOffer' })],
        back: '', // 돌아가기는 결정을 미룬다. 턴이 끝나면 사라진다
      };
    }

    // 안내를 메시지 칸에 붙이면 긴 결과 문구와 함께 넘쳐서 버튼에 적는다.
    const blocked = actions.some((a) => a.type === 'next') ? '' : '\n과제 먼저';
    const items: MenuItem[] = [
      group('공부', 'study', ['focusStudy', 'studyAll']),
      group('개발·프로젝트', 'dev', ['devStudy', 'project', 'teamProject']),
      group('동아리', 'club', ['clubActivity']),
      group(state.assignmentDone ? '과제 (냈음)' : '과제', 'assignment', ['assignment']),
      group('알바', 'work', ['work']),
      group('휴식·운동', 'rest', ['rest', 'leisure', 'exercise']),
      button(`카페인\n${CAFFEINE.money}머니 AP+${CAFFEINE.ap}`, { type: 'caffeine' }),
      button(`턴 마치기${blocked}`, { type: 'next' }),
    ];
    if (state.offer) items.push({ text: '★ 친구의 제안', run: open('offer') });
    return { title: message || '이번 턴에 할 일을 고르세요.', items };
  }

  /** 오르내린 수치를 캐릭터 위로 띄운다. 움직임 줄이기 설정이면 제자리에서 사라진다. */
  private floatUp(pops: Change[]): void {
    pops.slice(0, 6).forEach((pop, i) => {
      const words = label(this, 112, 142 + i * 18, pop.text, pop.good ? '#ffe98a' : '#ffb3b3', 12)
        .setOrigin(0.5).setBackgroundColor('#2c0a16').setPadding(6, 2, 6, 1);
      words.x = Math.max(words.x, words.width / 2 + 4); // 긴 문구가 왼쪽으로 잘리지 않게
      const rise = reducedMotion() ? 0 : 46;
      this.tweens.add({ targets: words, y: words.y - rise, delay: i * 90, duration: 1700 });
      this.tweens.add({ targets: words, alpha: 0, delay: 1300 + i * 90, duration: 400 });
    });
  }

  private flash(text: string): void {
    const box = this.add.rectangle(210, 110, 400, 52, 0xffd94f).setStrokeStyle(3, 0xfff3b8);
    const words = label(this, 210, 110, text, '#32101c', 12, 388).setOrigin(0.5).setAlign('center');
    this.tweens.add({ targets: [box, words], alpha: 0, delay: 2600, duration: 500 });
  }

  private status(state: GameState): void {
    panel(this, 0, 0, 640, 30);
    const clubs = [state.clubs.dept, state.clubs.central].flatMap((id) => (id ? [CLUB[id]] : [])).join(', ');
    label(this, 8, 8, `${semesterName(state.semester)} 행동 턴 ${state.phase === 'turn1' ? 1 : 2}  ${clubs}`, '#ffd94f');
    label(this, 632, 8, `AP ${state.ap}   멘탈 ${Math.round(state.mental)}${state.menhera ? ' (멘헤라)' : ''}   피로 ${Math.round(state.fatigue)}   ${state.money}머니`).setOrigin(1, 0);
  }

  /** 과목 준비도, 능력치, 경험 지표 */
  private sheet(state: GameState): void {
    panel(this, 424, 32, 208, 208);
    const majors = state.courses.filter((p) => p.readiness !== null);
    majors.forEach((p, i) => {
      label(this, 432, 34 + i * 14, shortName(COURSES[p.course].name), '#ffd94f');
      const sheet = state.cheatsheets.includes(p.course) ? '족 ' : '';
      label(this, 624, 34 + i * 14, `${sheet}${Math.round(p.readiness!)}`, '#ffd94f').setOrigin(1, 0);
    });
    const grid = (top: number, color: string, entries: [string, number][]) =>
      entries.forEach(([name, value], i) => {
        const x = 432 + (i % 2) * 100;
        const y = top + Math.floor(i / 2) * 14;
        label(this, x, y, name, color);
        label(this, x + 92, y, String(Math.round(value)), color).setOrigin(1, 0);
      });
    grid(120, '#fff0f2', (Object.keys(ABILITY) as (keyof typeof ABILITY)[]).map((id) => [ABILITY[id], state.abilities[id]]));
    grid(178, '#ffc4cf', (Object.keys(EXP) as (keyof typeof EXP)[]).map((id) => [EXP[id], state.exp[id]]));
  }
}
