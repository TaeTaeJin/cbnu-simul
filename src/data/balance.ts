// docs/03-balance.md의 수치
import type { ClubId, ClubSlot, ExpId, AbilityId, VacationId, WorkId } from '../core/types';

export const START = { mental: 70, money: 30, ai: 10, abilityMin: 3, abilityMax: 7 };

export const TRAIT_BONUS = {
  fe: ['cre', 'com'],
  be: ['log', 'ps'],
  devops: ['ps', 'com'],
  sys: ['log', 'foc'],
  emb: ['foc', 'ps'],
  ai: ['lrn', 'log'],
} as const;

export const TURN = { allowance: 20, living: 10, unpaidFatigue: 10, fatigueRecovery: 10 };

export const COST = {
  focusStudy: 2, studyAll: 5, devStudy: 2, project: 3, teamProject: 3, clubActivity: 2,
  exercise: 2, work: 2, leisure: 2, rest: 2, offerTeam: 2, offerStudy: 1,
};
export const CAFFEINE = { money: 3, ap: 2, fatigue: 15 };
export const LEISURE_MONEY = 10;

export const WORK: Record<WorkId, { money: number; fatigue: number }> = {
  campus: { money: 20, fatigue: 6 },
  cafe: { money: 30, fatigue: 10 },
  tutor: { money: 35, fatigue: 10 },
};
export const TUTOR_NEEDS = { lrn: 8, gpa: 3.5 }; // 둘 중 하나

export const PLACE = {
  library: { mental: -8, network: 0 },
  clubRoom: { mental: 8, network: 3, slack: 0.3, slackRate: 0.3, rate: 0.8 },
} as const;
/** 족보 확률 = base + 인맥×perNetwork. 중앙 동아리만 가입했으면 절반(D58) */
export const CHEATSHEET = { base: 0.15, perNetwork: 0.0025, bonus: 15 };

interface ClubDef {
  slot: ClubSlot;
  network: number;
  mental?: number;
  exp?: [ExpId, number];
  ability: [AbilityId, number][]; // [능력치, 확률]
}
export const CLUBS: Record<ClubId, ClubDef> = {
  algo: { slot: 'dept', network: 5, exp: ['coding', 3], ability: [['ps', 0.5]] },
  webapp: { slot: 'dept', network: 5, exp: ['project', 4], ability: [['cre', 0.4]] },
  ai: { slot: 'dept', network: 5, exp: ['research', 4], ability: [['lrn', 0.4]] },
  secsys: { slot: 'dept', network: 5, exp: ['infra', 4], ability: [['foc', 0.4]] },
  sports: { slot: 'central', network: 7, mental: 5, ability: [['sta', 0.6], ['soc', 0.3]] },
  reading: { slot: 'central', network: 7, ability: [['com', 0.6], ['log', 0.3], ['soc', 0.3]] },
  hobby: { slot: 'central', network: 7, mental: 12, ability: [['cre', 0.4], ['soc', 0.3]] },
};
export const CLUB_FATIGUE = 5;

/** 인연 점수와 좋은 동료·제안 확률 (D59) */
export const BOND = { network: 0.6, soc: 2, buddyBase: 0.1, buddyPer: 0.006, offerBase: 0.1, offerPer: 0.006 };
export const BUDDY = { costRate: 0.5, growthRate: 1.3, assignmentBonus: 5 };
export const GROUP_STUDY = { readiness: 15, mental: 5, network: 3 };

export const ELECTIVES = { min: 2, max: 4, maxCredits: 21 };

/**
 * 행동별 증감량(성장 효율·성향 보너스·좋은 동료를 곱하기 전 값). 화면 설명(D72)도 이 값을 읽는다.
 * readiness: 준비도, tag: 직군 태그, chance: 능력치 +1 확률.
 * 과제의 AP·피로·AI는 ASSIGNMENT, 동아리·그룹 스터디·장소는 CLUBS·GROUP_STUDY·PLACE.
 */
