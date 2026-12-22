// docs/03-balance.md의 M1 수치
export const START = { mental: 70, money: 30, ai: 10, abilityMin: 3, abilityMax: 7 };

export const TRAIT_BONUS = {
  fe: ['cre', 'com'],
  be: ['log', 'ps'],
  devops: ['ps', 'com'],
  sys: ['log', 'foc'],
  emb: ['foc', 'ps'],
  ai: ['lrn', 'log'],
} as const;

export const TURN = { allowance: 20, living: 10, fatigueRecovery: 10 };

export const COST = { focusStudy: 2, studyAll: 5, project: 3, rest: 2 };
export const CAFFEINE = { money: 3, ap: 2, fatigue: 15 };
export const LIBRARY_MENTAL = -8;

export const ASSIGNMENT = {
  direct: { ap: 2, fatigue: 3, ai: 1 },
  assist: { ap: 1, fatigue: 2, ai: 3 },
  delegate: { ap: 0, fatigue: 0, ai: 4 },
} as const;

/** 점수 하한, 등급, 평점 */
export const GRADES = [
  [90, 'A+', 4.5], [85, 'A0', 4], [80, 'B+', 3.5], [74, 'B0', 3], [68, 'C+', 2.5],
  [62, 'C0', 2], [56, 'D+', 1.5], [50, 'D0', 1], [0, 'F', 0],
] as const;
