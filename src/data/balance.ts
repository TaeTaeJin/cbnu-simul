// docs/03-balance.md의 수치
import type { ClubId, ClubSlot, ExpId, AbilityId, RetiredItemId, ShopItemId, VacationId, WorkId } from '../core/types';

/** abilitySum: 성향 보너스 전 능력치 8개의 합. 배분만 무작위다 (D107) */
export const START = { mental: 70, money: 30, ai: 10, abilityMin: 3, abilityMax: 7, abilitySum: 40 };

export const TRAIT_BONUS = {
  fe: ['cre', 'com'],
  be: ['log', 'ps'],
  devops: ['ps', 'com'],
  sys: ['log', 'foc'],
  emb: ['foc', 'ps'],
  ai: ['lrn', 'log'],
  cloud: ['lrn', 'ps'],
} as const;

/**
 * 행동 턴이 16번에서 32번으로 늘어(D140) 행동 한 번의 성장을 줄이는 배율 (D150).
 * 턴 수와 함께 늘지 않는 것(과제, 대외활동, 방학, 이벤트 카드)에는 곱하지 않는다.
 * 준비도도 시험마다 공부할 턴이 두 배라 STUDY배로 줄인다.
 */
export const GROWTH = 0.6;
const STUDY = 0.55;
const learn = (base: number): number => Math.round(base * STUDY);
const grow = (base: number): number => Math.round(base * GROWTH * 10) / 10;
/** 동아리는 턴마다 두 번이라 인맥이 가장 빨리 찬다. 4년이면 상한에 닿을 만큼만 준다 */
const social = (base: number): number => Math.round(base * 0.3 * 10) / 10;

/** 턴 시작 AP = clamp(base + floor(체력/staPer), base, max) - 피로, 최소 floor. 컨디션 보너스는 그 뒤에 더한다 (D88) */
export const AP = { base: 7, max: 11, staPer: 4, floor: 5 };

/** 멘탈 at 이상: 성장 효율, 턴 시작 AP 추가. 낮은 단계부터 (D89) */
export const MOOD_STAGES = [
  { id: 'good', at: 75, efficiency: 1.1, ap: 0 },
  { id: 'best', at: 90, efficiency: 1.15, ap: 1 },
] as const;

export const TURN = { allowance: 20, living: 10, unpaidFatigue: 10, fatigueRecovery: 15, mentalRecovery: 5 }; // D141
/** 짬이 차서 생기는 내성: 학년(0~3)별로 늘어나는 피로와 줄어드는 멘탈에 곱한다 (D142) */
export const TOLERANCE = [1, 0.9, 0.8, 0.7] as const;
/** 능력치가 at 이상이면 공부의 AP가 off만큼 준다. 집중 공부는 그 과목의 핵심 능력치, 전 과목 공부는 학습 능력 (D143) */
export const STUDY_DISCOUNT = { at: 14, off: 1 };
/** 전선은 전필보다 가볍다: 시작 준비도 가산, 다른 과목을 집중 공부할 때 따라 오르는 양의 배율 (D144) */
export const ELECTIVE_EASE = { start: 10, other: 2 };

export const COST = {
  focusStudy: 2, studyAll: 4, review: 1, devStudy: 2, project: 3, teamProject: 3, clubActivity: 2,
  exercise: 2, work: 2, leisure: 2, rest: 2, offerTeam: 2, offerStudy: 1,
};
export const CAFFEINE = { money: 3, ap: 2, fatigue: 18 }; // D125: 마시는 쪽과 안 마시는 쪽의 최고 평점 차이 0.35 이하. 20이면 AI 위임이 모든 목표에서 이긴다
export const LEISURE_MONEY = 10;

export const WORK: Record<WorkId, { money: number; fatigue: number }> = {
  campus: { money: 20, fatigue: 6 },
  cafe: { money: 30, fatigue: 10 },
  tutor: { money: 35, fatigue: 10 },
};
export const TUTOR_NEEDS = { lrn: 8, gpa: 3.5 }; // 둘 중 하나