export const EFFECT = {
  focusStudy: { main: 25, other: 5, ability: 1, ai: 1, fatigue: 5 }, // main·other는 준비도, ability는 확정
  studyAll: { readiness: 20, ai: 1, fatigue: 12 },
  devStudy: { coding: 4, infra: 3, ai: 1, tag: 4, readiness: 5, chance: { lrn: 0.3 }, fatigue: 5 }, // infra는 be·devops·sys·emb만
  project: { project: 7, coding: 3, infra: 3, tag: 6, readiness: 5, chance: { ps: 0.5, cre: 0.3 }, fatigue: 10 },
  teamProject: {
    project: 5, teamwork: 8, coding: 2, network: 4, tag: 4, readiness: 5, chance: { com: 0.4 },
    fatigue: 10, mental: -6,
  },
  /** share: 직접 수행 대비 성장 비율(능력치 +1 확률이기도 하다). 위임은 min~max 무작위 */
  assignment: { readiness: 15, coding: 3, share: { direct: 1, assist: 0.5, delegate: { min: 0.1, max: 0.2 } } },
  exercise: { sta: 1, fatigue: 5, mental: 3 },
  rest: { fatigue: -20, mental: 20 },
  leisure: { fatigue: -10, mental: 15, network: 3 }, // network는 동아리에 들었을 때만
} as const;

/** 멘탈 on 이하면 켜지고 off 이상이면 풀린다. efficiency: 성장 효율, leisure: 여가 회복 배율 (D31) */
export const MENHERA = { on: 20, off: 50, efficiency: 0.7, leisure: 0.5 };
/** 피로 at 이상: 성장 효율, 턴 시작 AP 감소. 낮은 단계부터 (D30, D31) */
export const FATIGUE_STAGES = [
  { at: 40, efficiency: 0.9, ap: 0 },
  { at: 60, efficiency: 0.85, ap: 1 },
  { at: 80, efficiency: 0.75, ap: 2 },
] as const;

/** exam: 그 과목의 이번 턴 시험에서 빼는 준비도(D68) */
export const ASSIGNMENT = {
  direct: { ap: 2, fatigue: 3, ai: 1, exam: 0 },
  assist: { ap: 1, fatigue: 2, ai: 3, exam: 5 },
  delegate: { ap: 0, fatigue: 0, ai: 4, exam: 15 },
} as const;

/** 1-1 전공 시작 준비도 가산 (D78) */
export const FIRST_SEMESTER_BONUS = 15;

export interface VacationEffect {
  project?: number;
  coding?: number;
  infra?: number;
  research?: number;
  tag?: number; // 직군 성향의 직무 태그
  lrn?: number; // 학습 능력
  money?: number;
  fatigue?: number;
  mental?: number;
}
/** 방학 카드 (03 §6). 겨울의 2/3 값은 반올림한 것이다. */
export const VACATION: Record<VacationId, { cost: number; summer: VacationEffect; winter: VacationEffect }> = {
  project: {
    cost: 0,
    summer: { project: 18, coding: 12, tag: 15, fatigue: 15, mental: -5 },
    winter: { project: 12, coding: 8, tag: 10, fatigue: 10, mental: -3 },
  },
  books: {
    cost: 10,
    summer: { research: 8, lrn: 1, coding: 4 },
    winter: { research: 8, lrn: 1, coding: 4 },
  },
  rest: { cost: 0, summer: { fatigue: -30, mental: 20 }, winter: { fatigue: -40, mental: 30 } },
  work: { cost: 0, summer: { money: 40, fatigue: 10 }, winter: { money: 30, fatigue: 5 } },
  bootcamp: {
    cost: 60,
    summer: { coding: 15, infra: 10, tag: 18, fatigue: 15 },
    winter: { coding: 10, infra: 7, tag: 12, fatigue: 10 },
  },
};
/** 겨울에는 어떤 카드를 골라도 더해진다 */
export const WINTER_BONUS: VacationEffect = { mental: 10, fatigue: -10 };
export const VACATION_DRAW = 3;

/** 점수 하한, 등급, 평점 */
export const GRADES = [
  [90, 'A+', 4.5], [85, 'A0', 4], [80, 'B+', 3.5], [74, 'B0', 3], [68, 'C+', 2.5],
  [62, 'C0', 2], [56, 'D+', 1.5], [50, 'D0', 1], [0, 'F', 0],
] as const;
