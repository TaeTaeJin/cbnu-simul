// docs/03-balance.md의 수치
import type { ClubId, ClubSlot, ExpId, AbilityId, WorkId } from '../core/types';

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
export const TEAM_MENTAL = -6;
export const GROUP_STUDY = { readiness: 15, mental: 5, network: 3 };

export const ELECTIVES = { min: 2, max: 4, maxCredits: 21 };

/** exam: 그 과목의 이번 턴 시험에서 빼는 준비도(D68) */
export const ASSIGNMENT = {
  direct: { ap: 2, fatigue: 3, ai: 1, exam: 0 },
  assist: { ap: 1, fatigue: 2, ai: 3, exam: 5 },
  delegate: { ap: 0, fatigue: 0, ai: 4, exam: 15 },
} as const;

/** 점수 하한, 등급, 평점 */
export const GRADES = [
  [90, 'A+', 4.5], [85, 'A0', 4], [80, 'B+', 3.5], [74, 'B0', 3], [68, 'C+', 2.5],
  [62, 'C0', 2], [56, 'D+', 1.5], [50, 'D0', 1], [0, 'F', 0],
] as const;
