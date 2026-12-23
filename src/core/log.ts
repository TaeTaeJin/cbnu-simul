// 선택 기록(D91). 한 건은 종류 글자 하나와, 대상이 있으면 대상 글자 하나다.
import { CLUBS, VACATION, WORK } from '../data/balance';
import { COURSES } from '../data/courses';
import { EVENTS } from '../data/events';
import type {
  Action, AssignmentMode, Choice, ClubId, GameEvent, GameState, JobId, LogSlot, Place, RetiredItemId, ShopItemId, VacationId, WorkId,
} from './types';

const SLOTS: LogSlot[] = ['turn1', 'turn2', 'vacation'];
// 아래 목록은 번호로 저장한다. 뒤에만 추가한다.
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/'; // P/NP 과목은 공부할 수 없어 64개를 넘는 과목은 나오지 않는다
const JOB_IDS: JobId[] = ['fe', 'be', 'devops', 'sys', 'emb', 'ai', 'cloud'];
const CLUB_IDS = Object.keys(CLUBS) as ClubId[];
const WORK_IDS = Object.keys(WORK) as WorkId[];
const MODE_IDS: AssignmentMode[] = ['direct', 'assist', 'delegate'];
const SHOP_IDS: (ShopItemId | RetiredItemId)[] = ['meal', 'book', 'lecture', 'energyBar', 'earplugs', 'summary', 'credit', 'arduino', 'homelab', 'laptop'];
const VACATION_IDS = Object.keys(VACATION) as VacationId[];

interface Kind {
  targets?: number; // 대상의 가짓수
  make: (i: number) => Choice;
}
const study = (place: Place): Kind => ({ targets: COURSES.length, make: (course) => ({ type: 'focusStudy', course, place }) });
const job = (type: 'devStudy' | 'project' | 'teamProject'): Kind =>
  ({ targets: JOB_IDS.length, make: (i) => ({ type, job: JOB_IDS[i] }) });
const review: Kind = { targets: COURSES.length, make: (course) => ({ type: 'review', course }) };
const plain = (type: 'exercise' | 'leisure' | 'rest' | 'caffeine'): Kind => ({ make: () => ({ type }) });

const KINDS: Record<string, Kind> = {
  f: study('library'),
  F: study('clubRoom'),
  q: review,
  a: { make: () => ({ type: 'studyAll', place: 'library' }) },
  A: { make: () => ({ type: 'studyAll', place: 'clubRoom' }) },
  d: job('devStudy'),
  p: job('project'),
  t: job('teamProject'),
  c: { targets: CLUB_IDS.length, make: (i) => ({ type: 'clubActivity', club: CLUB_IDS[i] }) },
  e: plain('exercise'),
  w: { targets: WORK_IDS.length, make: (i) => ({ type: 'work', work: WORK_IDS[i] }) },
  l: plain('leisure'),
  r: plain('rest'),
  k: plain('caffeine'),
  s: { targets: MODE_IDS.length, make: (i) => ({ type: 'assignment', mode: MODE_IDS[i] }) },
  b: {
    targets: SHOP_IDS.length,
    make: (i) => ({ type: 'buy', item: SHOP_IDS[i] as Exclude<ShopItemId, 'lecture'> | RetiredItemId }),
  },
  L: { targets: JOB_IDS.length, make: (i) => ({ type: 'buy', item: 'lecture', job: JOB_IDS[i] }) },
  T: { targets: JOB_IDS.length, make: (i) => ({ type: 'acceptOffer', job: JOB_IDS[i] }) },
  G: { targets: COURSES.length, make: (course) => ({ type: 'acceptOffer', course }) },
  // 크게 벌인 제안(D159): 직군은 S 성공·X 실패, 과목은 Y 성공·Z 실패. 이벤트는 x 첫째·y 둘째 선택지
  S: { targets: JOB_IDS.length, make: (i) => ({ type: 'boldOffer', job: JOB_IDS[i], success: true }) },
  X: { targets: JOB_IDS.length, make: (i) => ({ type: 'boldOffer', job: JOB_IDS[i], success: false }) },
  Y: { targets: COURSES.length, make: (course) => ({ type: 'boldOffer', course, success: true }) },
  Z: { targets: COURSES.length, make: (course) => ({ type: 'boldOffer', course, success: false }) },
  x: { targets: EVENTS.length, make: (i) => ({ type: 'event', event: EVENTS[i].id, choice: 0 }) },
  y: { targets: EVENTS.length, make: (i) => ({ type: 'event', event: EVENTS[i].id, choice: 1 }) },
  v: { targets: VACATION_IDS.length, make: (i) => ({ type: 'vacation', card: VACATION_IDS[i] }) },
};