export const PLACE = {
  // softRate: 문턱(READINESS.soft)을 넘은 뒤에 공부가 오르는 비율의 최솟값. 1이면 감속이 없다. 높은 점수는 도서관, 관계와 멘탈은 동아리방
  library: { mental: -8, network: 0, softRate: 0.4 },
  clubRoom: { mental: 8, network: grow(3), slack: 0.3, slackRate: 0.3, rate: 0.6, softRate: 0 },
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
  algo: { slot: 'dept', network: social(5), exp: ['coding', grow(3)], ability: [['ps', 0.3]] },
  webapp: { slot: 'dept', network: social(5), exp: ['project', grow(4)], ability: [['cre', 0.25]] },
  ai: { slot: 'dept', network: social(5), exp: ['research', grow(4)], ability: [['lrn', 0.25]] },
  secsys: { slot: 'dept', network: social(5), exp: ['infra', grow(4)], ability: [['foc', 0.25]] },
  sports: { slot: 'central', network: social(7), mental: 5, ability: [['sta', 0.35], ['soc', 0.2]] },
  reading: { slot: 'central', network: social(7), ability: [['com', 0.35], ['log', 0.2], ['soc', 0.2]] },
  hobby: { slot: 'central', network: social(7), mental: 12, ability: [['cre', 0.25], ['soc', 0.2]] },
};
export const CLUB_FATIGUE = 5;

/** 인연 점수와 좋은 동료·제안 확률 (D59) */
export const BOND = { network: 0.6, soc: 2, buddyBase: 0.1, buddyPer: 0.006, offerBase: 0.1, offerPer: 0.006 };
export const BUDDY = { costRate: 0.5, growthRate: 1.3, assignmentBonus: 5 };
/** 친구의 제안을 크게 벌이기 (D159): 성공 확률 = base + 소통×com + 협업×teamwork, max까지. 배율과 가산은 무난할 때에 견준 값 */
export const BOLD = {
  base: 0.35, com: 0.015, teamwork: 0.0015, max: 0.9,
  win: 2, winFatigue: 5, lose: 0.4, loseFatigue: 18, loseMental: -15,
};
export const GROUP_STUDY = { readiness: 15, mental: 5, network: grow(3) };

/** max는 1·2학년만. 3학년부터는 21학점이 허락하는 만큼 듣는다(D108) */
export const ELECTIVES = { min: 2, max: 4, maxCredits: 21 };
/** 직전 학기 평점이 gpa 이상이면 상한이 credits로, 1·2학년의 전선 개수도 extra만큼 는다 (D145) */
export const OVERLOAD = { gpa: 3.5, credits: 24, extra: 1 };

/** 공고 (D25): 학기 시작에 1장, 인맥이 network 이상이거나 동아리원이면 2장 */
export const POSTINGS = { network: 40 };
/** 3-1부터 공고의 한 장은 인턴이나 학부연구생이고, 늘 2장이다(D126) */
export const CAREER_POSTING = { from: 4, job: 'intern', grad: 'researcher' } as const;
/** 선택 보스의 보상 (03 §4). win은 해커톤만 */
export const EVENT_REWARD = {
  pass: 60, project: 10, tag: 8, money: 20, win: 90, winMoney: 50, failExp: 3, readinessFloor: 30,
};
/** 무임승차 (D113): 확률 = base - 인연×perBond */
export const FREE_RIDER = { base: 0.15, perBond: 0.0015, fatigue: 5, growth: 0.8 };
/** 공부법은 학기 시작에 3장 중 1장 (D111) */
export const METHOD_DRAW = 3;

/** 졸업과 계절학기 (D20, D41, D44, D99, D108) */
export const GRADUATION = {
  retakeCap: 84, // 재수강 최고 B+
  seasonalRetakes: 2, // 계절학기에서 재수강할 수 있는 과목 수
  seasonalCredits: 6, // 재수강할 F가 없을 때 듣는 교양 학점(P)
  lastSeasonal: 9, // 4-2 뒤 마지막 계절학기로 채울 수 있는 학점
  supplement: 69, // 캡스톤Ⅰ 보완 발표의 점수(C+)
  /** 계절학기 재수강 점수 = base + 핵심 능력치×ability + U(±spread), min~retakeCap */
  retake: { base: 55, ability: 2, spread: 5, min: 50 },
};
/** 상반기 공채 (D152): prep 학기 시작에 취업 준비를 시작하면 recruit 학기 성적 뒤에 지원한다. 붙으면 4-2를 취업계로 credits학점까지 인정받는다 */
export const EARLY_JOB = { prep: 5, recruit: 6, credits: 18 };
/** 번아웃: 학기가 끝날 때 스트레스 과부하이고 피로가 fatigue 이상인 학기가 semesters번 이어지면 (D31) */
export const BURNOUT = { fatigue: 85, semesters: 2 };

/**
 * 행동별 증감량(성장 효율·성향 보너스·좋은 동료를 곱하기 전 값). 화면 설명(D72)도 이 값을 읽는다.
 * readiness: 준비도, tag: 직군 태그, chance: 능력치 +1 확률.
 * 과제의 AP·피로·AI는 ASSIGNMENT, 동아리·그룹 스터디·장소는 CLUBS·GROUP_STUDY·PLACE.
 */
