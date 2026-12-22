// docs/04 §10: <버전>.<체크섬>.<base64url(JSON)>. JSON은 ASCII뿐이라 btoa로 충분하다.
import { COURSES } from '../data/courses';
import { CLUBS } from '../data/balance';
import { parseChoices } from './log';
import { ABILITIES, drawVacation, EXPS, ITEMS, JOBS, MODES, startBattle, VACATIONS } from './game';
import type { CentralClubId, ClubId, DeptClubId, GameState, OfferId, Phase } from './types';

const VERSION = 5; // 2: 성별(gn), 방학 후보(vc). 3: 소지품(iv), 이번 턴 구매(bt), 백지 제출(cu의 7번째). 4: 고른 방학 카드(vp), 선택 기록(lg). 5: 모의시험(md)
const SALT = 'cbnu-simul';
// 아래 배열은 번호로 저장한다. 뒤에만 추가한다.
const PHASES: Phase[] = [
  'create', 'semesterStart', 'register', 'turn1', 'clubFair', 'midterm', 'turn2', 'final', 'grades', 'vacation',
  'seasonal', 'finalBoss', 'ending',
];
const CLUB_IDS = Object.keys(CLUBS) as ClubId[];
const OFFERS: OfferId[] = ['teamProject', 'groupStudy'];

export type DecodeResult = { ok: true; state: GameState } | { ok: false; reason: 'format' | 'checksum' | 'version' };

