// 랜덤 이벤트 카드 (D11, D131). 저장이 배열 번호를 쓰므로 뒤에만 추가한다.
import type { EventDef } from '../core/types';

/** 행동 턴이 시작될 때 카드가 뜰 확률. 1-1은 없다 */
export const EVENT_CHANCE = 0.3; // 턴이 두 배라 낮췄다 (D140)

export const EVENTS: readonly EventDef[] = [
  {
    id: 'seniorMeal', title: '선배의 밥 약속', text: '과방에서 만난 선배가 학식 말고 밖에서 먹자고 한다.',
    choices: [{ label: '따라간다', effect: { ap: -1, network: 6, mental: 5 } }, { label: '공부한다', effect: { readiness: 4 } }],
  },
  {
    id: 'laptop', title: '노트북 고장', text: '과제 마감 앞에서 노트북 화면이 깜빡인다.',
    choices: [{ label: '수리한다', effect: { money: -20 } }, { label: '실습실에서 버틴다', effect: { ap: -1, mental: -5 }, short: { mental: -10 } }],
  },
  {
    id: 'cold', title: '감기', text: '목이 붓고 머리가 무겁다.',
    choices: [{ label: '하루 쉰다', effect: { ap: -2, fatigue: -10 } }, { label: '강행한다', effect: { fatigue: 15 } }],
  },
  {
    id: 'eventStaff', title: '행사 스태프 모집', text: '학부 행사에 스태프가 모자란다는 공지가 떴다.',
    choices: [{ label: '지원한다', effect: { ap: -1, money: 20, fatigue: 8 } }, { label: '지나친다', effect: { mental: 3 } }],
  },
  {
    id: 'gameNight', title: '밤샘 게임 제안', text: '동기가 오늘 밤 한 판만 하자고 한다.',
    choices: [{ label: '한 판만', effect: { mental: 10, fatigue: 15, network: 3 } }, { label: '일찍 잔다', effect: { fatigue: -5 } }],
  },
  {
    id: 'ghostMember', title: '팀원 잠수', text: '팀 과제 마감이 코앞인데 한 명이 답이 없다.', from: 2,
    choices: [
      { label: '내가 떠안는다', effect: { project: 8, fatigue: 15, mental: -10 } },
      { label: '설득한다', effect: { ap: -1, teamwork: 8 }, check: { ability: 'com', min: 8, fail: { ap: -1, mental: -5 } } },
    ],
  },
  {
    id: 'scholarship', title: '성적 장학금', text: '지난 성적으로 장학금이 들어왔다.', gpa: 3.5,
    choices: [{ label: '생활비로 둔다', effect: { money: 40 } }, { label: '강의를 끊는다', effect: { money: 10, coding: 6 } }],
  },
  {
    id: 'serverDown', title: '서버 장애', text: '팀 프로젝트 서버가 새벽에 멈췄다.', from: 4,
    choices: [{ label: '직접 고친다', effect: { ap: -1, infra: 8 } }, { label: '팀에 넘긴다', effect: { mental: 4 } }],
  },
  {
    id: 'festival', title: '대동제', text: '개신캠퍼스에 축제 부스가 섰다.', season: 'spring',
    choices: [{ label: '즐긴다', effect: { money: -10, mental: 12, network: 4 } }, { label: '도서관에 간다', effect: { readiness: 6 } }],
  },
  {
    id: 'heatWave', title: '자취방 폭염', text: '에어컨 없이 책상 앞에 앉기 힘든 날이다.', season: 'summer',
    choices: [{ label: '카페로 간다', effect: { money: -8, readiness: 5 } }, { label: '버티며 한다', effect: { readiness: 5, fatigue: 8 } }],
  },
  {
    id: 'clubShow', title: '동아리 발표회', text: '동아리에서 발표할 사람을 찾는다.', club: true, season: 'fall',
    choices: [{ label: '발표를 맡는다', effect: { ap: -1, com: 1, fatigue: 5 } }, { label: '뒤에서 돕는다', effect: { network: 5 } }],
  },
  {
    id: 'ossIssue', title: '오픈소스 이슈', text: '쓰던 라이브러리에서 버그를 발견했다.', from: 2,
    choices: [{ label: '고쳐서 보낸다', effect: { coding: 8, fatigue: 8 } }, { label: '이슈만 남긴다', effect: { coding: 2, ai: 2 } }],
  },
  {
    id: 'juniorAsk', title: '후배의 질문', text: '후배가 포인터가 이해 안 된다며 찾아왔다.', from: 2,
    choices: [{ label: '차근차근 알려 준다', effect: { ap: -1, log: 1, network: 4 } }, { label: '자료를 보내 준다', effect: { mental: 3 } }],
  },
  {
    id: 'firstSnow', title: '첫눈', text: '창밖에 첫눈이 온다.', season: 'winter',
    choices: [{ label: '잠깐 걷는다', effect: { mental: 10, fatigue: 3 } }, { label: '책상을 지킨다', effect: { readiness: 5 } }],
  },
];