export const EFFECT = {
  focusStudy: { main: learn(25), other: learn(5), ability: 0.6, ai: grow(1), fatigue: 5 }, // main·other는 준비도, ability는 능력치 +1 확률
  studyAll: { readiness: learn(20), ai: grow(1), fatigue: 10 },
  review: { readiness: learn(10), fatigue: 3 }, // 장소 효과와 능력치 없음(D107)
  devStudy: { coding: grow(4), infra: grow(3), ai: grow(1), tag: grow(4), readiness: learn(5), chance: { lrn: 0.2 }, fatigue: 5 }, // infra는 INFRA_JOBS만
  project: { project: grow(7), coding: grow(3), infra: grow(3), tag: grow(6), readiness: learn(5), chance: { ps: 0.3, cre: 0.2 }, fatigue: 10 },
  teamProject: {
    project: grow(5), teamwork: grow(8), coding: grow(2), network: grow(4), tag: grow(4), readiness: learn(5), chance: { com: 0.25 },
    fatigue: 10, mental: -6,
  },
  /** share: 직접 수행 대비 성장 비율(능력치 +1 확률이기도 하다). 위임은 min~max 무작위 */
  assignment: { readiness: 15, coding: 3, share: { direct: 1, assist: 0.3, delegate: { min: 0.1, max: 0.2 } } },
  exercise: { sta: 0.6, fatigue: 5, mental: 3 }, // sta는 체력 +1 확률
  rest: { fatigue: -20, mental: 20 },
  leisure: { fatigue: -10, mental: 15, network: grow(3) }, // network는 동아리에 들었을 때만
} as const;

/** 멘탈 on 이하면 켜지고 off 이상이면 풀린다. efficiency: 성장 효율, leisure: 여가 회복 배율 (D31) */
export const MENHERA = { on: 20, off: 50, efficiency: 0.7, leisure: 0.5 };
/** 피로 at 이상: 성장 효율, 턴 시작 AP 감소. 낮은 단계부터 (D30, D31) */
export const FATIGUE_STAGES = [
  { at: 50, efficiency: 0.9, ap: 0 }, // D141
  { at: 70, efficiency: 0.85, ap: 1 },
  { at: 85, efficiency: 0.75, ap: 2 },
] as const;

/** exam: 그 과목의 이번 턴 시험에서 빼는 준비도(D68) */
export const ASSIGNMENT = {
  direct: { ap: 2, fatigue: 3, ai: 1, exam: 0 },
  assist: { ap: 1, fatigue: 2, ai: 3, exam: 5 },
  delegate: { ap: 0, fatigue: 0, ai: 4, exam: 15 },
} as const;

/**
 * 학기별(index 0 = 1-1) 준비도 조정 (D78, D103). 없는 학기는 가산 0, 문턱 없음이다.
 * start: 시작 준비도 가산. soft: 준비도가 from을 넘은 뒤로는 오르는 양이 rate배가 된다.
 */
export const READINESS: { start: number[]; soft: { from: number; rate: number }[] } = {
  // 2-1부터의 시작 가산(D156)은 동아리·대외활동을 병행해도 평점 3.3 안팎이 되는 값이다. 문턱이 있어 공부만 하는 쪽은 덜 오른다
  // 2-1부터의 문턱은 학업형의 보스전 시작 준비도 90 이상을 25% 아래로 두는 값이다(D114)
  start: [25, 0, 14, 10, 12, 10, 10, 8], soft: [{ from: 80, rate: 0.2 }, { from: 75, rate: 0.4 }, ...Array(6).fill({ from: 60, rate: 0.3 })],
};

