// 엔딩 12종 (D23, D49, D118, D121, D152). 저장과 도감이 순서를 쓰므로 뒤에만 추가한다.
import type { EndingId, JobId, LabId } from '../core/types';

export const ENDINGS: { id: EndingId; name: string; hint: string; text: string }[] = [
  { id: 'jobStartup', name: '스타트업 입사', hint: '작은 회사의 문을 두드려 보자', text: '작은 팀에서 첫 출근을 했다. 할 일이 많고, 전부 내 일이다.' },
  { id: 'jobMid', name: '중견기업 입사', hint: '서류와 면접을 고르게 준비하자', text: '사원증을 목에 걸었다. 배울 선배가 있는 자리다.' },
  { id: 'jobBig', name: '대기업 입사', hint: '코딩과 프로젝트를 끝까지 쌓자', text: '합격 문자를 세 번 다시 읽었다. 4년이 헛되지 않았다.' },
  { id: 'grad', name: '대학원 진학', hint: '전공 성적과 연구를 챙기자', text: '연구실에 자리가 생겼다. 이제 질문을 만드는 쪽이다.' },
  { id: 'founder', name: '창업', hint: '해커톤에서 가장 높은 곳에 서자', text: '해커톤의 그 아이디어를 진짜로 만들기로 했다.' },
  { id: 'professor', name: '교수님의 러브콜', hint: '성적과 연구를 모두 최고로', text: '"자네, 우리 연구실에 오지 않겠나?" 거절할 이유가 없었다.' },
  { id: 'clubLegend', name: '동아리의 전설', hint: '사람 사이에서 4년을 보내자', text: '졸업한 선배가 자리를 권했다. 사람이 남았다.' },
  { id: 'jobFail', name: '취준 1년 더', hint: '준비 없이 도전하면', text: '이번 채용은 끝났다. 내년 상반기를 다시 준비한다.' },
  { id: 'gradFail', name: '재지원 준비', hint: '연구실의 문턱은 높다', text: '합격자 명단에 이름이 없었다. 다음 학기에 다시 지원한다.' },
  { id: 'burnout', name: '번아웃 휴학', hint: '쉬지 않고 달리면', text: '더는 책상 앞에 앉을 수 없었다. 잠시 학교를 떠난다.' },
  { id: 'deferred', name: '졸업 유예', hint: '학점은 미리 세어 두자', text: '졸업 학점이 모자랐다. 한 학기를 더 다닌다.' },
  { id: 'jobEarly', name: '조기 취업', hint: '3-2부터 준비해 상반기 공채에 도전하자', text: '4-2 개강 날, 강의실 대신 사무실로 출근했다. 졸업장보다 사원증을 먼저 받았다.' },
];

/** 취업 엔딩에 덧붙이는 직군별 한 줄 */
export const JOB_LINES: Record<JobId, string> = {
  fe: '내가 만든 화면을 누군가 매일 누른다.',
  be: '새벽의 서버는 오늘도 조용하다. 잘 돌아간다는 뜻이다.',
  devops: '배포 버튼을 누르고 그래프를 지켜본다.',
  sys: '로그 한 줄에서 원인을 찾아낸다.',
  emb: '납땜 자국이 남은 보드가 드디어 깜빡였다.',
  ai: '학습 곡선이 내려갈 때까지 커피를 마신다.',
  cloud: '리전 하나가 멈춘 밤에도 서비스는 살아 있었다.',
};

/** 대학원 엔딩에 덧붙이는 분야별 한 줄 */
export const LAB_LINES: Record<LabId, string> = {
  ai: '첫 논문의 주제는 모델이 왜 틀리는지다.',
  sys: '커널의 밑바닥에서 질문을 시작한다.',
  se: '좋은 소프트웨어가 무엇인지 재는 법을 연구한다.',
  sec: '아무도 못 본 구멍을 먼저 찾는 것이 일이 됐다.',
};
