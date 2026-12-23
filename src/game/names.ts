import type { AbilityId, CareerId, ClubId, ExpId, JobId, Place, TrackId, VacationId, WorkId } from '../core/types';

export const ABILITY: Record<AbilityId, string> = {
  ps: '문제 해결', log: '논리적 사고', lrn: '학습 능력', com: '소통', soc: '사회성', cre: '창의성', foc: '집중력', sta: '체력',
};
export const EXP: Record<ExpId, string> = {
  coding: '코딩', project: '프로젝트', teamwork: '협업', research: '연구', infra: '인프라', network: '인맥', ai: 'AI 활용',
};
export const JOB: Record<JobId, string> = {
  fe: '프론트엔드', be: '백엔드', devops: 'DevOps', sys: '시스템', emb: '임베디드', ai: 'AI 엔지니어', cloud: '클라우드',
};
export const CLUB: Record<ClubId, string> = {
  algo: '알고리즘', webapp: '웹·앱 개발', ai: 'AI', secsys: '보안·시스템',
  sports: '운동', reading: '독서·토론', hobby: '취미',
};
export const PLACE_NAME: Record<Place, string> = { library: '도서관', clubRoom: '동아리방' };
export const WORK_NAME: Record<WorkId, string> = { campus: '교내 근로', cafe: '카페', tutor: '과외' };

export const semesterName = (semester: number): string => `${Math.floor(semester / 2) + 1}-${(semester % 2) + 1}`;

/** 버튼 한 줄(한글 8자 폭)에 넘치는 과목명의 줄임말. 전체 이름은 설명 상자에 있다. */
const SHORT: Record<string, string> = {
  '기초컴퓨터프로그래밍': '기초컴프', '응용컴퓨터프로그래밍': '응용컴프', '오픈소스소프트웨어의이해와실습': '오픈소스SW',
  '일반교양(1·2·3영역 중 1)': '일반교양', '창의문제해결과 설계': '창의설계', '객체지향 프로그래밍(C++)': '객체지향(C++)',
  '객체지향 프로그래밍(JAVA)': '객체지향(JAVA)', '인공지능 프로그래밍': 'AI 프로그래밍', '데이터베이스시스템': '데이터베이스',
  'GAME 개발 이론및실제': 'GAME 개발', '자연어처리와 거대언어모델': '자연어·LLM', '알고리즘과 문제해결기법 Ⅰ': '문제해결기법Ⅰ',
  '알고리즘과 문제해결기법 Ⅱ': '문제해결기법Ⅱ', '창업산학초청세미나Ⅰ': '창업세미나Ⅰ', '창업산학초청세미나Ⅱ': '창업세미나Ⅱ',
  '빅데이터시스템설계': '빅데이터설계', '소프트웨어 테스팅': 'SW 테스팅', '정보·컴퓨터교재연구및지도법': '교재연구',
  '생성형 인공지능': '생성형 AI', '인공지능시스템응용': 'AI시스템응용', '빅데이터분석시각화': '빅데이터시각화',
  '소프트웨어시스템응용': 'SW시스템응용', '오픈소스 웹소프트웨어': '오픈소스 웹SW', '모델링과 시뮬레이션': '모델링·시뮬', '정보·컴퓨터논리및논술': '논리논술',
  '정보·컴퓨터교육론': '컴퓨터교육론', '시스템분석및설계': '시스템분석설계', '딥러닝이론및실습': '딥러닝실습',
};
export const shortName = (name: string): string => SHORT[name] ?? name;

export const VACATION_NAME: Record<VacationId, string> = {
  project: '개인 프로젝트', books: '전공 서적 읽기', rest: '푹 쉬기', work: '아르바이트', bootcamp: '부트캠프',
  hackathon: '해커톤', networking: '네트워킹 세션', opensource: '오픈소스 기여', contest: '공모전',
  cert: '자격증', travel: '여행', volunteer: '봉사 활동', paper: '논문 스터디', capstoneFix: '캡스톤 보완', seasonal: '계절학기',
};
export const TRACK: Record<TrackId, string> = { ai: '인공지능', sw: '소프트웨어' };
export const CAREER: Record<CareerId, string> = { job: '취업', grad: '대학원' };

/** 받침에 맞는 조사. josa('자료구조', '이', '가') */
export function josa(word: string, closed: string, open: string): string {
  const last = [...word.replace(/[^가-힣A-Za-z0-9]/g, '')].at(-1) ?? '';
  const code = last.charCodeAt(0) - 0xac00;
  const ends = code >= 0 && code < 11172 ? code % 28 : /[lmnr013678]/i.test(last) ? 1 : 0;
  // '로'는 ㄹ 받침 뒤에도 그대로다
  return word + (ends && !(open === '로' && (ends === 8 || /[l178]/i.test(last))) ? closed : open);
}