export interface VacationEffect {
  project?: number;
  coding?: number;
  infra?: number;
  research?: number;
  teamwork?: number;
  network?: number;
  ai?: number;
  tag?: number; // 직군 성향의 직무 태그
  lrn?: number; // 능력치
  com?: number;
  soc?: number;
  cre?: number;
  foc?: number;
  money?: number;
  fatigue?: number;
  mental?: number;
  award?: { chance: number; money?: number; soc?: number }; // 확률로 더 받는 것
}
/** 방학 카드 (03 §6). 겨울의 2/3 값은 반올림한 것이다. 비용과 조건은 여름·겨울이 같다. */
export const VACATION: Record<VacationId, {
  cost: number;
  needsCoding?: number;
  summer: VacationEffect;
  winter: VacationEffect;
}> = {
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
  hackathon: {
    cost: 0,
    summer: { project: 10, teamwork: 10, network: 5, fatigue: 15, mental: -5, award: { chance: 0.4, money: 30 } },
    winter: { project: 7, teamwork: 7, network: 3, fatigue: 10, mental: -3, award: { chance: 0.4, money: 20 } },
  },
  networking: {
    cost: 5,
    summer: { network: 15, fatigue: 5, award: { chance: 0.5, soc: 1 } },
    winter: { network: 10, fatigue: 3, award: { chance: 0.5, soc: 1 } },
  },
  opensource: {
    cost: 0,
    needsCoding: 20,
    summer: { coding: 10, infra: 8, tag: 6, network: 4, fatigue: 10 },
    winter: { coding: 7, infra: 5, tag: 4, network: 3, fatigue: 7 },
  },
  contest: {
    cost: 0,
    summer: { project: 10, cre: 1, teamwork: 6, fatigue: 12, award: { chance: 0.3, money: 40 } },
    winter: { project: 7, cre: 1, teamwork: 4, fatigue: 8, award: { chance: 0.3, money: 27 } },
  },
  cert: {
    cost: 15,
    summer: { coding: 6, infra: 6, foc: 1, fatigue: 8 },
    winter: { coding: 4, infra: 4, foc: 1, fatigue: 5 },
  },
  travel: {
    cost: 40,
    summer: { mental: 35, fatigue: -25, cre: 1 },
    winter: { mental: 23, fatigue: -17, cre: 1 },
  },
  volunteer: {
    cost: 0,
    summer: { soc: 1, com: 1, network: 6, mental: 8, fatigue: 5 },
    winter: { soc: 1, com: 1, network: 4, mental: 5, fatigue: 3 },
  },
  paper: {
    cost: 0,
    summer: { research: 12, lrn: 1, ai: 3, fatigue: 8 },
    winter: { research: 8, lrn: 1, ai: 2, fatigue: 5 },
  },
  seasonal: { cost: 30, summer: { fatigue: 10 }, winter: { fatigue: 10 } },
  capstoneFix: { cost: 0, summer: {}, winter: {} },
};
/** 방학마다 뽑는 카드와 별도인 것: 계절학기(D108)와 캡스톤Ⅰ 보완 발표(D44) */
export const SPECIAL_CARDS: VacationId[] = ['seasonal', 'capstoneFix'];

/** 겨울에는 어떤 카드를 골라도 더해진다 */
export const WINTER_BONUS: VacationEffect = { mental: 10, fatigue: -10 };
export const VACATION_DRAW = 5;
export const VACATION_PICKS = { summer: 2, winter: 1 };

/** 보스전 (03 §4, D63~D66, D82, D85) */
export const BATTLE = {
  turns: 3,
  bossHp: 100,
  /** 풀이 피해 = (base + 핵심 능력치×ability + 준비도×readiness) × 난이도 계수 × U(1-spread, 1+spread) */
  damage: { base: 0.3, ability: 0.2, readiness: 0.245, spread: 0.08 },
  difficulty: { 3: 1, 4: 0.98, 5: 0.96 } as Record<number, number>, // 3 이하는 1
  minHp: 30, // 시작 HP = max(minHp, 멘탈)
  mentalLoss: 0.3, // 잃은 HP 중 멘탈에서 빼는 비율 (D31)
  /**
   * 정답 조각(D57, D66). bonus: 조각당 다음 풀이·전략 배율, check: 마지막 회피의 검산으로 조각당 깎는 보스 HP(D82).
   * 거리는 px, 연필 기준
   */
  shard: { bonus: 0.08, check: 2, max: 5, minDistance: 46, maxDistance: 96, pickRadius: 16, respawnMs: 300 },
  bulletDensity: 0.75, // 발사 간격을 이만큼 늘려 탄을 25% 줄인다 (D149)
  dodgeMs: 20000, // 조각을 다 모으면 바로 끝난다 (D149)
  hitScale: { dodge: 0.7, timing: 1, order: 1 }, // 시험 방식별 피격 피해 배율 (D149)
  invincibleMs: 800,
  hitRadius: 7,
  playerSpeed: 150,
  /** 크기 = 기본 + 준비도 × per. max는 전략으로 넓혀도 넘지 않는다 */
  box: { width: 150, height: 110, widthPer: 1.1, heightPer: 0.3, maxWidth: 340, maxHeight: 250 },
  speed: { base: 1.3, per: 0.005 }, // 보스 속도 × (base - 준비도×per)
  blankCap: 49, // 백지 제출한 과목의 점수 상한
};

