import Phaser from 'phaser';
import {
  assignmentCourse, availableActions, boldChance, buddyChance, familyCount, repeatPlan, teamCost, creditsOf, isTeamAssignment, moodStage, atRisk, studyCost, tolerance } from '../../core';
import type {
  Action, AssignmentMode, ClubSlot, FamilyId, GameState, Place, ShopItemId, WorkId,
} from '../../core/types';
import {
  ASSIGNMENT, BOLD, BURNOUT, CAFFEINE, CHEATSHEET, CLUBS, COST, EFFECT, GRADUATION_CREDITS, GROUP_STUDY, LEISURE_MONEY, MENHERA, MOOD_STAGES, PLACE, SHOP, TUTOR_NEEDS, WORK,
} from '../../data/balance';
import { FAMILIES, METHODS } from '../../data/methods';
import { TRAITS } from '../../data/traits';
import { ACTIVITIES } from '../../data/activities';
import { COURSES } from '../../data/courses';
import { blocked } from '../blocked';
import { addCampus } from '../campus';
import { COMPANIONS, companionOf, introOf } from '../companions';
import { GRAD_TIPS, ROUND_TIPS, SHOP_SHORT } from '../help';
import { eventCard } from '../eventCard';
import { CLIP, drawClip } from '../clips';
import { POINT } from '../cursor';
import { effectsOn, toggleEffects } from '../effects';
import type { Clip } from '../look';
import { ABILITY_HELP, ACTION_HELP, ITEM_HELP, EXP_HELP, GAUGE, JOB_HELP, VALUE_HELP, libraryKeeps, placeNote, softNote } from '../help';
import { icon, type IconName } from '../icons';
import { BOSS_GUIDE } from '../battle/guide';
import { covered, label, menu, onKey, panel, type MenuItem } from '../menu';
import { ABILITY, CAREER, CLUB, EXP, JOB, PLACE_NAME, WORK_NAME, semesterName, shortName } from '../names';
import { act, repeat, type SceneData } from '../play';
import { choiceName, grouped } from '../recordText';
import { placeScenery } from '../scenery';
import { toggleFullscreen } from '../../platform/fullscreen';
import { cycleSound, soundLabel } from '../sound';
import { openRecords } from './records';
import { tutorialSeen } from '../tutorialSeen';
import { scheduleOverlay } from '../scheduleView';
import type { Change } from '../summary';
import { values, type ValueArea } from '../tooltip';

const MOOD = { good: '컨디션 좋음', best: '최상' };
/** 오른쪽 표를 얼마나 펼쳤는가: 0 한 줄 요약, 1 과목, 2 과목과 능력치. 다음 화면에서도 유지한다(D93) */
let sheetLevel: 0 | 1 | 2 = 0;
let todoOpen = false; // 할 일을 펼쳤는가
const SHEET_NEXT = ['과목 보기 (C)', '능력치 보기 (C)', '접기 (C)'];
/** 과목을 고르는 메뉴에서는 접어 두었어도 과목을 보여 준다 */
const PICKS_COURSE = /^(study|review|offer)/;

