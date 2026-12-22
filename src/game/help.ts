// 버튼과 수치의 설명(D72). 첫 줄은 무엇인지, 둘째 줄은 바뀌는 것.
// 수치는 data에 있는 것만 적는다. data에 없는 효과는 방향(↑↓)만 적는다.
import type { AbilityId, ClubId, ExpId, Place, ShopItemId, WorkId } from '../core/types';
import {
  ASSIGNMENT, CAFFEINE, CHEATSHEET, CLUBS, CLUB_FATIGUE, COST, EFFECT, FATIGUE_STAGES, GROUP_STUDY,
  LEISURE_MONEY, MENHERA, MOOD_STAGES, PLACE, SHOP, TURN, TUTOR_NEEDS, WORK,
} from '../data/balance';
import { ABILITY, EXP, JOB, WORK_NAME } from './names';

/** 상태 막대의 눈금(D73) */
export const GAUGE = { menhera: MENHERA.on, fatigue: FATIGUE_STAGES.map((s) => s.at) };

const two = (what: string, change: string): string => `${what}\n${change}`;
const percent = (chance: number): string => `${Math.round(chance * 100)}%`;
const signed = (value: number): string => `${value > 0 ? '+' : ''}${value}`;
/** 상점 물건(D84). 첫 줄은 효과, 둘째 줄은 제한. */
export const ITEM_HELP: Record<ShopItemId, string> = {
  meal: `피로${SHOP.meal.fatigue}\n머니-${SHOP.meal.price} · 턴당 1번`,
  book: `다음 개발 공부의 성장 +${percent(SHOP.book.devBonus!)}\n머니-${SHOP.book.price} · 1권까지`,
  lecture: `고른 직군 태그+${SHOP.lecture.tag}, 코딩+${SHOP.lecture.coding}\n머니-${SHOP.lecture.price} · 턴당 1번 · 피로가 높으면 덜 오름`,
  energyBar: `보스전에서 멘탈 +${SHOP.energyBar.hp} (턴을 쓰지 않음)\n머니-${SHOP.energyBar.price} · 1개까지, 쓰면 없어짐`,
  earplugs: `보스전 회피 ${SHOP.earplugs.turns}번 동안 받는 피해 ${percent(1 - SHOP.earplugs.damage!)} 감소\n머니-${SHOP.earplugs.price} · 1개까지, 쓰면 없어짐`,
  summary: `그 시험의 준비도 +${SHOP.summary.readiness}\n머니-${SHOP.summary.price} · 1개까지, 쓰면 없어짐`,
};

/** 동아리방은 준비도에 배율이 곱해진다. 놀게 됐을 때의 값을 괄호에 적는다. */
const gained = (place: Place, base: number): string => {
  if (place === 'library') return `+${base}`;
  const room = PLACE.clubRoom;
  const times = (rate: number) => Math.round(base * rate * 10) / 10;
  return `+${times(room.rate)}(놀면 +${times(room.slackRate)})`;
};
const { focusStudy: focus, studyAll, devStudy, project, teamProject: team, assignment, exercise, rest, leisure } = EFFECT;

export function clubEffects(id: ClubId, sep = ' '): string {
  const club = CLUBS[id];
  return [
    `인맥+${club.network}`,
    club.exp ? `${EXP[club.exp[0]]}+${club.exp[1]}` : '',
    club.mental ? `멘탈+${club.mental}` : '',
    ...club.ability.map(([ability, chance]) => `${ABILITY[ability]}${percent(chance)}`),
  ].filter(Boolean).join(sep);
}

export const VALUE_HELP = {
  ap: two('AP(행동력). 행동할 때마다 씁니다.', `체력이 높거나 멘탈이 ${MOOD_STAGES[1].at} 이상이면 더 받습니다. 카페인 AP+${CAFFEINE.ap}`),
  money: two('돈. 여가와 카페인에 씁니다.', `턴마다 용돈 +${TURN.allowance}, 생활비 -${TURN.living}. 못 내면 피로 +${TURN.unpaidFatigue}`),
  mental: two(`멘탈. ${GAUGE.menhera} 이하면 멘헤라가 되어 성장이 줄어듭니다.`, `${MOOD_STAGES[0].at} 이상 컨디션 좋음(성장 ×${MOOD_STAGES[0].efficiency}), ${MOOD_STAGES[1].at} 이상 최상(×${MOOD_STAGES[1].efficiency}, 턴 시작 AP+${MOOD_STAGES[1].ap}). 휴식·여가·운동으로 회복`),
  fatigue: two(`피로. ${GAUGE.fatigue.join('·')}부터 성장 효율이 떨어집니다.`, `휴식·여가로 줄고, 턴이 끝나면 -${TURN.fatigueRecovery}`),
  readiness: two('시험 준비도. 시험과 과제 점수의 바탕입니다.', `공부·과제로 ↑, 학기가 끝나면 사라집니다. 족보는 시험에 +${CHEATSHEET.bonus}`),
};

