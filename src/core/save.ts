// docs/04 §10: <버전>.<체크섬>.<base64url(JSON)>. JSON은 ASCII뿐이라 btoa로 충분하다.
import { COURSES } from '../data/courses';
import { CLUBS } from '../data/balance';
import { ABILITIES, drawVacation, EXPS, JOBS, MODES, VACATIONS } from './game';
import type { CentralClubId, ClubId, DeptClubId, GameState, OfferId, Phase } from './types';

const VERSION = 2; // 2: 성별(gn), 방학 후보(vc)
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
    cu: s.courses.map((p) => [p.course, p.readiness, p.prep, p.assignment, p.midterm, p.final]),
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
    ap: int(d.ap, 0, 11),
    usedCaffeine: flag(d.cf),
    assignmentDone: done ? MODES[done - 1] : null,
    offer: offer < 0 ? null : OFFERS[offer],
    vacationCards: list(d.vc, 0, VACATIONS.length).map((c) => VACATIONS[int(c, 0, VACATIONS.length - 1)]),
    cheatsheets: list(d.cs, 0, 12).map(course),
    courses: list(d.cu, 0, 12).map((row) => {
      const [c, readiness, prep, assignment, midterm, final] = list(row, 6);
      return {
        course: course(c),
        readiness: score(readiness),
        prep: num(prep, 0, 100),
        assignment: score(assignment),
        midterm: score(midterm),
        final: score(final),
      };
    }),
    history: list(d.hs, 0, 100).map((row) => {
      const [c, value, retake] = list(row, 3);
      return { course: course(c), score: score(value), retake: flag(retake) };
    }),
  };
}

/** 버전 1에는 성별과 방학 후보가 없다. 방학 중이던 저장은 후보를 지금 뽑는다. */
function fromVersion1(d: Record<string, unknown>): GameState {
  const state = read({ ...d, gn: 0, vc: [] });
  if (state.phase === 'vacation') drawVacation(state);
  return state;
}

export function decodeSave(raw: string): DecodeResult {
  const match = /^(\d+)\.([0-9a-f]{8})\.([A-Za-z0-9_-]+)$/.exec(raw);
  if (!match) return { ok: false, reason: 'format' };
  const [, version, sum, body] = match;
  if (checksum(`${SALT}${version}.${body}`) !== sum) return { ok: false, reason: 'checksum' };
  if (version !== '1' && version !== String(VERSION)) return { ok: false, reason: 'version' };
  try {
    const data = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
    return { ok: true, state: version === '1' ? fromVersion1(data) : read(data) };
  } catch {
    return { ok: false, reason: 'format' };
  }
}