/** 기록하지 않는 행동이면 null. s는 행동하기 전 상태다. */
function encode(s: GameState, a: Action, events: GameEvent[]): string | null {
  const at = <T>(kind: string, list: T[], value: T) => kind + DIGITS[list.indexOf(value)];
  switch (a.type) {
    case 'focusStudy': return (a.place === 'library' ? 'f' : 'F') + DIGITS[a.course];
    case 'studyAll': return a.place === 'library' ? 'a' : 'A';
    case 'review': return 'q' + DIGITS[a.course];
    case 'devStudy': return at('d', JOB_IDS, a.job);
    case 'project': return at('p', JOB_IDS, a.job);
    case 'teamProject': return at('t', JOB_IDS, a.job);
    case 'clubActivity': return at('c', CLUB_IDS, s.clubs[a.slot]!);
    case 'exercise': return 'e';
    case 'work': return at('w', WORK_IDS, a.work);
    case 'leisure': return 'l';
    case 'rest': return 'r';
    case 'caffeine': return 'k';
    case 'assignment': return at('s', MODE_IDS, a.mode);
    case 'buy': return a.item === 'lecture' ? at('L', JOB_IDS, a.job) : at('b', SHOP_IDS, a.item);
    case 'acceptOffer': {
      const bold = events.find((e) => e.type === 'bold');
      if (bold) return 'job' in a ? at(bold.success ? 'S' : 'X', JOB_IDS, a.job) : (bold.success ? 'Y' : 'Z') + DIGITS[a.course];
      return 'job' in a ? at('T', JOB_IDS, a.job) : 'G' + DIGITS[a.course];
    }
    case 'event': return (a.choice ? 'y' : 'x') + DIGITS[EVENTS.findIndex((e) => e.id === s.event)];
    case 'vacation': return at('v', VACATION_IDS, a.card);
    default: return null;
  }
}

/** before 상태에서 한 행동을 next.log에 덧붙인다. 행동 턴과 방학의 선택만 남는다. */
export function record(before: GameState, next: GameState, action: Action, events: GameEvent[]) {
  const slot = SLOTS.indexOf(before.phase as LogSlot);
  const code = slot < 0 ? null : encode(before, action, events);
  if (code === null) return;
  const index = before.semester * SLOTS.length + slot;
  while (next.log.length <= index) next.log.push('');
  next.log[index] += code;
  if (before.phase !== 'vacation') next.thisTurn += code;
}

/** 한 칸의 기록을 푼다. 형식이 틀리면 던진다. */
export function parseChoices(codes: string): Choice[] {
  const choices: Choice[] = [];
  for (let i = 0; i < codes.length; i++) {
    if (!Object.hasOwn(KINDS, codes[i])) throw new Error('bad log');
    const kind = KINDS[codes[i]];
    let target = 0;
    if (kind.targets !== undefined) {
      target = DIGITS.indexOf(codes[++i] ?? ' ');
      if (target < 0 || target >= kind.targets) throw new Error('bad log');
    }
    choices.push(kind.make(target));
  }
  return choices;
}

/** 지금까지의 선택을 시간 순서로. 아무것도 고르지 않은 턴은 빠진다(D91). */
export const choiceLog = (s: GameState): { semester: number; slot: LogSlot; choices: Choice[] }[] =>
  s.log.flatMap((codes, index) => (codes
    ? [{ semester: Math.floor(index / SLOTS.length), slot: SLOTS[index % SLOTS.length], choices: parseChoices(codes) }]
    : []));