export const ABILITY_HELP: Record<AbilityId, string> = {
  ps: two('문제 해결. 일부 과목의 시작 준비도를 정합니다.', '공부·개인 프로젝트·동아리로 ↑'),
  log: two('논리적 사고. 일부 과목의 시작 준비도를 정합니다.', '공부·과제·동아리로 ↑'),
  lrn: two(`학습 능력. ${TUTOR_NEEDS.lrn} 이상이면 과외를 할 수 있습니다.`, '공부·개발 공부·동아리로 ↑'),
  com: two('소통. 일부 과목의 시작 준비도를 정합니다.', '팀 프로젝트·동아리로 ↑'),
  soc: two('사회성. 좋은 동료와 친구의 제안 확률을 올립니다.', '동아리로 ↑'),
  cre: two('창의성. 일부 과목의 시작 준비도를 정합니다.', '개인 프로젝트·동아리로 ↑'),
  foc: two('집중력. 일부 과목의 시작 준비도를 정합니다.', '공부·과제·동아리로 ↑'),
  sta: two('체력. 턴마다 받는 AP를 늘립니다.', '운동·동아리로 ↑'),
};

export const EXP_HELP: Record<ExpId, string> = {
  coding: two('코딩 경험. 졸업 뒤 진로에 쓰입니다.', '개발 공부·프로젝트·과제로 ↑'),
  project: two('프로젝트 경험. 졸업 뒤 진로에 쓰입니다.', '개인·팀 프로젝트로 ↑'),
  teamwork: two('협업 경험. 졸업 뒤 진로에 쓰입니다.', '팀 프로젝트로 ↑'),
  research: two('연구 경험. 졸업 뒤 진로에 쓰입니다.', 'AI 동아리로 ↑'),
  infra: two('인프라 경험. 졸업 뒤 진로에 쓰입니다.', '개발 공부·프로젝트·보안 동아리로 ↑'),
  network: two('인맥. 좋은 동료·친구의 제안·족보 확률을 올립니다.', '동아리·동아리방·팀 프로젝트로 ↑'),
  ai: two('AI 활용. AI에 맡긴 과제 점수를 올립니다.', '공부·과제로 ↑'),
};

