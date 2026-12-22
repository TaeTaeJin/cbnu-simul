import Phaser from 'phaser';
import { assignmentCourse, availableActions, buddyChance, isTeamAssignment } from '../../core';
import type { Action, AssignmentMode, ClubSlot, GameState, Place, WorkId } from '../../core/types';
import {
  ASSIGNMENT, CAFFEINE, CLUBS, COST, EFFECT, GROUP_STUDY, LEISURE_MONEY, PLACE, TUTOR_NEEDS, WORK,
} from '../../data/balance';
import { COURSES } from '../../data/courses';
import { addCampus, reducedMotion } from '../campus';
import { ABILITY_HELP, ACTION_HELP, EXP_HELP, GAUGE, VALUE_HELP } from '../help';
import { icon, type IconName } from '../icons';
import { covered, label, menu, panel, type MenuItem } from '../menu';
import { ABILITY, CLUB, EXP, JOB, PLACE_NAME, WORK_NAME, semesterName, shortName } from '../names';
import { act, type SceneData } from '../play';
import { placeScenery } from '../scenery';
import { tutorialSeen } from '../tutorialSeen';
import { scheduleOverlay } from '../scheduleView';
import type { Change } from '../summary';
import { values, type ValueArea } from '../tooltip';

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
    const areas = [...this.status(state), ...this.todo(state), ...this.sheet(state)];

    const view = this.view(data, sub);
    // 두 줄까지는 고정, 더 길면 위로 늘린다
    const words = label(this, 16, 0, view.title, '#fff0f2', 12, 608).setDepth(1);
    const height = Math.max(40, words.height + 6);
    panel(this, 8, 282 - height, 624, height);
    words.setY(285 - height);
    const tipBottom = 280 - height; // 설명이 안내 문장을 가리지 않게
    const open = (next: string) => this.scene.restart({ ...data, tutorial: undefined, banner: undefined, pops: undefined, sub: next });
    if (view.back !== undefined) {
      view.items.push({ text: '돌아가기', help: ACTION_HELP.back, run: () => open(view.back!) });
      // 일정표를 닫는 Esc는 뒤로 가지 않는다. 이 처리가 일정표보다 먼저 등록돼야 한다
      this.input.keyboard!.on('keydown-ESC', () => {
        if (!covered.has(this)) open(view.back!);
      });
    }
    menu(this, view.items, 8, 284, sub ? 153 : 121, 34, sub ? 4 : 5, !sub, tipBottom);
    values(this, areas, tipBottom);
    scheduleOverlay(this, state);
    if (data.pops) this.floatUp(data.pops);
    if (data.banner) this.flash(data.banner);
    // 첫 행동 턴에 한 번, 도움말에서 다시 볼 때
    const first = state.semester === 0 && state.phase === 'turn1' && !tutorialSeen();
    if (!sub && (first || data.tutorial)) {
      this.scene.launch('tutorial', { state, step: 0 });
      this.scene.pause();
    }
  }

  private view(data: SceneData, sub: string): View {
    const { state, message } = data;
    const actions = availableActions(state);
    const open = (next: string) => () => this.scene.restart({ ...data, tutorial: undefined, banner: undefined, pops: undefined, sub: next });
    const run = (action: Action) => () => act(this, state, action);
    /** 지금 할 수 있는 행동이면 켜진 버튼 */
    const button = (text: string, help: string, action: Action, picture?: IconName): MenuItem => ({
      text,
      help,
      icon: picture,
      enabled: actions.some((a) => Object.entries(action).every(([k, v]) => (a as Record<string, unknown>)[k] === v)),
      run: run(action),
    });
    const group = (text: string, help: string, next: string, types: Action['type'][], picture?: IconName): MenuItem =>
      ({ text, help, icon: picture, enabled: actions.some((a) => types.includes(a.type)), run: open(next) });
    const majors = state.courses.filter((p) => p.readiness !== null).map((p) => p.course);
    const jobs = (make: (job: keyof typeof JOB) => Action, help: (job: keyof typeof JOB) => string) =>
      (Object.keys(JOB) as (keyof typeof JOB)[]).map((job) => button(JOB[job], help(job), make(job)));

    if (sub === 'study') {
      const spot = PLACE.clubRoom;
      return {
        title: `어디서 공부할까?  도서관: 멘탈${PLACE.library.mental}\n동아리방: 멘탈+${spot.mental}, 인맥+${spot.network}, ${spot.slack * 100}% 확률로 놀게 됨, 족보 기회`,
        items: (Object.keys(PLACE_NAME) as Place[]).map((place) => ({
          text: PLACE_NAME[place],
          help: ACTION_HELP[place],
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
          ...majors.map((course) => button(buttonName(COURSES[course].name), ACTION_HELP.focus(COURSES[course].name, place), { type: 'focusStudy', course, place })),
          button('전 과목 공부', ACTION_HELP.studyAll(place), { type: 'studyAll', place }),
        ],
        back: 'study',
      };
    }
    if (sub === 'dev') {
      return {
        title: `무엇을 만들까? 팀 프로젝트에서 좋은 동료를 만날 확률 ${Math.round(buddyChance(state) * 100)}%.\n만나면 부담이 줄고 더 배웁니다.`,
        items: [
          group(`개발 공부 ${COST.devStudy}AP`, ACTION_HELP.devStudy, 'devStudy', ['devStudy']),
          group(`개인 프로젝트 ${COST.project}AP`, ACTION_HELP.project, 'project', ['project']),
          group(`팀 프로젝트 ${COST.teamProject}AP\n동료 ${Math.round(buddyChance(state) * 100)}%`, ACTION_HELP.teamProject, 'teamProject', ['teamProject']),
        ],
        back: '',
      };
    }
    if (sub === 'devStudy' || sub === 'project' || sub === 'teamProject') {
      const name = sub === 'devStudy' ? '개발 공부' : sub === 'project' ? '개인 프로젝트' : '팀 프로젝트';
      return { title: `${name}: 어느 직군?`, items: jobs((job) => ({ type: sub, job }), (job) => ACTION_HELP.job(sub, job)), back: 'dev' };
    }
    if (sub === 'club') {
      return {
        title: `동아리 활동 ${COST.clubActivity}AP. 가입한 곳마다 턴당 한 번.`,
        items: (['dept', 'central'] as ClubSlot[]).map((slot) => {
          const id = state.clubs[slot];
          const kind = slot === 'dept' ? '학부' : '중앙';
          const text = id ? `${CLUB[id]}${state.clubDone[slot] ? ' (했음)' : `\n인맥+${CLUBS[id].network}`}` : `${kind}: 가입 안 함`;
          return button(text, id ? ACTION_HELP.clubActivity(id) : ACTION_HELP.noClub, { type: 'clubActivity', slot });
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
          return button(`${MODE[mode]} ${ap}AP${exam ? `\n시험 -${exam}` : ''}`, ACTION_HELP.assignment(mode), { type: 'assignment', mode });
        }),
        back: '',
      };
    }
    if (sub === 'work') {
      return {
        title: `아르바이트 ${COST.work}AP. 과외는 학습 능력 ${TUTOR_NEEDS.lrn} 이상이나 평점 ${TUTOR_NEEDS.gpa} 이상.`,
        items: (Object.keys(WORK_NAME) as WorkId[]).map((work) =>
          button(`${WORK_NAME[work]}\n+${WORK[work].money}머니 피로+${WORK[work].fatigue}`, ACTION_HELP.work(work), { type: 'work', work })),
        back: '',
      };
    }
    if (sub === 'rest') {
      return {
        title: '어떻게 쉴까?',
        items: [
          button(`휴식 ${COST.rest}AP`, ACTION_HELP.rest, { type: 'rest' }),
          button(`여가 ${COST.leisure}AP\n${LEISURE_MONEY}머니`, ACTION_HELP.leisure, { type: 'leisure' }),
          button(`운동 ${COST.exercise}AP\n체력 +${EFFECT.exercise.sta}`, ACTION_HELP.exercise, { type: 'exercise' }),
        ],
        back: '',
      };
    }
    if (sub === 'offer' && state.offer) {
      const team = state.offer === 'teamProject';
      const offered = team
        ? jobs((job) => ({ type: 'acceptOffer', job }), ACTION_HELP.offerJob)
        : majors.map((course) => button(buttonName(COURSES[course].name), ACTION_HELP.groupStudy(COURSES[course].name), { type: 'acceptOffer', course }));
      return {
        title: team
          ? `★ 친구: "같이 팀 프로젝트 하자!"  ${COST.offerTeam}AP, 좋은 동료 확정. 직군을 고르면 수락.`
          : `★ 친구: "같이 스터디 하자!"  ${COST.offerStudy}AP, 준비도+${GROUP_STUDY.readiness}, 멘탈+${GROUP_STUDY.mental}, 인맥+${GROUP_STUDY.network}. 과목을 고르면 수락.`,
        items: [...offered, button('거절하기', ACTION_HELP.decline, { type: 'declineOffer' })],
        back: '', // 돌아가기는 결정을 미룬다. 턴이 끝나면 사라진다
      };
    }

    if (sub === 'help') {
      return {
        title: [
          'AP로 행동을 고르고 턴을 마치면 시험을 봅니다. 과제는 안 내면 0점입니다.',
          `멘탈이 ${GAUGE.menhera} 이하면 멘헤라, 피로는 ${GAUGE.fatigue.join('·')}부터 효율이 떨어집니다.`,
          '설명의 수치는 기본값이며 피로와 성향에 따라 달라집니다.',
          '숫자키·방향키+Enter 고르기 · i 수치 설명 · Tab 일정 · Esc 뒤로',
        ].join('\n'),
        items: [{
          text: '안내 다시 보기',
          help: '첫 턴에 본 안내를 다시 봅니다.',
          run: () => this.scene.restart({ ...data, sub: '', tutorial: true, banner: undefined, pops: undefined }),
        }],
        back: '',
      };
    }

    const pending = assignmentCourse(state) !== null && !state.assignmentDone;
    if (sub === 'endTurn') {
      return {
        title: '과제를 안 내면 0점입니다. 그래도 턴을 마칠까요?',
        items: [button('안 내고 마치기', ACTION_HELP.skipAssignment, { type: 'next' })],
        back: '',
      };
    }

    const items: MenuItem[] = [
      group('공부', ACTION_HELP.study, 'study', ['focusStudy', 'studyAll'], 'study'),
      group('개발·프로젝트', ACTION_HELP.devMenu, 'dev', ['devStudy', 'project', 'teamProject'], 'dev'),
      group('동아리', ACTION_HELP.club, 'club', ['clubActivity'], 'club'),
      group(state.assignmentDone ? '과제 (냈음)' : '과제', ACTION_HELP.assignmentMenu, 'assignment', ['assignment'], 'assignment'),
      group('알바', ACTION_HELP.workMenu, 'work', ['work'], 'work'),
      group('휴식·운동', ACTION_HELP.restMenu, 'rest', ['rest', 'leisure', 'exercise'], 'rest'),
      button(`카페인\n${CAFFEINE.money}머니 AP+${CAFFEINE.ap}`, ACTION_HELP.caffeine, { type: 'caffeine' }, 'coffee'),
      // 과제를 안 낸 채 마칠 때는 한 번 더 묻는다(D80)
      pending
        ? { text: '턴 마치기', help: ACTION_HELP.next, icon: 'end', run: open('endTurn') }
        : button('턴 마치기', ACTION_HELP.next, { type: 'next' }, 'end'),
    ];
    if (state.offer) items.push({ text: '친구의 제안', help: ACTION_HELP.offerMenu, icon: 'offer', run: open('offer') });
    items.push({ text: '도움말', help: '규칙과 조작법을 봅니다.', run: open('help') });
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
    const box = this.add.rectangle(210, 138, 400, 52, 0xffd94f).setStrokeStyle(3, 0xfff3b8);
    const words = label(this, 210, 138, text, '#32101c', 12, 388).setOrigin(0.5).setAlign('center');
    this.tweens.add({ targets: [box, words], alpha: 0, delay: 2600, duration: 500 });
  }

  /** 왼쪽은 학기와 동아리, 오른쪽은 AP·멘탈·피로·돈(D73). 돌려주는 것은 설명 영역. */
  private status(state: GameState): ValueArea[] {
    panel(this, 0, 0, 640, 30);
    const mood = state.menhera ? '  (멘헤라)' : '';
    label(this, 8, 8, `${semesterName(state.semester)} 행동 턴 ${state.phase === 'turn1' ? 1 : 2} ▼${mood}`, '#ffd94f');

    const count = (x: number, name: IconName, title: string, value: number) => {
      icon(this, x, 9, name, '#ffd94f');
      const caption = label(this, x + 15, 8, title);
      label(this, caption.x + caption.width + 5, 8, String(value));
    };
    const gauge = (x: number, name: IconName, title: string, value: number, color: string, marks: readonly number[]) => {
      icon(this, x, 9, name, color);
      label(this, x + 15, 8, title);
      this.add.rectangle(x + 42, 10, 60, 10, 0x5c2234).setOrigin(0);
      this.add.rectangle(x + 42, 10, Math.round(value * 0.6), 10, Phaser.Display.Color.HexStringToColor(color).color).setOrigin(0);
      for (const mark of marks) this.add.rectangle(x + 42 + mark * 0.6, 8, 2, 14, 0xfff0f2).setOrigin(0);
      label(this, x + 106, 8, String(Math.round(value)), color);
    };
    const { mental, fatigue } = state;
    const [low, mid, high] = GAUGE.fatigue;
    const mentalColor = state.menhera || mental <= GAUGE.menhera ? '#ff6b7a' : mental <= GAUGE.menhera * 2 ? '#ffa94d' : '#8fe0a0';
    const fatigueColor = fatigue >= high ? '#ff6b7a' : fatigue >= mid ? '#ffa94d' : fatigue >= low ? '#ffd94f' : '#8fd0ff';
    count(232, 'ap', 'AP', state.ap);
    gauge(296, 'mental', '멘탈', mental, mentalColor, [GAUGE.menhera]);
    gauge(434, 'fatigue', '피로', fatigue, fatigueColor, GAUGE.fatigue);
    count(572, 'money', '돈', state.money);
    return [
      { x: 228, y: 4, w: 60, h: 22, help: VALUE_HELP.ap },
      { x: 292, y: 4, w: 134, h: 22, help: VALUE_HELP.mental },
      { x: 430, y: 4, w: 134, h: 22, help: VALUE_HELP.fatigue },
      { x: 568, y: 4, w: 68, h: 22, help: VALUE_HELP.money },
    ];
  }

  /** 이번 턴 할 일(D80) */
  private todo(state: GameState): ValueArea[] {
    const course = assignmentCourse(state);
    const lines: [string, string, string][] = [];
    if (course !== null) {
      const done = state.assignmentDone;
      const name = shortName(COURSES[course].name);
      lines.push([done ? `✓ 과제: ${name} (${MODE[done]})` : `□ 과제: ${name}`, done ? '#8fe0a0' : '#fff0f2', ACTION_HELP.assignmentMenu]);
    }
    lines.push([`□ 턴이 끝나면 ${state.phase === 'turn1' ? '중간' : '기말'}고사`, '#fff0f2', VALUE_HELP.readiness]);
    if (state.offer) {
      lines.push([`★ 친구의 제안: ${state.offer === 'teamProject' ? '팀 프로젝트' : '스터디'}`, '#ffd94f', ACTION_HELP.offerMenu]);
    }
    const clubs = [state.clubs.dept, state.clubs.central].flatMap((id) => (id ? [CLUB[id]] : [])).join(', ');
    if (clubs) lines.push([`동아리: ${clubs}`, '#ffc4cf', ACTION_HELP.club]);
    panel(this, 8, 34, 228, 22 + lines.length * 15);
    label(this, 16, 38, '이번 턴 할 일', '#ffd94f');
    label(this, 228, 38, 'i키: 수치 설명', '#ffc4cf').setOrigin(1, 0);
    return lines.map(([text, color, help], i) => {
      label(this, 16, 54 + i * 15, text, color);
      return { x: 12, y: 53 + i * 15, w: 220, h: 15, help };
    });
  }

  /** 과목 준비도, 능력치, 경험 지표 */
  private sheet(state: GameState): ValueArea[] {
    panel(this, 424, 32, 208, 208);
    const areas: ValueArea[] = [];
    const majors = state.courses.filter((p) => p.readiness !== null);
    majors.forEach((p, i) => {
      label(this, 432, 34 + i * 14, shortName(COURSES[p.course].name), '#ffd94f');
      const sheet = state.cheatsheets.includes(p.course) ? '족 ' : '';
      label(this, 624, 34 + i * 14, `${sheet}${Math.round(p.readiness!)}`, '#ffd94f').setOrigin(1, 0);
      areas.push({ x: 428, y: 34 + i * 14, w: 200, h: 14, help: `${COURSES[p.course].name}\n${VALUE_HELP.readiness.split('\n')[1]}` });
    });
    const grid = (top: number, color: string, entries: [IconName, string, number, string][]) =>
      entries.forEach(([picture, name, value, help], i) => {
        const x = 430 + (i % 2) * 101;
        const y = top + Math.floor(i / 2) * 14;
        icon(this, x, y + 1, picture, color);
        label(this, x + 15, y, name, color);
        label(this, x + 95, y, String(Math.round(value)), color).setOrigin(1, 0);
        areas.push({ x: x - 1, y, w: 98, h: 14, help });
      });
    grid(120, '#fff0f2', (Object.keys(ABILITY) as (keyof typeof ABILITY)[]).map((id) => [id, ABILITY[id], state.abilities[id], ABILITY_HELP[id]]));
    grid(178, '#ffc4cf', (Object.keys(EXP) as (keyof typeof EXP)[]).map((id) => [id, EXP[id], state.exp[id], EXP_HELP[id]]));
    return areas;
  }
}
