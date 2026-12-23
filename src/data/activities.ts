import type { AbilityId, ActivityId, ExpId } from '../core/types';

export interface ActivityDef {
  name: string;
  ap: number; // 턴마다 선점하는 AP
  turns: number;
  fatigue: number; // 턴마다
  boss?: true; // 끝날 때 선택 보스를 치른다
  from?: number; // 이 학기부터 공고가 뜬다 (0 = 1-1)
  club?: true; // 동아리원만
  /** 판정: exp×0.6 + ability×2 + U(-10,+10) >= pass */
  judge?: { exp: ExpId; ability: AbilityId; pass: number };
  needs?: { exp?: Partial<Record<ExpId, number>>; gpa?: number };
  reward?: { exp?: Partial<Record<ExpId, number>>; tag?: number; money?: number };
  credits?: number; // 끝까지 하면 성공과 상관없이 인정받는 학점 (D156)
  /** 실패해도 오르는 경험 */
  fail: ExpId;
}

/** 대외활동 (D25, D4, 03 §5). 순서는 저장에 쓰인다. 뒤에만 추가한다. */
export const ACTIVITIES: Record<ActivityId, ActivityDef> = {
  hackathon: { name: '해커톤', ap: 2, turns: 1, fatigue: 10, boss: true, fail: 'project' },
  contest: { name: '공모전', ap: 2, turns: 2, fatigue: 8, boss: true, fail: 'project' },
  clubProject: {
    name: '동아리 프로젝트', ap: 1, turns: 2, fatigue: 4, club: true,
    judge: { exp: 'project', ability: 'com', pass: 25 }, reward: { exp: { project: 8, teamwork: 8, network: 5 } },
    fail: 'teamwork',
  },
  academic: {
    name: '학술 활동', ap: 1, turns: 2, fatigue: 4,
    judge: { exp: 'research', ability: 'lrn', pass: 20 }, reward: { exp: { research: 12, ai: 3 } }, fail: 'research',
  },
  openSource: {
    name: '오픈소스 기여', ap: 2, turns: 1, fatigue: 5, needs: { exp: { coding: 30 } },
    judge: { exp: 'coding', ability: 'log', pass: 35 }, reward: { exp: { coding: 8, infra: 8 }, tag: 6 }, fail: 'coding',
  },
  externalProject: {
    name: '외부 프로젝트', ap: 2, turns: 2, fatigue: 8, needs: { exp: { project: 20 } },
    judge: { exp: 'project', ability: 'ps', pass: 40 }, reward: { exp: { project: 12 }, tag: 10, money: 30 },
    fail: 'project',
  },
  intern: {
    name: '단기 인턴', ap: 3, turns: 2, fatigue: 8, from: 4, credits: 3, needs: { exp: { coding: 50, project: 40 } },
    judge: { exp: 'coding', ability: 'ps', pass: 60 },
    reward: { exp: { project: 15, infra: 12 }, tag: 15, money: 50 }, fail: 'coding',
  },
  researcher: {
    name: '학부연구생', ap: 2, turns: 2, fatigue: 6, from: 4, credits: 3, needs: { exp: { research: 20 }, gpa: 3.5 },
    judge: { exp: 'research', ability: 'lrn', pass: 40 }, reward: { exp: { research: 25, ai: 5 } }, fail: 'research',
  },
};