/** 풀이 방식 (D110). 매 턴 고른다. 전략 턴은 '풀이'로 친다. heal은 잃은 HP를 되찾는 양 */
export const STYLES = {
  solve: { damage: 1, heal: 0, bulletRate: 1, bulletSpeed: 1, hitDamage: 1 },
  rush: { damage: 1.1, heal: 0, bulletRate: 1.35, bulletSpeed: 1.1, hitDamage: 1.4 },
  check: { damage: 0.85, heal: 8, bulletRate: 0.7, bulletSpeed: 1, hitDamage: 1 },
};
/**
 * 보스와 풀이 방식의 상성 (D127). 전략 턴에는 붙지 않는다.
 * favored는 잘 먹힐 때의 방식별 피해 배율(STYLES의 damage를 대신한다). 그 보스에서는 늘 가장 센 피해가 된다.
 * resisted는 안 먹힐 때 곱하는 값. scale은 상성을 따라도 D85의 평균 난이도가 유지되게 모든 피해에 곱한다.
 */
export const MATCHUP = { favored: { solve: 1.16, rush: 1.24, check: 1.16 }, resisted: 0.88, scale: 0.82 };
/** 간파 (D135): from 학기부터 직전 턴과 같은 풀이 방식이면 피해 damage배 */
export const SEEN = { from: 4, damage: 0.8 };
/** 기세 (D112): 보스 점수와 그 과목 준비도의 차이의 rate를 같은 시험의 다른 과목에 더한다 */
export const MOMENTUM = { rate: 0.3, max: 5 };
/** 경험 지표의 상한 (D114). 직무 태그는 TAG_MAX */
export const EXP_MAX = 200;
export const TAG_MAX = 100;
/** 경험이 from을 넘은 뒤로는 오르는 양이 rate배 (D114) */
export const EXP_SOFT = { from: 160, rate: 0.2 };
/** 능력치 상한 (D114) */
export const ABILITY = { max: 25 };

/**
 * 타이밍 시험 (D148): 칸 너비 = (zone + 준비도×zonePer) × 전략·공부법, 막대는 방향 단계가 오를수록, 맞힐 때마다 faster배 빨라진다.
 * passes번 오가도록 누르지 않으면 틀린 것으로 친다. near는 스치기가 봐주는 거리 */
export const TIMING = { zone: 0.09, zonePer: 0.001, maxZone: 0.4, sweepMs: [1500, 1300, 1150], faster: 1.08, passes: 4, pauseMs: 450, near: 0.03 };
/** 순서 시험 (D148): 제한 시간 = base + 준비도×per. 줄 수는 문제마다 5 */
export const ORDER = { lines: 5, baseMs: 22000, perMs: 120, maxMs: 45000, maxHits: 10, lockMs: 900 };

/** 장비의 효과 (D147). 산 뒤로 졸업까지 남는다 */
export const GEAR = {
  homelab: { infra: 1.3, tag: 1.2, jobs: ['be', 'devops', 'cloud'] },
  laptop: { aiNow: 10, ai: 1.5, assignment: 5 },
  arduino: { tagNow: 8, growth: 1.3, job: 'emb' },
} as const;
/** M6에서 없앤 소지품. 옛 저장에 남아 있으면 산 값을 돌려준다 */
export const RETIRED_ITEMS: Record<RetiredItemId, { name: string; price: number }> = {
  energyBar: { name: '에너지바', price: 8 },
  earplugs: { name: '귀마개', price: 10 },
  summary: { name: '요약 노트', price: 15 },
};

/** 상점 (D84). 행동 턴에 AP 없이 산다. */
export const SHOP: Record<ShopItemId, {
  name: string;
  price: number;
  fatigue?: number;
  devBonus?: number; // 다음 개발 공부 성장 배율 가산
  tag?: number;
  coding?: number;
  infra?: number;
}> = {
  meal: { name: '좋은 식사', price: 8, fatigue: -10 },
  book: { name: '개발 서적', price: 20, devBonus: 0.5 },
  lecture: { name: '유료 강의', price: 30, tag: 8, coding: 4 },
  credit: { name: '클라우드 크레딧', price: 25, tag: 6, infra: 4 },
  arduino: { name: '아두이노 키트', price: 30 },
  homelab: { name: '홈랩 서버', price: 60 },
  laptop: { name: '새 노트북+오픈클로', price: 80 },
};

/** 졸업이수기준 학점(D98). 화면 표시용이며 졸업 조건으로 쓰지 않는다. */
export const GRADUATION_CREDITS = 130;

/** 점수 하한, 등급, 평점 */
export const GRADES = [
  [90, 'A+', 4.5], [85, 'A0', 4], [80, 'B+', 3.5], [74, 'B0', 3], [68, 'C+', 2.5],
  [62, 'C0', 2], [56, 'D+', 1.5], [50, 'D0', 1], [0, 'F', 0],
] as const;
