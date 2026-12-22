// 취업·대학원 최종 전형의 수치 (D21, D22, D119, D120). 설명은 docs/03 §8.
import type { CompanySize, ExpId, JobId, LabId, RoundId } from '../core/types';

export const SIZES: Record<CompanySize, {
  name: string;
  papersCut: number; // 서류 통과선
  pass: Record<'coding' | 'technical' | 'personality', number>; // 보스 점수 통과선
  speed: number; // 탄 속도 px/s
  damage: number; // 피격 피해 (D87 비율)
}> = {
  startup: { name: '스타트업', papersCut: 30, pass: { coding: 58, technical: 50, personality: 45 }, speed: 90, damage: 5 },
  mid: { name: '중견기업', papersCut: 50, pass: { coding: 72, technical: 68, personality: 55 }, speed: 105, damage: 6 },
  big: { name: '대기업', papersCut: 70, pass: { coding: 76, technical: 80, personality: 60 }, speed: 120, damage: 7 },
};

/** 서류 = 가중치의 합, 최대 100. 경험은 expScale배(최대 100), AI 활용은 가산 */
export const DOCUMENT = { tag: 0.35, project: 0.25, coding: 0.15, gpa: 0.15, teamwork: 0.1, ai: 0.05, expScale: 0.625 };

/** 취업 전형의 준비도 = 경험(여러 개면 평균) × scale, 최대 100. ai면 AI 위임 벌점(D54)을 뺀다 */
export const JOB_ROUNDS: { round: 'coding' | 'technical' | 'personality'; exps: ExpId[]; scale: number; ai: boolean }[] = [
  { round: 'coding', exps: ['coding'], scale: 0.55, ai: true },
  { round: 'technical', exps: ['project', 'infra'], scale: 0.8, ai: true },
  { round: 'personality', exps: ['teamwork'], scale: 1.2, ai: false },
];

/** AI 전적 위임 한 번마다 코딩테스트·기술면접의 준비도 -per, 최대 max (D54, D120) */
export const DELEGATED = { per: 1, max: 20 };

export const LABS: Record<LabId, { name: string; tags: JobId[] }> = {
  ai: { name: '인공지능 연구실', tags: ['ai'] },
  sys: { name: '시스템 연구실', tags: ['sys', 'emb'] },
  se: { name: '소프트웨어공학 연구실', tags: ['be', 'fe'] },
  sec: { name: '네트워크·보안 연구실', tags: ['devops'] },
};

/**
 * 대학원 (D22, D45). 서류 = min(docMax, 백분율×doc + min(researchMax, 연구/10)),
 * 합산 = 서류 + 구술×part + 면접×part + 컨택. 면접에서 HP가 0이면 과락.
 */
export const GRAD = {
  doc: 0.4, docMax: 40, researchMax: 5, part: 0.3, contact: 3, pass: 90,
  interviewOffset: 30, // 면접의 준비도 = 백분율 - 이 값
  speed: 110, damage: 6,
};

/** 전형 사이에 되찾는 멘탈 (D119) */
export const ROUND_RECOVER = 20;

/** 특별 제안의 조건 (03 §9, D49) */
export const SPECIAL_OFFERS = {
  founder: { project: 170 }, // D125: 개발 방침의 20~40%
  professor: { gpa: 3.7, research: 50 }, // D23의 4.3은 실제 플레이로 닿지 않아 낮췄다(3~4학년의 감속, D114)
  clubLegend: { network: 196, clubSemesters: 6 }, // D125: 인맥 방침의 20~40%
};

export const ROUND_NAMES: Record<RoundId, string> = {
  coding: '코딩테스트', technical: '기술면접', personality: '인성면접', oral: '전공구술', interview: '면접',
};

/** 전망(D119)의 기준: 어림 점수와 통과선의 차. 첫 지원의 실제 통과율이 여유 85%↑, 해볼 만함 40~85%, 어려움 40%↓가 되게 쟀다 */
export const OUTLOOK = { job: { easy: -10, fair: -18 }, grad: { easy: -6, fair: -12 } };
