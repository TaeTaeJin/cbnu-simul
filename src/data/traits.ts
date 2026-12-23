import type { EndingId, ExpId, TraitId } from '../core/types';

export interface TraitDef {
  name: string;
  good: string;
  bad: string;
  /** 이 엔딩 가운데 하나를 보면 열린다. 비어 있으면 처음부터 열려 있다 */
  by: EndingId[];
  exp?: Partial<Record<ExpId, number>>; // 경험이 오르는 배율
  readiness?: number; // 준비도가 오르는 배율
  start?: number; // 학기 시작 준비도 가산
  assignment?: number; // 과제 점수 가산
  relax?: number; // 휴식·여가의 멘탈 회복 배율
  recovery?: number; // 턴 끝 피로 회복 가산
  lateAp?: number; // 시험 직전 턴의 AP
  money?: number; // 입학할 때 머니
  mental?: number; // 입학할 때 멘탈
  allowance?: number; // 턴마다 용돈 가산
  offer?: number; // 친구의 제안이 올 확률 가산
  retake?: number; // 재수강과 다시 지원한 전형의 준비 가산
  steady?: true; // 과부하여도 효율이 떨어지지 않는다
}

/** 입학 특성 (D161). 순서는 저장에 쓰인다. 뒤에만 추가한다 */
export const TRAITS: Record<TraitId, TraitDef> = {
  plain: { name: '평범한 신입생', good: '특별한 것 없음', bad: '모자란 것도 없음', by: [] },
  builder: { name: '실전파', good: '프로젝트 경험 +20%', bad: '학기 시작 준비도 -4', by: ['jobStartup', 'jobEarly'], exp: { project: 1.2 }, start: -4 },
  diligent: { name: '성실파', good: '과제 점수 +8', bad: '휴식·여가의 멘탈 회복 -25%', by: ['jobMid'], assignment: 8, relax: 0.75 },
  prodigy: { name: '코딩 신동', good: '코딩 경험 +25%', bad: '인맥 경험 -30%', by: ['jobBig'], exp: { coding: 1.25, network: 0.7 } },
  scholar: { name: '학구파', good: '연구 경험 +30%, 준비도 +4%', bad: '턴마다 용돈 -8', by: ['grad', 'professor'], exp: { research: 1.3 }, readiness: 1.04, allowance: -8 },
  founder: { name: '사업가 기질', good: '머니 +60, 턴마다 용돈 +8', bad: '첫 멘탈 -20, 시작 준비 -2', by: ['founder'], money: 60, allowance: 8, mental: -20, start: -2 },
  social: { name: '마당발', good: '인맥 경험 +30%, 친구의 제안이 더 자주', bad: '준비도 -5%', by: ['clubLegend'], exp: { network: 1.3 }, offer: 0.1, readiness: 0.95 },
  comeback: { name: '오뚝이', good: '재수강·재지원 때 준비 +8, 과부하여도 효율 유지', bad: '입학 멘탈 -20', by: ['jobFail', 'gradFail', 'deferred'], retake: 8, steady: true, mental: -20 },
  easygoing: { name: '느긋한 사람', good: '휴식·여가 회복 +25%, 턴 끝 피로 회복 +5', bad: '시험 직전 턴 AP -1', by: ['burnout'], relax: 1.25, recovery: 5, lateAp: -1 },
};
