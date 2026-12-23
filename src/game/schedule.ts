// 전체 일정표의 내용(D75). 일정 자체는 D4·D12·D14.
import type { GameState, Phase } from '../core/types';
import { semesterName } from './names';

const SEMESTERS = 8;
/** 학기 말·초의 주요 일정. [semester index, 문구] */
const MILESTONES: [number, string][] = [
  [3, '2-2 끝: 세부전공 선택'],
  [4, '3-1부터: 인턴·학부연구생'],
  [5, '3-2 시작: 취업 준비를 시작하면 4-1 뒤에 상반기 공채'],
  [6, '4-1 시작: 진로 선언(취업/대학원)'],
  [7, '4-2 끝: 졸업 판정(130학점)'],
];

/** 이번 학기의 단계. 1-1은 시작 화면이 없고 중간고사 뒤에 동아리 박람회가 있다. */
function steps(semester: number): [Phase, string][] {
  return [
    ...(semester === 0 ? [] : [['semesterStart', '동아리'], ['register', '수강신청']] as [Phase, string][]),
    ['turn1', '행동 턴 1~2'],
    semester === 0 ? ['clubFair', '중간고사·동아리 박람회'] : ['midterm', '중간고사'],
    ['turn2', '행동 턴 3~4'],
    ['final', '기말고사'],
    ['grades', '성적'],
    ...(semester === 7 ? [] : [['vacation', '방학']] as [Phase, string][]),
  ];
}

export interface Schedule {
  semesters: { name: string; status: 'done' | 'now' | 'later' }[];
  remaining: string; // 이번 학기의 남은 단계
  upcoming: string[];
  turnsLeft: number; // 시험마다 두 턴(D140). 지금 턴을 포함해 남은 행동 턴
}

export function schedule(state: Pick<GameState, 'semester' | 'phase' | 'half'>): Schedule {
  const { semester, phase } = state;
  const list = steps(semester);
  const at = Math.max(0, list.findIndex(([p]) => p === phase));
  const acting = phase === 'turn1' || phase === 'turn2';
  const used = list.slice(0, at).filter(([p]) => p === 'turn1' || p === 'turn2').length * 2 + (acting ? state.half - 1 : 0);
  return {
    semesters: Array.from({ length: SEMESTERS }, (_, i) => ({
      name: semesterName(i),
      status: i < semester ? 'done' : i === semester ? 'now' : 'later',
    })),
    remaining: list.slice(at).map(([, name]) => name).join(' → '),
    upcoming: MILESTONES.filter(([i]) => i >= semester).map(([, text]) => text),
    turnsLeft: (SEMESTERS - semester) * 4 - used,
  };
}
