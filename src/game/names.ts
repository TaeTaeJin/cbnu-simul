import type { AbilityId, CareerId, ClubId, ExpId, JobId, Place, TrackId, VacationId, WorkId } from '../core/types';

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
  sports: '운동', reading: '독서·토론', hobby: '취미',
};
export const PLACE_NAME: Record<Place, string> = { library: '도서관', clubRoom: '동아리방' };
export const WORK_NAME: Record<WorkId, string> = { campus: '교내 근로', cafe: '카페', tutor: '과외' };

export const semesterName = (semester: number): string => `${Math.floor(semester / 2) + 1}-${(semester % 2) + 1}`;

/** 긴 과목명은 가운데를 줄인다. 끝을 남겨야 (C++)와 (JAVA)가 구별된다. */
export const shortName = (name: string, max = 11): string =>
  name.length > max ? `${name.slice(0, max - 7)}…${name.slice(-6)}` : name;

export const VACATION_NAME: Record<VacationId, string> = {
  project: '개인 프로젝트', books: '전공 서적 읽기', rest: '푹 쉬기', work: '아르바이트', bootcamp: '부트캠프',
  hackathon: '해커톤', networking: '네트워킹 세션', opensource: '오픈소스 기여', contest: '공모전',
  cert: '자격증', travel: '여행', volunteer: '봉사 활동', paper: '논문 스터디', capstoneFix: '캡스톤 보완', seasonal: '계절학기',
};
export const TRACK: Record<TrackId, string> = { ai: '인공지능', sw: '소프트웨어' };
export const CAREER: Record<CareerId, string> = { job: '취업', grad: '대학원' };
