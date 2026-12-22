import type { AbilityId, ClubId, ExpId, JobId } from '../core/types';

export const ABILITY: Record<AbilityId, string> = {
  ps: '문제 해결', log: '논리적 사고', lrn: '학습 능력', com: '소통', soc: '사회성', cre: '창의성', foc: '집중력', sta: '체력',
};
export const EXP: Record<ExpId, string> = {
  coding: '코딩', project: '프로젝트', teamwork: '협업', research: '연구', infra: '인프라', network: '인맥', ai: 'AI 활용',
};
export const JOB: Record<JobId, string> = {
  fe: '프론트엔드', be: '백엔드', devops: 'DevOps', sys: '시스템', emb: '임베디드', ai: 'AI 엔지니어',
};
export const CLUB: Record<ClubId, string> = {
  algo: '알고리즘', webapp: '웹·앱 개발', ai: 'AI', secsys: '보안·시스템',
};