/** FNV-1a 32비트. 손으로 고친 값을 거르는 용도다. */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function encodeSave(s: GameState): string {
  const data = {
    sd: s.seed,
    rs: s.rng,
    sm: s.semester,
    st: PHASES.indexOf(s.phase),
    ab: ABILITIES.map((id) => s.abilities[id]),
    ex: EXPS.map((id) => s.exp[id]),
    tg: JOBS.map((id) => s.jobTags[id]),
    jt: JOBS.indexOf(s.jobTrait),
    gn: s.gender === 'f' ? 1 : 0,
    vc: s.vacationCards.map((c) => VACATIONS.indexOf(c)),
    vp: s.vacationPicked.map((c) => VACATIONS.indexOf(c)),
    lg: s.log,
    md: Number(s.mockDone),
    ps: s.personality === 'intro' ? 1 : 0,
    cb: [s.clubs.dept, s.clubs.central].map((c) => (c ? CLUB_IDS.indexOf(c) : -1)),
    cd: [s.clubDone.dept, s.clubDone.central].map(Number),
    ca: Number(s.clubActive),
    cn: s.clubSemesters,
    ft: s.fatigue,
    mn: s.mental,
    gd: s.money,
    mh: Number(s.menhera),
    ap: s.ap,
    cf: Number(s.usedCaffeine),
    ad: s.assignmentDone ? MODES.indexOf(s.assignmentDone) + 1 : 0,
    of: s.offer ? OFFERS.indexOf(s.offer) : -1,
    cs: s.cheatsheets,
    iv: s.items.map((item) => ITEMS.indexOf(item)),
    bt: [s.bought.meal, s.bought.lecture].map(Number),
    cu: s.courses.map((p) => [p.course, p.readiness, p.prep, p.assignment, p.midterm, p.final, Number(p.blank)]),
    hs: s.history.map((h) => [h.course, h.score, Number(h.retake)]),
  };
  const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${VERSION}.${checksum(`${SALT}${VERSION}.${body}`)}.${body}`;
}

function check(ok: boolean): asserts ok {
  if (!ok) throw new Error('bad save');
}
const num = (x: unknown, min: number, max: number): number => {
  check(typeof x === 'number' && x >= min && x <= max);
  return x;
};
const int = (x: unknown, min: number, max: number): number => {
  check(Number.isInteger(x));
  return num(x, min, max);
};
const list = (x: unknown, min: number, max = min): unknown[] => {
  check(Array.isArray(x) && x.length >= min && x.length <= max);
  return x;
};
const vacation = (x: unknown) => VACATIONS[int(x, 0, VACATIONS.length - 1)];
const flag = (x: unknown) => int(x, 0, 1) === 1;
const score = (x: unknown) => (x === null ? null : num(x, 0, 100));
const course = (x: unknown) => int(x, 0, COURSES.length - 1);
const record = <K extends string>(keys: K[], x: unknown, read: (v: unknown) => number) => {
  const values = list(x, keys.length);
  return Object.fromEntries(keys.map((k, i) => [k, read(values[i])])) as Record<K, number>;
};

function club<T extends ClubId>(x: unknown, slot: 'dept' | 'central'): T | null {
  const i = int(x, -1, CLUB_IDS.length - 1);
  if (i < 0) return null;
  check(CLUBS[CLUB_IDS[i]].slot === slot);
  return CLUB_IDS[i] as T;
}

/** 바깥에서 온 값이라 하나라도 형식·범위가 틀리면 거부한다. */
function read(d: Record<string, unknown>): GameState {
  const [dept, central] = list(d.cb, 2);
  const [deptDone, centralDone] = list(d.cd, 2);
  const offer = int(d.of, -1, OFFERS.length - 1);
  const done = int(d.ad, 0, MODES.length);
  const [meal, lecture] = list(d.bt, 2);
  return {
    seed: int(d.sd, 0, 0xffffffff),
    rng: int(d.rs, 0, 0xffffffff),
    semester: int(d.sm, 0, 7),
    phase: PHASES[int(d.st, 0, PHASES.length - 1)],
    abilities: record(ABILITIES, d.ab, (v) => int(v, 0, 20)),
    exp: record(EXPS, d.ex, (v) => num(v, 0, 100)),
    jobTags: record(JOBS, d.tg, (v) => num(v, 0, 100)),
    jobTrait: JOBS[int(d.jt, 0, JOBS.length - 1)],
    gender: flag(d.gn) ? 'f' : 'm',
    personality: flag(d.ps) ? 'intro' : 'extro',
    clubs: { dept: club<DeptClubId>(dept, 'dept'), central: club<CentralClubId>(central, 'central') },
    clubDone: { dept: flag(deptDone), central: flag(centralDone) },
    clubActive: flag(d.ca),
    clubSemesters: int(d.cn, 0, 8),
    fatigue: num(d.ft, 0, 100),
    mental: num(d.mn, 0, 100),
    money: int(d.gd, 0, 1_000_000),
    menhera: flag(d.mh),
    ap: int(d.ap, 0, 14), // 11 + 컨디션 1 + 카페인 2
    usedCaffeine: flag(d.cf),
    assignmentDone: done ? MODES[done - 1] : null,
    offer: offer < 0 ? null : OFFERS[offer],
    vacationCards: list(d.vc, 0, VACATIONS.length).map(vacation),
    vacationPicked: list(d.vp, 0, 2).map(vacation),
    log: list(d.lg, 0, 24).map((codes) => {
      check(typeof codes === 'string');
      parseChoices(codes);
      return codes;
    }),
    cheatsheets: list(d.cs, 0, 12).map(course),
    courses: list(d.cu, 0, 12).map((row) => {
      const [c, readiness, prep, assignment, midterm, final, blank] = list(row, 7);
      return {
        course: course(c),
        readiness: score(readiness),
        prep: num(prep, 0, 100),
        assignment: score(assignment),
        midterm: score(midterm),
        final: score(final),
        blank: flag(blank),
      };
    }),
    items: list(d.iv, 0, ITEMS.length).map((i) => ITEMS[int(i, 0, ITEMS.length - 1)]),
    bought: { meal: flag(meal), lecture: flag(lecture) },
    battle: null,
    mockDone: flag(d.md),
    history: list(d.hs, 0, 100).map((row) => {
      const [c, value, retake] = list(row, 3);
      return { course: course(c), score: score(value), retake: flag(retake) };
    }),
  };
}

/** 옛 버전의 JSON을 지금 형식으로 채운다. 1: 성별·방학 후보 없음, 2: 소지품·백지 제출 없음, 3: 고른 방학 카드·선택 기록 없음, 4: 모의시험 없음. */
function migrate(version: number, d: Record<string, unknown>): Record<string, unknown> {
  const v2 = version === 1 ? { ...d, gn: 0, vc: [] } : d;
  if (version >= 5) return v2;
  if (version === 4) return { ...v2, md: 0 };
  const v4: Record<string, unknown> = { ...v2, vp: [], lg: [], md: 0 };
  if (version === 3) return v4;
  const cu = Array.isArray(v4.cu) ? v4.cu.map((row) => (Array.isArray(row) ? [...row, 0] : row)) : v4.cu;
  return { ...v4, cu, iv: [], bt: [0, 0] };
}

function load(version: number, data: Record<string, unknown>): GameState {
  const state = read(migrate(version, data));
  // 버전 1의 방학 중 저장은 후보를 지금 뽑는다
  if (version === 1 && state.phase === 'vacation') drawVacation(state);
  startBattle(state); // 보스전은 저장하지 않고 다시 만든다
  return state;
}

export function decodeSave(raw: string): DecodeResult {
  const match = /^(\d+)\.([0-9a-f]{8})\.([A-Za-z0-9_-]+)$/.exec(raw);
  if (!match) return { ok: false, reason: 'format' };
  const [, version, sum, body] = match;
  if (checksum(`${SALT}${version}.${body}`) !== sum) return { ok: false, reason: 'checksum' };
  if (!['1', '2', '3', '4', String(VERSION)].includes(version)) return { ok: false, reason: 'version' };
  try {
    const data = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
    return { ok: true, state: load(Number(version), data) };
  } catch {
    return { ok: false, reason: 'format' };
  }
}