const HOLD = { offer: '친구의 제안이 기다리고 있습니다', assignment: '과제를 못 내 0점이 됩니다', risk: '이대로면 F가 나오는 과목이 있습니다' };
/** 친구의 제안이나 지난번처럼이 있어 다섯 칸일 때의 열 너비. 카페인의 비용 줄이 들어가는 둘째 열이 넓다 */
const FIVE = [113, 148, 113, 113, 113];
/** 첫 메뉴에서 바로 여는 작은 단추(M6). [글, 키, 하위 메뉴] */
const QUICK: [string, string, string][] = [['상점 S', 'KeyS', 'shop'], ['가방 B', 'KeyB', 'bag'], ['도움말 H', 'KeyH', 'help']];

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
    if (state.event) { // 카드를 고를 때까지 다른 행동은 없다(D131)
      this.status(data);
      return eventCard(this, data);
    }
    const todo = this.todo(state);
    const areas = [...this.status(data), ...todo, ...this.sheet(data, 40 + (todoOpen ? 16 : 1) + todo.length * 15)];

    const view = this.view(data, sub);
    // 두 줄까지는 고정, 더 길면 위로 늘린다
    const words = label(this, 16, 0, view.title, '#fff0f2', 12, 608).setDepth(1);
    const height = Math.max(40, words.height + 6);
    panel(this, 8, 282 - height, 624, height);
    words.setY(285 - height);
    const tipBottom = 280 - height; // 설명이 안내 문장을 가리지 않게
    const open = (next: string) => this.scene.restart({ ...data, tutorial: undefined, banner: undefined, pops: undefined, clip: undefined, from: undefined, sub: next });
    if (view.back !== undefined) {
      view.items.push({ text: '돌아가기', help: ACTION_HELP.back, run: () => open(view.back!) });
      // 일정표를 닫는 Esc는 뒤로 가지 않는다. 이 처리가 일정표보다 먼저 등록돼야 한다
      this.input.keyboard!.on('keydown-ESC', () => {
        if (!covered.has(this)) open(view.back!);
      });
    }
    this.quick(open);
    if (repeatPlan(state)) {
      onKey(this, (e) => {
        if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !covered.has(this)) open('repeat');
      });
    }
    // 첫 메뉴는 두 줄에 담는다. 친구의 제안이 있으면 다섯 칸
    const many = sub !== '' && view.items.length > 8; // 과목이 많으면 두 줄에 담게 한 칸 늘린다
    const cols = sub ? (many ? 5 : 4) : view.items.length > 8 ? 5 : 4;
    const width = sub ? (many ? 121 : 153) : cols === 5 ? FIVE : 153;
    menu(this, view.items, 8, 284, width, 34, cols, !sub, tipBottom);
    values(this, areas, tipBottom);
    scheduleOverlay(this, state);
    // 동작이 끝나거나 누르면 수치가 떠오른다. 그동안에도 화면은 이미 눌린다
    const rise = () => {
      if (data.pops) this.floatUp(data.pops);
    };
    if (data.clip && effectsOn()) this.play(data.clip, rise);
    else rise();
    if (data.banner) this.flash(data.banner);
    // 첫 행동 턴에 한 번, 도움말에서 다시 볼 때
    const first = state.semester === 0 && state.phase === 'turn1' && !tutorialSeen();
    if (!sub && (first || data.tutorial)) {
      this.scene.launch('tutorial', { state, grid: { cols, width }, step: 0 });
      this.scene.pause();
    }
  }

  /** 상점·가방·도움말. 메뉴 번호에 들지 않아 글자나 단축키로 연다 */
  private quick(open: (sub: string) => void): void {
    let x = 240;
    for (const [text, code, sub] of QUICK) {
      const words = label(this, x, 36, text, '#fff0f2').setBackgroundColor('#7a2440').setPadding(5, 3, 5, 2)
        .setInteractive({ cursor: POINT }).on('pointerdown', () => {
          if (!covered.has(this)) open(sub);
        });
      x += words.width + 4;
      onKey(this, (e) => {
        if (e.code === code && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !covered.has(this)) open(sub);
      });
    }
  }

  private view(data: SceneData, sub: string): View {
    const { state, message } = data;
    const actions = availableActions(state);
    const open = (next: string) => () => this.scene.restart({ ...data, message: next === 'shop' ? undefined : data.message, tutorial: undefined, banner: undefined, pops: undefined, clip: undefined, from: undefined, sub: next });
    const run = (action: Action) => () => act(this, state, action);
    /** 지금 할 수 있는 행동이면 켜진 버튼 */
    const button = (text: string, help: string, action: Action, picture?: IconName): MenuItem => ({
      text,
      help,
      icon: picture,
      enabled: actions.some((a) => Object.entries(action).every(([k, v]) => (a as Record<string, unknown>)[k] === v)),
      why: blocked(state, action),
      run: run(action),
    });
    const group = (text: string, help: string, next: string, why: string, types: Action['type'][], picture?: IconName): MenuItem =>
      ({ text, help, icon: picture, why, enabled: actions.some((a) => types.includes(a.type)), run: open(next) });
    const majors = state.courses.filter((p) => p.readiness !== null).map((p) => p.course);
    const jobs = (make: (job: keyof typeof JOB) => Action, help: (job: keyof typeof JOB) => string) =>
      (Object.keys(JOB) as (keyof typeof JOB)[]).map((job) => button(JOB[job], help(job), make(job)));

    if (sub === 'study') {
      const spot = PLACE.clubRoom;
      return {
        title: `어디서 공부할까?  도서관: 멘탈${PLACE.library.mental}${libraryKeeps(state.semester) ? ', 높은 준비도에서 조금 더 오름' : ''}\n동아리방: 멘탈+${spot.mental}, 인맥+${spot.network}, ${spot.slack * 100}% 확률로 놀게 됨, 족보 기회`,
        items: [...(Object.keys(PLACE_NAME) as Place[]).map((place): MenuItem => ({
          text: PLACE_NAME[place],
          help: [ACTION_HELP[place], placeNote(place, state.semester)].filter(Boolean).join('\n'),
          enabled: actions.some((a) => (a.type === 'focusStudy' || a.type === 'studyAll') && a.place === place),
          why: place === 'clubRoom' && !state.clubs.dept && !state.clubs.central ? '동아리에 가입해야 씁니다' : blocked(state, { type: 'focusStudy' }),
          run: open(`study:${place}`),
        })),
        group(`짧은 복습 AP-${COST.review}`, ACTION_HELP.reviewMenu, 'review', blocked(state, { type: 'review' }), ['review'])],
        back: '',
      };
    }
    if (sub.startsWith('study:')) {
      const place = sub.slice(6) as Place;
      return {
        title: `${PLACE_NAME[place]}: 과목 집중 AP-${COST.focusStudy}, 전 과목 AP-${studyCost(state, null)}. 핵심 능력치가 높은 과목은 AP가 덜 듭니다.`,
        items: [
          ...majors.map((course) => button(`${shortName(COURSES[course].name)}\nAP-${studyCost(state, course)}`, ACTION_HELP.focus(COURSES[course].name, place, studyCost(state, course)), { type: 'focusStudy', course, place })),
          button(`전 과목 공부\nAP-${studyCost(state, null)}`, ACTION_HELP.studyAll(place, studyCost(state, null)), { type: 'studyAll', place }),
        ],
        back: 'study',
      };
    }
    if (sub === 'review') {
      return {
        title: `짧은 복습 AP-${COST.review}: 어느 과목? 준비도+${EFFECT.review.readiness}, 피로+${EFFECT.review.fatigue}`,
        items: majors.map((course) => button(shortName(COURSES[course].name), ACTION_HELP.review(COURSES[course].name), { type: 'review', course })),
        back: 'study',
      };
    }
    if (sub === 'dev') {
      return {
        title: `무엇을 만들까? 팀 프로젝트에서 좋은 동료를 만날 확률 ${Math.round(buddyChance(state) * 100)}%.\n만나면 부담이 줄고 더 배웁니다.`,
        items: [
          group(`개발 공부 AP-${COST.devStudy}`, ACTION_HELP.devStudy, 'devStudy', blocked(state, { type: 'devStudy' }), ['devStudy']),
          group(`개인 프로젝트 AP-${COST.project}`, ACTION_HELP.project, 'project', blocked(state, { type: 'project' }), ['project']),
          group(`팀 프로젝트 AP-${teamCost(state, 'teamProject')}\n동료 ${Math.round(buddyChance(state) * 100)}%`, ACTION_HELP.teamProject, 'teamProject', blocked(state, { type: 'teamProject' }), ['teamProject']),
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
        title: `동아리 활동 AP-${teamCost(state, 'clubActivity')}. 가입한 곳마다 턴당 한 번.`,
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
        title: `${target} 과제를 어떻게 할까?\nAI에 맡기면 이번 시험에서 그 과목 준비도가 깎입니다.`,
        items: (Object.keys(MODE) as AssignmentMode[]).map((mode) => {
          const { ap, exam } = ASSIGNMENT[mode];
          return button(`${MODE[mode]} AP${ap ? `-${ap}` : ' 0'}${exam ? `\n시험-${exam}` : ''}`, ACTION_HELP.assignment(mode), { type: 'assignment', mode });
        }),
        back: '',
      };
    }
    if (sub === 'work') {
      return {
        title: `아르바이트 AP-${COST.work}. 과외는 학습 능력 ${TUTOR_NEEDS.lrn} 이상이나 평점 ${TUTOR_NEEDS.gpa} 이상.`,
        items: (Object.keys(WORK_NAME) as WorkId[]).map((work) =>
          button(`${WORK_NAME[work]}\n머니+${WORK[work].money} 피로+${WORK[work].fatigue}`, ACTION_HELP.work(work), { type: 'work', work })),
        back: '',
      };
    }
    if (sub === 'rest') {
      return {
        title: '어떻게 쉴까?',
        items: [
          button(`휴식 AP-${COST.rest}`, ACTION_HELP.rest, { type: 'rest' }),
          button(`여가 AP-${COST.leisure}\n머니-${LEISURE_MONEY}`, ACTION_HELP.leisure, { type: 'leisure' }),
          button(`운동 AP-${COST.exercise}\n체력 ${Math.round(EFFECT.exercise.sta * 100)}%`, ACTION_HELP.exercise, { type: 'exercise' }),
        ],
        back: '',
      };
    }
    if (sub.startsWith('offer') && state.offer) {
      const team = state.offer === 'teamProject';
      const who = companionOf(state);
      const intro = introOf(state, who);
      const friend = `${COMPANIONS[who].name}${intro ? `(${intro})` : ''}`;
      const cost = team ? teamCost(state, 'offerTeam') : COST.offerStudy;
      const chance = Math.round(boldChance(state) * 100);
      if (sub === 'offer') {
        const can = actions.some((a) => a.type === 'acceptOffer');
        const why = `AP가 모자랍니다 (필요 ${cost}, 남음 ${state.ap})`;
        const { team: together, study } = COMPANIONS[who];
        return {
          title: `★ ${friend}: "${team ? together : study}"\n${team ? `팀 프로젝트 제안. AP-${cost}, 좋은 동료 확정.` : `스터디 제안. AP-${cost}, 준비도+${GROUP_STUDY.readiness} 멘탈+${GROUP_STUDY.mental} 인맥+${GROUP_STUDY.network}.`} 크게 벌이면 성공 ${chance}%.`,
          items: [
            { text: '무난하게', help: '정해진 만큼 함께 합니다. 실패하지 않습니다.', enabled: can, why, run: open('offer:plain') },
            {
              text: `크게 벌이기\n성공 ${chance}%`,
              help: `성공하면 성장 ×${BOLD.win}, 피로+${BOLD.winFatigue}. 실패하면 성장 ×${BOLD.lose}, 피로+${BOLD.loseFatigue} 멘탈${BOLD.loseMental}.\n소통과 협업 경험이 높을수록 잘 풀립니다.`,
              enabled: can, why, run: open('offer:bold'),
            },
            button('거절하기', ACTION_HELP.decline, { type: 'declineOffer' }),
          ],
          back: '', // 돌아가기는 결정을 미룬다. 턴이 끝나면 사라진다
        };
      }
      const bold = sub === 'offer:bold';
      return {
        title: `${bold ? `크게 벌이기(성공 ${chance}%)` : '무난하게'}: ${team ? '어느 직군으로 만들까?' : '어느 과목을 공부할까?'} 고르면 수락합니다.`,
        items: team ? jobs((job) => ({ type: 'acceptOffer', job, ...(bold ? { bold } : {}) }), ACTION_HELP.offerJob)
          : majors.map((course) => button(shortName(COURSES[course].name), ACTION_HELP.groupStudy(COURSES[course].name), { type: 'acceptOffer', course, ...(bold ? { bold } : {}) })),
        back: 'offer',
      };
    }

    if (sub === 'repeat') {
      const plan = repeatPlan(state);
      if (plan) {
        const names = (ok: boolean) => grouped(plan.steps.filter((step) => Boolean(step.action) === ok)
          .map(({ choice, action }) => choiceName(action && 'course' in action && 'course' in choice ? { ...choice, course: action.course } : choice)));
        const skipped = names(false);
        return {
          title: [`지난번처럼: ${names(true)}`, skipped ? `못 해서 뺀 것: ${skipped}` : '', `하고 나면 AP ${plan.ap} 남음${plan.hold ? ` · 턴은 직접 마치세요: ${HOLD[plan.hold]}` : ''}`].filter(Boolean).join('\n'),
          items: [
            { text: '이대로 하고\n턴 마치기', help: '위의 행동을 하고 바로 턴을 마칩니다.', enabled: plan.hold === null, why: plan.hold ? HOLD[plan.hold] : '', run: () => repeat(this, state, true) },
            { text: '행동만 하기', help: '위의 행동만 하고 남은 AP는 직접 씁니다.', run: () => repeat(this, state, false) },
          ],
          back: '',
        };
      }
    }

    if (sub === 'shop') {
      const wares = (Object.keys(SHOP) as ShopItemId[]).map((id): MenuItem => {
        const { name, price } = SHOP[id];
        const can = actions.some((a) => a.type === 'buy' && a.item === id);
        const daily = id === 'meal' || id === 'lecture' || id === 'credit';
        const why = can ? '' : daily ? (state.bought[id] ? '이번 턴 구입' : '머니 부족') : state.items.includes(id) ? '보유' : '머니 부족';
        return {
          text: `${name}\n머니-${price} · ${why || SHOP_SHORT[id]}`, // 효과나 못 사는 이유
          help: ITEM_HELP[id],
          enabled: can,
          why,
          run: id === 'lecture' ? open('lecture') : run({ type: 'buy', item: id }),
        };
      });
      return { title: message || `상점  보유 머니 ${state.money}`, items: wares, back: '' };
    }
    if (sub === 'lecture') {
      return { title: '유료 강의: 어느 직군?', items: jobs((job) => ({ type: 'buy', item: 'lecture', job }), () => ITEM_HELP.lecture), back: 'shop' };
    }

    if (sub === 'bag') {
      const gear = state.items.map((id) => `${SHOP[id].name}: ${ITEM_HELP[id].split('\n')[0]}`);
      const sheets = state.cheatsheets.map((c) => shortName(COURSES[c].name));
      return {
        title: [
          `머니 ${state.money}`,
          ...(gear.length ? gear : ['장비와 책이 없습니다. 상점(S)에서 살 수 있습니다.']),
          `족보: ${sheets.join(', ') || '없음'}${sheets.length ? ` (그 시험의 준비도+${CHEATSHEET.bonus})` : ''}`,
          `입학 특성: ${TRAITS[state.trait].name}${state.trait === 'plain' ? '' : ` (${TRAITS[state.trait].good} / ${TRAITS[state.trait].bad})`}`,
          state.methods.length ? '공부법' : '공부법: 없음',
          ...(Object.keys(FAMILIES) as FamilyId[]).flatMap((id) => {
            const count = familyCount(state, id);
            const { name, two, three } = FAMILIES[id];
            const mine = state.methods.filter((m) => METHODS[m].family === id).map((m) => METHODS[m].name).join(', ');
            return count ? [`  ${name} ${count}개: ${mine} · ${count > 2 ? three : count === 2 ? `${two} (3개: ${three})` : `2개: ${two}`}`] : [];
          }),
        ].join('\n'),
        items: [{ text: '선택 기록', help: '학기·턴별로 고른 것과 성적을 봅니다.', run: () => openRecords(this, state) }],
        back: '',
      };
    }
    if (sub === 'bossGuide') {
      return { title: BOSS_GUIDE.join('\n'), items: [], back: 'help' };
    }
    if (sub === 'help') {
      return {
        title: [
          '시험마다 두 턴입니다. AP로 행동을 고르고, 과제는 시험 전까지 안 내면 0점입니다.',
          `멘탈이 ${GAUGE.menhera} 이하면 스트레스 과부하, 피로는 ${GAUGE.fatigue.join('·')}부터 효율이 떨어집니다.`,
          '설명의 수치는 기본값이며 피로와 성향에 따라 달라집니다.',
          '숫자키·방향키+Enter 고르기 · S 상점 · B 가방 · H 도움말 · Q 할 일 · C 과목·능력치\nR 지난번처럼 · i 수치 설명 · Tab 일정 · F 전체 화면 · Esc 뒤로',
          ...(state.semester < 4 ? [] : state.career === 'grad' ? [GRAD_TIPS] : state.career === 'job' ? [ROUND_TIPS] : [ROUND_TIPS, GRAD_TIPS]),
        ].join('\n'),
        items: [{
          text: '보스전 안내',
          help: '탄막, 타이밍, 순서 맞추기를 하는 방법을 봅니다.',
          run: open('bossGuide'),
        }, {
          text: '안내 다시 보기',
          help: '첫 턴에 본 안내를 다시 봅니다.',
          run: () => this.scene.restart({ ...data, sub: '', tutorial: true, banner: undefined, pops: undefined, clip: undefined, from: undefined }),
        }, {
          text: '선택 기록',
          help: '학기·턴별로 고른 것과 성적을 봅니다.',
          run: () => openRecords(this, state),
        }, {
          text: effectsOn() ? '효과 끄기' : '효과 켜기',
          help: '행동 동작, 입자, 막대와 타격 연출을 끄고 켭니다.',
          run: () => {
            toggleEffects();
            this.scene.restart({ ...data, clip: undefined, pops: undefined, from: undefined });
          },
        }, {
          text: soundLabel(),
          help: '끔, 작게, 보통, 크게를 차례로 바꿉니다.',
          run: () => {
            cycleSound();
            this.scene.restart({ ...data, clip: undefined, pops: undefined, from: undefined });
          },
        }, {
          text: '전체 화면 (F)',
          help: '전체 화면을 켜고 끕니다.',
          run: toggleFullscreen,
        }, ...actions.flatMap((action): MenuItem[] => (action.type === 'setCareer' ? [{
          text: `진로를 ${CAREER[action.career]}(으)로`,
          help: '4-2 첫 턴까지 바꿀 수 있습니다.',
          run: run(action),
        }] : []))],
        back: '',
      };
    }

    const pending = state.half === 2 && assignmentCourse(state) !== null && !state.assignmentDone; // 마감은 둘째 턴의 끝이다(D140)
    if (sub === 'endTurn') {
      return {
        title: '과제를 안 내면 0점입니다. 그래도 턴을 마칠까요?',
        items: [button('안 내고 마치기', ACTION_HELP.skipAssignment, { type: 'next' })],
        back: '',
      };
    }

    const items: MenuItem[] = [
      group('공부', ACTION_HELP.study, 'study', blocked(state, { type: 'review' }), ['focusStudy', 'studyAll', 'review'], 'study'),
      group('개발·프로젝트', ACTION_HELP.devMenu, 'dev', blocked(state, { type: 'devStudy' }), ['devStudy', 'project', 'teamProject'], 'dev'),
      group('동아리', ACTION_HELP.club, 'club', state.clubs.dept || state.clubs.central ? '이번 턴에 했거나 AP가 모자랍니다' : '가입한 동아리가 없습니다', ['clubActivity'], 'club'),
      group(state.assignmentDone ? '과제 (냈음)' : '과제', ACTION_HELP.assignmentMenu, 'assignment', blocked(state, { type: 'assignment', mode: 'assist' }), ['assignment'], 'assignment'),
      group('알바', ACTION_HELP.workMenu, 'work', blocked(state, { type: 'work', work: 'campus' }), ['work'], 'work'),
      group('휴식·운동', ACTION_HELP.restMenu, 'rest', blocked(state, { type: 'rest' }), ['rest', 'leisure', 'exercise'], 'rest'),
      button(`카페인\n머니-${CAFFEINE.money} AP+${CAFFEINE.ap} 피로+${CAFFEINE.fatigue}`, ACTION_HELP.caffeine, { type: 'caffeine' }, 'coffee'),
      // 과제를 안 낸 채 마칠 때는 한 번 더 묻는다(D80)
      pending
        ? { text: '턴 마치기', help: ACTION_HELP.next, icon: 'end', run: open('endTurn') }
        : button('턴 마치기', ACTION_HELP.next, { type: 'next' }, 'end'),
    ];
    if (state.offer) items.push({ text: '친구의 제안', help: ACTION_HELP.offerMenu, icon: 'offer', run: open('offer') });
    if (repeatPlan(state)) items.push({ text: '지난번처럼 R', help: '지난 턴에 한 행동을 한 번에 다시 합니다. 먼저 목록을 보여 줍니다.', icon: 'study', run: open('repeat') });
    return { title: message || `이번 턴에 할 일을 고르세요. ${state.half === 1 ? '시험까지 두 턴입니다.' : '이 턴이 끝나면 시험입니다.'}`, items };
  }

  /** 접고 펼칠 때 같은 화면을 다시 그린다 */
  private redraw(): void {
    const data = this.sys.settings.data as SceneData;
    this.scene.restart({ ...data, tutorial: undefined, banner: undefined, pops: undefined, clip: undefined, from: undefined });
  }

  private play(clip: Clip, done: () => void): void {
    const key = 'clip';
    const texture = this.textures.exists(key)
      ? (this.textures.get(key) as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas(key, CLIP.w, CLIP.h)!;
    const image = this.add.image(320, 130, key).setDepth(8);
    const born = this.game.loop.time;
    const draw = (time: number) => {
      const t = time - born;
      if (t >= CLIP.ms) return end();
      drawClip(texture.context, clip, t / 1000);
      texture.refresh();
    };
    const off = () => {
      this.events.off('update', draw);
      this.input.off('pointerdown', end);
      this.input.keyboard!.off('keydown', end);
    };
    const end = () => {
      off();
      image.destroy();
      done();
    };
    draw(born);
    this.events.on('update', draw);
    this.input.on('pointerdown', end);
    this.input.keyboard!.on('keydown', end);
    this.events.once('shutdown', off);
  }

  /** 오르내린 수치를 캐릭터 위로 띄운다. */
  private floatUp(pops: Change[]): void {
    pops.slice(0, 6).forEach((pop, i) => {
      const words = label(this, 112, 142 + i * 18, pop.text, pop.good ? '#ffe98a' : '#ffb3b3', 12)
        .setOrigin(0.5).setBackgroundColor('#2c0a16').setPadding(6, 2, 6, 1);
      words.x = Math.max(words.x, words.width / 2 + 4); // 긴 문구가 왼쪽으로 잘리지 않게
      const rise = effectsOn() ? 46 : 0;
      this.tweens.add({ targets: words, y: words.y - rise, delay: i * 90, duration: 3200 });
      this.tweens.add({ targets: words, alpha: 0, delay: 2700 + i * 90, duration: 500 });
    });
  }

  /** 떠오르는 수치(왼쪽)와 동작 화면(가운데 위)을 피해 오른쪽 아래에 띄운다. */
  private flash(text: string): void {
    const words = label(this, 424, 0, text, '#32101c', 12, 384).setOrigin(0.5).setAlign('center').setDepth(11);
    const height = Math.max(40, words.height + 10);
    words.setY(236 - height / 2);
    const box = this.add.rectangle(424, words.y, 400, height, 0xffd94f).setStrokeStyle(3, 0xfff3b8).setDepth(10);
    // 읽을 시간을 넉넉히 두고, 먼저 읽었으면 누르거나 키를 눌러 닫는다
    const close = () => {
      this.input.off('pointerdown', close);
      this.input.keyboard!.off('keydown', close);
      this.tweens.add({ targets: [box, words], alpha: 0, duration: 200 });
    };
    this.time.delayedCall(6000, close);
    this.input.once('pointerdown', close);
    this.input.keyboard!.once('keydown', close);
  }

  /** 왼쪽은 학기와 동아리, 오른쪽은 AP·멘탈·피로·돈(D73). 돌려주는 것은 설명 영역. */
  private status({ state, from }: SceneData): ValueArea[] {
    panel(this, 0, 0, 640, 30);
    const stage = moodStage(state);
    const mood = state.menhera ? '  (과부하)' : '';
    const head = label(this, 8, 8, `${semesterName(state.semester)} ${state.phase === 'turn1' ? '중간' : '기말'}까지 ${3 - state.half}턴 ▼${mood}`, '#ffd94f');
    if (stage) label(this, head.x + head.width + 8, 8, MOOD[stage.id], '#8fe0a0');

    const count = (x: number, name: IconName, title: string, value: number) => {
      icon(this, x, 9, name, '#ffd94f');
      const caption = label(this, x + 15, 8, title);
      label(this, caption.x + caption.width + 5, 8, String(value));
    };
    const gauge = (x: number, name: IconName, title: string, value: number, color: string, marks: readonly number[], before = value) => {
      icon(this, x, 9, name, color);
      label(this, x + 15, 8, title);
      this.add.rectangle(x + 42, 10, 60, 10, 0x5c2234).setOrigin(0);
      const bar = this.add.rectangle(x + 42, 10, 60, 10, Phaser.Display.Color.HexStringToColor(color).color).setOrigin(0);
      bar.scaleX = (effectsOn() ? before : value) / 100;
      if (bar.scaleX !== value / 100) this.tweens.add({ targets: bar, scaleX: value / 100, duration: 700, ease: 'Sine.easeOut' });
      for (const mark of marks) this.add.rectangle(x + 42 + mark * 0.6, 8, 2, 14, 0xfff0f2).setOrigin(0);
      label(this, x + 106, 8, String(Math.round(value)), color);
    };
    const { mental, fatigue } = state;
    const [low, mid, high] = GAUGE.fatigue;
    const mentalColor = state.menhera || mental <= GAUGE.menhera ? '#ff6b7a' : mental <= GAUGE.menhera * 2 ? '#ffa94d' : '#8fe0a0';
    const fatigueColor = fatigue >= high ? '#ff6b7a' : fatigue >= mid ? '#ffa94d' : fatigue >= low ? '#ffd94f' : '#8fd0ff';
    count(232, 'ap', 'AP', state.ap);
    gauge(296, 'mental', '멘탈', mental, mentalColor, [GAUGE.menhera, ...MOOD_STAGES.map((s) => s.at)], from?.mental);
    gauge(434, 'fatigue', '피로', fatigue, fatigueColor, GAUGE.fatigue, from?.fatigue);
    count(572, 'money', state.money < 1000 ? '머니' : '', state.money); // 네 자리면 글자를 빼야 화면에 들어간다
    return [
      { x: 228, y: 4, w: 60, h: 22, help: VALUE_HELP.ap },
      { x: 292, y: 4, w: 134, h: 22, help: VALUE_HELP.mental },
      { x: 430, y: 4, w: 134, h: 22, help: `${VALUE_HELP.fatigue}${tolerance(state) < 1 ? `\n${Math.floor(state.semester / 2) + 1}학년의 내성: 피로와 멘탈 피해 ×${tolerance(state)}` : ''}` },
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
    const mock = state.semester === 0 && state.phase === 'turn2' && !state.mockDone;
    lines.push([`□ ${state.half === 1 ? '다음 턴이' : '이 턴이'} 끝나면 ${state.phase === 'turn1' ? '중간고사' : mock ? '모의시험 → 기말고사' : '기말고사'}`, '#fff0f2', `${VALUE_HELP.readiness}\n${softNote(state.semester)}`]);
    const risk = atRisk(state).map((c) => shortName(COURSES[c].name));
    if (risk.length) {
      lines.push([todoOpen ? `⚠ 이대로면 F: ${risk[0]}${risk.length > 1 ? ` 외 ${risk.length - 1}` : ''}` : `⚠ F 위험 ${risk.length}과목`, '#ff6b7a',
        `지금 준비도로 보면 F가 될 과목:\n${risk.join(', ')}`]);
    }
    if (state.offer) {
      lines.push([`★ 친구의 제안: ${state.offer === 'teamProject' ? '팀 프로젝트' : '스터디'}`, '#ffd94f', ACTION_HELP.offerMenu]);
    }
    const clubs = [state.clubs.dept, state.clubs.central].flatMap((id) => (id ? [CLUB[id]] : [])).join(', ');
    if (clubs) lines.push([`동아리: ${clubs}`, '#ffc4cf', ACTION_HELP.club]);
    for (const { id, turns } of state.activities) {
      const { name, ap, boss } = ACTIVITIES[id];
      const when = boss && turns === 1 ? '이번 턴 끝에 심사' : `${turns}턴 남음`;
      lines.push([`${name} AP-${ap}: ${when}`, '#ffd94f', '대외활동이 이번 턴의 AP를 먼저 가져갔습니다.']);
    }
    if (state.career) lines.push([`진로: ${CAREER[state.career]}`, '#ffc4cf', '4-2 첫 턴까지 도움말에서 바꿀 수 있습니다.']);
    if (state.menhera) {
      lines.push([`⚠ 과부하: 멘탈 ${MENHERA.off}이면 풀림`, '#ff6b7a', `스트레스 과부하라 성장이 ×${MENHERA.efficiency}입니다. 휴식이나 여가로 멘탈을 ${MENHERA.off} 이상으로 올리면 풀립니다.`]);
    }
    if (state.burnout > 0) {
      lines.push(['⚠ 휴학 위험', '#ff6b7a', `스트레스 과부하에 피로 ${BURNOUT.fatigue} 이상으로 학기를 또 마치면 휴학합니다.`]);
    }
    const toggle = () => {
      if (covered.has(this) || this.scene.isPaused()) return;
      todoOpen = !todoOpen;
      this.redraw();
    };
    const button = (y: number) => label(this, 230, y, todoOpen ? '접기 (Q)' : '펼치기 (Q)', '#fff0f2').setOrigin(1, 0)
      .setBackgroundColor('#7a2440').setPadding(4, 2, 4, 1).setInteractive({ cursor: POINT }).on('pointerdown', toggle);
    onKey(this, (e) => {
      if (e.code === 'KeyQ' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
    });
    if (!todoOpen) { // 접으면 급한 것 하나만
      const urgent = lines.find(([text]) => text.startsWith('⚠')) ?? lines.find(([text]) => text.startsWith('★')) ?? lines[0];
      const rest = lines.length - 1;
      panel(this, 8, 34, 228, 22);
      const words = label(this, 16, 39, urgent[0], urgent[1]);
      if (words.width > 138) words.setText(`${urgent[0].slice(0, Math.floor((urgent[0].length * 126) / words.width))}…`);
      const more = button(36);
      if (rest && words.width < 118) label(this, more.x - more.width - 4, 39, `+${rest}`, '#ffc4cf').setOrigin(1, 0);
      return [{ x: 12, y: 37, w: 146, h: 16, help: `${urgent[2]}\n할 일 ${lines.length}개. Q를 누르면 모두 보입니다.` }];
    }
    panel(this, 8, 34, 228, 22 + lines.length * 15);
    label(this, 16, 38, '할 일', '#ffd94f');
    button(35);
    return lines.map(([text, color, help], i) => {
      label(this, 16, 54 + i * 15, text, color);
      return { x: 12, y: 53 + i * 15, w: 220, h: 15, help };
    });
  }

  /** 과목 준비도와 이수 학점. 능력치·경험 지표는 접어 두고 버튼이나 C 키로 편다(D93). */
  private sheet(data: SceneData, todoBottom: number): ValueArea[] {
    const { state } = data;
    const majors = state.courses.filter((p) => p.readiness !== null);
    const level = PICKS_COURSE.test(data.sub ?? '') ? Math.max(1, sheetLevel) : sheetLevel;
    const coursesTop = 54;
    const pitch = 15; // 12px 글자가 겹치지 않는 간격
    // 과목이 많은 학기에 능력치를 펴면 둘 다는 안내 상자 위에 못 담아 과목 목록을 접는다
    const listed = level === 0 || (level === 2 && majors.length > 5) ? [] : majors;
    const gridTop = coursesTop + listed.length * pitch + 2;
    const height = (level === 2 ? gridTop + 4 * 13 + 2 + 4 * 13 : level === 0 ? coursesTop + 15 : gridTop - 2) - 32 + 2;
    panel(this, 424, 32, 208, height);
    const areas: ValueArea[] = [];
    label(this, 432, 35, `이수 ${creditsOf(state)}/${GRADUATION_CREDITS}`, '#ffc4cf');
    const toggle = () => {
      if (covered.has(this) || this.scene.isPaused()) return;
      sheetLevel = ((level + 1) % 3) as 0 | 1 | 2;
      this.redraw();
    };
    // 메뉴 번호에 들지 않는 작은 단추. 상자 없이 글자를 눌러야 점검 도구가 메뉴 버튼으로 읽지 않는다
    label(this, 624, 33, SHEET_NEXT[level], '#fff0f2').setOrigin(1, 0)
      .setBackgroundColor('#7a2440').setPadding(4, 2, 4, 1).setInteractive({ cursor: POINT }).on('pointerdown', toggle);
    onKey(this, (e) => {
      if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
    });
    if (level === 0 && majors.length) {
      const low = [...majors].sort((a, b) => a.readiness! - b.readiness!)[0];
      const average = majors.reduce((sum, p) => sum + p.readiness!, 0) / majors.length;
      label(this, 432, coursesTop, `준비 평균 ${Math.round(average)}`, '#ffd94f');
      label(this, 624, coursesTop, `최저 ${shortName(COURSES[low.course].name).slice(0, 5).trim()} ${Math.round(low.readiness!)}`, '#ffd94f').setOrigin(1, 0);
      areas.push({ x: 428, y: coursesTop, w: 200, h: pitch, help: `${VALUE_HELP.readiness}\n${softNote(state.semester)}` });
    }
    listed.forEach((p, i) => {
      const y = coursesTop + i * pitch;
      const name = label(this, 432, y, shortName(COURSES[p.course].name), '#ffd94f');
      const sheet = state.cheatsheets.includes(p.course) ? '족 ' : '';
      // 중간고사를 봤으면 그 점수를 함께 적어 기말 전에 어디를 더 볼지 정하게 한다
      const mid = state.phase === 'turn2' && p.midterm !== null ? `중간 ${Math.round(p.midterm)} · 준비 ` : '';
      const value = label(this, 624, y, `${sheet}${mid}${Math.round(p.readiness!)}`, '#ffd94f').setOrigin(1, 0);
      if (name.width + value.width > 188) name.setText(`${name.text.slice(0, 5)}…`);
      const note = sheet ? `족 = 족보(기출 모음) 보유: 시험 준비도 +${CHEATSHEET.bonus}` : VALUE_HELP.readiness.split('\n')[1];
      areas.push({ x: 428, y, w: 200, h: pitch, help: `${COURSES[p.course].name}\n${note}\n${softNote(state.semester)}` });
    });
    if (level < 2) return areas;
    // 직군 태그는 할 일 아래에 따로 둔다(D105). 성향 직군은 ★
    panel(this, 8, todoBottom + 4, 228, 71);
    label(this, 16, todoBottom + 6, '직군 태그  ★성향', '#ffd94f');
    areas.push({ x: 14, y: todoBottom + 6, w: 216, h: 13, help: '★성향: 처음에 정해진 타고난 직군입니다.\n그 직군의 성장에 어울리는 능력치가 더해져 있습니다.' });
    (Object.keys(JOB) as (keyof typeof JOB)[]).forEach((job, i) => {
      const mine = job === state.jobTrait;
      const x = 14 + (i % 2) * 112;
      const y = todoBottom + 20 + Math.floor(i / 2) * 13;
      const color = mine ? '#ffd94f' : '#fff0f2';
      label(this, x, y, `${mine ? '★' : ''}${JOB[job]}`, color);
      label(this, x + 104, y, String(Math.round(state.jobTags[job])), color).setOrigin(1, 0);
      areas.push({ x: x - 2, y, w: 108, h: 13, help: `${JOB_HELP[job]}\n전선, 개발·프로젝트로 태그가 쌓입니다.` });
    });
    const grid = (top: number, color: string, entries: [IconName, string, number, string][]) =>
      entries.forEach(([picture, name, value, help], i) => {
        const x = 430 + (i % 2) * 101;
        const y = top + Math.floor(i / 2) * 13;
        icon(this, x, y + 1, picture, color);
        label(this, x + 15, y, name, color);
        label(this, x + 95, y, String(Math.round(value)), color).setOrigin(1, 0);
        areas.push({ x: x - 1, y, w: 98, h: 13, help });
      });
    grid(gridTop, '#fff0f2', (Object.keys(ABILITY) as (keyof typeof ABILITY)[]).map((id) => [id, ABILITY[id], state.abilities[id], ABILITY_HELP[id]]));
    grid(gridTop + 4 * 13 + 2, '#ffc4cf', (Object.keys(EXP) as (keyof typeof EXP)[]).map((id) => [id, EXP[id], state.exp[id], EXP_HELP[id]]));
    return areas;
  }
}
