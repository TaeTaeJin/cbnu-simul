// 랜덤 이벤트 카드 (D11, D131). 저장이 배열 번호를 쓰므로 뒤에만 추가한다.
import type { EventDef } from '../core/types';

/** 행동 턴이 시작될 때 카드가 뜰 확률. 1-1은 없다 */
export const EVENT_CHANCE = 0.3; // 턴이 두 배라 낮췄다 (D140)

export const EVENTS: readonly EventDef[] = [
  {
    id: 'seniorMeal', title: '선배의 밥 약속', text: '과방에서 만난 선배가 학식 말고 밖에서 먹자고 한다.',
    choices: [{ label: '따라간다', effect: { ap: -1, network: 11, mental: 9 } }, { label: '공부한다', effect: { readiness: 7 } }],
  },
  {
    id: 'laptop', title: '노트북 고장', text: '과제 마감 앞에서 노트북 화면이 깜빡인다.',
    choices: [{ label: '수리한다', effect: { money: -30 } }, { label: '실습실에서 버틴다', effect: { ap: -1, mental: -9 }, short: { mental: -18 } }],
  },
  {
    id: 'cold', title: '감기', text: '목이 붓고 머리가 무겁다.',
    choices: [{ label: '하루 쉰다', effect: { ap: -2, fatigue: -15 } }, { label: '강행한다', effect: { fatigue: 22 } }],
  },
  {
    id: 'eventStaff', title: '행사 스태프 모집', text: '학부 행사에 스태프가 모자란다는 공지가 떴다.',
    choices: [{ label: '지원한다', effect: { ap: -1, money: 30, fatigue: 12 } }, { label: '지나친다', effect: { mental: 5 } }],
  },
  {
    id: 'gameNight', title: '밤샘 게임 제안', text: '동기가 오늘 밤 한 판만 하자고 한다.',
    choices: [{ label: '한 판만', effect: { mental: 18, fatigue: 22, network: 5 } }, { label: '일찍 잔다', effect: { fatigue: -8 } }],
  },
  {
    id: 'ghostMember', title: '팀원 잠수', text: '팀 과제 마감이 코앞인데 한 명이 답이 없다.', from: 2,
    choices: [
      { label: '내가 떠안는다', effect: { project: 14, fatigue: 22, mental: -18 }, then: 'ghostReturn' },
      { label: '설득한다', effect: { ap: -1, teamwork: 14 }, check: { ability: 'com', min: 8, fail: { ap: -1, mental: -9 } } },
    ],
  },
  {
    id: 'scholarship', title: '성적 장학금', text: '지난 성적으로 장학금이 들어왔다.', gpa: 3.5,
    choices: [{ label: '생활비로 둔다', effect: { money: 60 } }, { label: '강의를 끊는다', effect: { money: 15, coding: 11 } }],
  },
  {
    id: 'serverDown', title: '서버 장애', text: '팀 프로젝트 서버가 새벽에 멈췄다.', from: 4,
    choices: [{ label: '직접 고친다', effect: { ap: -1, infra: 14 } }, { label: '팀에 넘긴다', effect: { mental: 7 } }],
  },
  {
    id: 'festival', title: '대동제', text: '개신캠퍼스에 축제 부스가 섰다.', season: 'spring',
    choices: [{ label: '즐긴다', effect: { money: -15, mental: 22, network: 7 } }, { label: '도서관에 간다', effect: { readiness: 11 } }],
  },
  {
    id: 'heatWave', title: '자취방 폭염', text: '에어컨 없이 책상 앞에 앉기 힘든 날이다.', season: 'summer',
    choices: [{ label: '카페로 간다', effect: { money: -12, readiness: 9 } }, { label: '버티며 한다', effect: { readiness: 9, fatigue: 12 } }],
  },
  {
    id: 'clubShow', title: '동아리 발표회', text: '동아리에서 발표할 사람을 찾는다.', club: true, season: 'fall',
    choices: [{ label: '발표를 맡는다', effect: { ap: -1, com: 1, fatigue: 8 } }, { label: '뒤에서 돕는다', effect: { network: 9 } }],
  },
  {
    id: 'ossIssue', title: '오픈소스 이슈', text: '쓰던 라이브러리에서 버그를 발견했다.', from: 2,
    choices: [{ label: '고쳐서 보낸다', effect: { coding: 14, fatigue: 12 }, then: 'prMerged' }, { label: '이슈만 남긴다', effect: { coding: 4, ai: 4 } }],
  },
  {
    id: 'juniorAsk', title: '후배의 질문', text: '후배가 포인터가 이해 안 된다며 찾아왔다.', from: 2,
    choices: [{ label: '차근차근 알려 준다', effect: { ap: -1, log: 1, network: 7 }, then: 'juniorReturn' }, { label: '자료를 보내 준다', effect: { mental: 5 } }],
  },
  {
    id: 'firstSnow', title: '첫눈', text: '창밖에 첫눈이 온다.', season: 'winter',
    choices: [{ label: '잠깐 걷는다', effect: { mental: 18, fatigue: 4 } }, { label: '책상을 지킨다', effect: { readiness: 9 } }],
  },
  // 위험을 거는 카드 (D159). 확률은 화면에 미리 보인다
  {
    id: 'weekendHack', title: '주말 번개 해커톤', text: '옆 연구실에서 하룻밤짜리 해커톤을 연다고 한다.', from: 1,
    choices: [
      { label: '밤새 만든다', effect: { project: 18, coding: 10, money: 30, fatigue: 10 }, gamble: { base: 0.35, ability: 'ps', per: 0.02, fail: { project: 3, fatigue: 25, mental: -12 } } },
      { label: '주말은 쉰다', effect: { mental: 10, fatigue: -5 } },
    ],
  },
  {
    id: 'resale', title: '중고 장터', text: '고장 난 모니터를 싸게 판다는 글이 올라왔다. 고치면 비싸게 팔 수 있을 것 같다.',
    choices: [
      { label: '사서 고쳐 판다', effect: { money: 60 }, gamble: { base: 0.35, ability: 'foc', per: 0.02, fail: { money: -30, mental: -5 } } },
      { label: '구경만 한다', effect: { mental: 4 } },
    ],
  },
  {
    id: 'examRumor', title: '시험 범위 소문', text: '이번 시험은 뒤쪽 절반만 나온다는 소문이 돈다.', from: 1,
    choices: [
      { label: '소문을 믿는다', effect: { readiness: 14, mental: 4 }, gamble: { base: 0.3, ability: 'soc', per: 0.02, fail: { mental: -18, fatigue: 8 } } },
      { label: '전부 본다', effect: { readiness: 5, fatigue: 6 } },
    ],
  },
  {
    id: 'labDoor', title: '열린 연구실 문', text: '관심 있던 연구실의 문이 열려 있다. 안에서 교수님이 커피를 내린다.', from: 2,
    choices: [
      { label: '들어가 인사한다', effect: { research: 14, ai: 4 }, gamble: { base: 0.35, ability: 'lrn', per: 0.02, fail: { mental: -12 } }, then: 'labSeminar' },
      { label: '다음에 온다', effect: { mental: 4 } },
    ],
  },
  {
    id: 'speechSub', title: '발표 대타', text: '발표자가 아프다. 10분 뒤에 우리 팀 차례다.', from: 2,
    choices: [
      { label: '내가 한다', effect: { teamwork: 14, com: 1, mental: 8 }, gamble: { base: 0.3, ability: 'com', per: 0.025, fail: { teamwork: 4, mental: -20 } } },
      { label: '순서를 미룬다', effect: { mental: -5 } },
    ],
  },
  {
    id: 'portfolio', title: '현직자의 첨삭', text: '졸업한 선배가 포트폴리오를 봐 주겠다고 한다. 말이 아주 매섭다고 소문난 선배다.', from: 4,
    choices: [
      { label: '전부 보여 준다', effect: { project: 16, network: 6 }, gamble: { base: 0.35, ability: 'cre', per: 0.02, fail: { project: 5, mental: -20 } } },
      { label: '잘된 것만 보인다', effect: { project: 5, mental: 3 } },
    ],
  },
  // 앞의 선택에서 이어지는 카드 (D159)
  {
    id: 'ghostReturn', title: '잠수했던 팀원', text: '지난번에 사라졌던 팀원이 커피를 들고 찾아왔다. "이번엔 진짜 할게."', chain: true,
    choices: [
      { label: '다시 믿어 본다', effect: { teamwork: 20, network: 8, mental: 10 }, gamble: { base: 0.4, ability: 'soc', per: 0.02, fail: { fatigue: 18, mental: -12 } } },
      { label: '커피만 받는다', effect: { mental: 6, fatigue: -5 } },
    ],
  },
  {
    id: 'labSeminar', title: '연구실 세미나 초대', text: '인사했던 교수님이 세미나에 오라고 메일을 보냈다.', chain: true,
    choices: [{ label: '발표까지 맡는다', effect: { ap: -2, research: 24, lrn: 1 }, short: { research: 8 } }, { label: '듣고만 온다', effect: { research: 10 } }],
  },
  {
    id: 'juniorReturn', title: '후배의 보답', text: '포인터를 알려 준 후배가 성적표를 들고 왔다. A0다.', chain: true,
    choices: [{ label: '밥을 얻어먹는다', effect: { mental: 14, money: 10, network: 6 } }, { label: '스터디를 만든다', effect: { teamwork: 10, readiness: 8 } }],
  },
  {
    id: 'prMerged', title: '합쳐진 코드', text: '지난 학기에 보낸 수정이 라이브러리에 합쳐졌다. 관리자가 다음 이슈도 맡겠냐고 묻는다.', chain: true,
    choices: [{ label: '더 큰 이슈를 맡는다', effect: { coding: 16, infra: 10, fatigue: 15 } }, { label: '이력서에 적는다', effect: { coding: 6, project: 6, mental: 8 } }],
  },
];