export const ACTION_HELP = {
  study: two('전공 과목을 공부합니다.', `과목 집중 AP-${COST.focusStudy} 준비도+${focus.main}, 전 과목 AP-${COST.studyAll} 준비도+${studyAll.readiness} (도서관 기준)`),
  library: two('조용히 공부합니다.', `멘탈${PLACE.library.mental}`),
  clubRoom: two('동아리 사람들과 공부합니다. 족보를 얻을 수 있습니다.', `멘탈+${PLACE.clubRoom.mental} 인맥+${PLACE.clubRoom.network} · 준비도 ${PLACE.clubRoom.rate}배, ${percent(PLACE.clubRoom.slack)}는 놀게 되어 ${PLACE.clubRoom.slackRate}배`),
  focus: (course: string, place: Place) => two(`${course}에 집중합니다.`,
    `AP-${COST.focusStudy} · 준비도${gained(place, focus.main)}, 다른 전공${gained(place, focus.other)}, 피로+${focus.fatigue}, AI 활용+${focus.ai}`),
  studyAll: (place: Place) => two('모든 전공을 한꺼번에 공부합니다.',
    `AP-${COST.studyAll} · 전 과목 준비도${gained(place, studyAll.readiness)}, 피로+${studyAll.fatigue}, AI 활용+${studyAll.ai}`),
  devMenu: two('개발 공부와 프로젝트를 합니다.', `개발 공부 코딩+${devStudy.coding}, 개인 프로젝트+${project.project}, 팀 프로젝트+${team.project}`),
  devStudy: two('개발 기술을 공부합니다.', `AP-${COST.devStudy} · 코딩+${devStudy.coding} 태그+${devStudy.tag} 준비도+${devStudy.readiness} AI 활용+${devStudy.ai} 피로+${devStudy.fatigue}`),
  project: two('혼자 무언가를 만듭니다.', `AP-${COST.project} · 프로젝트+${project.project} 코딩+${project.coding} 인프라+${project.infra} 태그+${project.tag} 피로+${project.fatigue}`),
  teamProject: two('팀으로 만듭니다. 좋은 동료를 만나면 부담이 줄고 더 배웁니다.', `AP-${COST.teamProject} · 프로젝트+${team.project} 협업+${team.teamwork} 인맥+${team.network} 멘탈${team.mental} 피로+${team.fatigue}`),
  job: (kind: 'devStudy' | 'project' | 'teamProject', job: keyof typeof JOB) => {
    const { tag, readiness } = EFFECT[kind];
    return two(`${JOB[job]} 직군으로 진행합니다.`, `${JOB[job]} 태그+${tag}, 관련 과목 준비도+${readiness}`);
  },
  club: two('가입한 동아리에서 활동합니다.', `AP-${COST.clubActivity} · 피로+${CLUB_FATIGUE}, 동아리별 효과`),
  clubActivity: (id: ClubId) => two(`동아리 활동 AP-${COST.clubActivity}, 턴당 한 번`, `${clubEffects(id)} 피로+${CLUB_FATIGUE}`),
  noClub: two('이 갈래의 동아리에 가입하지 않았습니다.', '학기를 시작할 때 가입할 수 있습니다.'),
  assignmentMenu: two('이번 턴 과제를 냅니다. 내지 않으면 0점입니다.', '방식에 따라 AP, 성장, 시험 준비도가 달라집니다.'),
  assignment: (mode: keyof typeof ASSIGNMENT) => {
    const { ap, fatigue, ai, exam } = ASSIGNMENT[mode];
    const what = { direct: '직접 풉니다.', assist: 'AI의 도움을 받습니다.', delegate: 'AI에게 맡깁니다.' }[mode];
    const share = assignment.share;
    const growth = mode === 'delegate' ? `${percent(share.delegate.min)}~${percent(share.delegate.max)}` : percent(share[mode]);
    return two(`${what} 배우는 양 ${growth} (100%: 준비도+${assignment.readiness} 코딩+${assignment.coding})`,
      `AP${ap ? `-${ap}` : ' 0'} 피로+${fatigue} AI 활용+${ai}${exam ? `, 이번 시험 준비도 -${exam}` : ''}`);
  },
  workMenu: two('아르바이트를 해서 돈을 법니다.', `AP-${COST.work} · 돈↑ 피로↑`),
  work: (work: WorkId) => two(`${WORK_NAME[work]} 일을 합니다.`, `AP-${COST.work} · 머니+${WORK[work].money} 피로+${WORK[work].fatigue}`),
  restMenu: two('쉬거나 놀거나 운동합니다.', '멘탈·피로·체력을 돌봅니다.'),
  rest: two('푹 쉽니다.', `AP-${COST.rest} · 멘탈${signed(rest.mental)} 피로${signed(rest.fatigue)}`),
  leisure: two(`놀러 갑니다. 동아리에 들었으면 함께 가서 인맥+${leisure.network}.`, `AP-${COST.leisure} 머니-${LEISURE_MONEY} · 멘탈${signed(leisure.mental)} 피로${signed(leisure.fatigue)}`),
  exercise: two('운동합니다.', `AP-${COST.exercise} · 체력+${exercise.sta} 멘탈${signed(exercise.mental)} 피로${signed(exercise.fatigue)}`),
  caffeine: two('커피로 버팁니다. 턴당 한 번.', `머니-${CAFFEINE.money} · AP+${CAFFEINE.ap} 피로+${CAFFEINE.fatigue}`),
  next: two('이번 턴을 끝냅니다.', '턴이 끝나면 시험을 봅니다. 남은 AP는 사라집니다.'),
  skipAssignment: two('과제를 내지 않고 턴을 끝냅니다.', '이번 과제는 0점입니다.'),
  offerMenu: two('친구의 제안을 확인합니다.', '턴이 끝나면 사라집니다.'),
  groupStudy: (course: string) => two(`${course} 스터디를 함께 합니다.`, `AP-${COST.offerStudy} · 준비도+${GROUP_STUDY.readiness} 멘탈+${GROUP_STUDY.mental} 인맥+${GROUP_STUDY.network}`),
  offerJob: (job: keyof typeof JOB) => two('친구와 팀 프로젝트를 합니다. 좋은 동료 확정.', `AP-${COST.offerTeam} · ${JOB[job]} 태그+${team.tag} 프로젝트+${team.project} 협업+${team.teamwork} 인맥+${team.network}`),
  decline: two('제안을 거절합니다.', '바뀌는 수치는 없습니다.'),
  back: two('이전 메뉴로 갑니다. (Esc)', '바뀌는 수치는 없습니다.'),
};
