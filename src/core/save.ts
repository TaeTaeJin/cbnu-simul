// docs/04 §10: <버전>.<체크섬>.<base64url(JSON)>. JSON은 ASCII뿐이라 btoa로 충분하다.
import { EVENTS } from '../data/events';
import { COURSES } from '../data/courses';
import { ACTIVITIES } from '../data/activities';
import { ENDINGS } from '../data/endings';
import { LABS, SIZES } from '../data/final';
import { ABILITY, CLUBS, EXP_MAX, RETIRED_ITEMS, TAG_MAX } from '../data/balance';
import { METHODS } from '../data/methods';
import { parseChoices } from './log';
import { ABILITIES, drawVacation, EXPS, ITEMS, JOBS, MODES, TRAIT_IDS, startBattle, startFinal, VACATIONS } from './game';
import type {
  ActivityId, CareerId, CompanySize, EndingId, FinalRun, LabId, MethodId, TrackId, CentralClubId, ClubId, DeptClubId, GameState, OfferId, Phase } from './types';

const VERSION = 10; // 2: 성별(gn), 방학 후보(vc). 3: 소지품(iv), 이번 턴 구매(bt), 백지 제출(cu의 7번째). 4: 고른 방학 카드(vp), 선택 기록(lg). 5: 모의시험(md). 6: M4(tr, cr, sc, bn, mt, mc, pt, ac, af, fl, en, cu의 8번째). 7: M5(fr, dg). 8: 랜덤 이벤트(ev, se). 9: M6(hf, jp, fr의 8번째, 태그 7개, 장비 iv, bt의 3번째). 10: M7(ti, tt, lt, fo, dn)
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
    hf: s.half,
    ab: ABILITIES.map((id) => s.abilities[id]),
    ex: EXPS.map((id) => s.exp[id]),
    tg: JOBS.map((id) => s.jobTags[id]),
    jt: JOBS.indexOf(s.jobTrait),
    gn: s.gender === 'f' ? 1 : 0,
    vc: s.vacationCards.map((c) => VACATIONS.indexOf(c)),
    vp: s.vacationPicked.map((c) => VACATIONS.indexOf(c)),
    lg: s.log,
    md: Number(s.mockDone),
    tr: s.track ? TRACKS.indexOf(s.track) : -1,
    cr: s.career ? CAREERS.indexOf(s.career) : -1,
    sc: s.seasonalCredits,
    bn: s.burnout,
    mt: s.methods.map((id) => METHOD_IDS.indexOf(id)),
    mc: s.methodCards.map((id) => METHOD_IDS.indexOf(id)),
    pt: s.postings.map((id) => ACTIVITY_IDS.indexOf(id)),
    ac: s.activities.map((a) => [ACTIVITY_IDS.indexOf(a.id), a.turns, Number(a.buddy === true)]),
    af: s.failed.map((id) => ACTIVITY_IDS.indexOf(id)),
    fl: [s.hackathonWon, s.labContact].map(Number),
    en: s.ending ? ENDING_IDS.indexOf(s.ending) : -1,
    fr: s.finalRun ? [
      STEPS.indexOf(s.finalRun.step), s.finalRun.job ? JOBS.indexOf(s.finalRun.job) : -1,
      s.finalRun.size ? SIZE_IDS.indexOf(s.finalRun.size) : -1, s.finalRun.lab ? LAB_IDS.indexOf(s.finalRun.lab) : -1,
      s.finalRun.round, s.finalRun.scores, Number(s.finalRun.retried), Number(s.finalRun.spring),
    ] : 0,
    jp: Number(s.jobPrep),
    dg: s.delegated,
    ev: s.event ? EVENT_IDS.indexOf(s.event) : -1,
    se: s.seenEvents.map((id) => EVENT_IDS.indexOf(id)),
    ti: TRAIT_IDS.indexOf(s.trait),
    tt: s.thisTurn,
    lt: s.lastTurn,
    fo: s.follow.map((f) => [EVENT_IDS.indexOf(f.event), f.semester]),
    dn: s.done.map((x) => [x.semester, ACTIVITY_IDS.indexOf(x.activity), Number(x.success)]),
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
    bt: [s.bought.meal, s.bought.lecture, s.bought.credit].map(Number),
    cu: s.courses.map((p) => [p.course, p.readiness, p.prep, p.assignment, p.midterm, p.final, Number(p.blank), Number(p.retake)]),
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
const pick = <T>(all: T[], x: unknown): T => all[int(x, 0, all.length - 1)];
const optional = <T>(all: T[], x: unknown): T | null => (int(x, -1, all.length - 1) < 0 ? null : all[x as number]);
const vacation = (x: unknown) => VACATIONS[int(x, 0, VACATIONS.length - 1)];
const flag = (x: unknown) => int(x, 0, 1) === 1;
const score = (x: unknown) => (x === null ? null : num(x, 0, 100));
/** 선택 기록 한 칸 */
const choices = (x: unknown): string => {
  check(typeof x === 'string');
  parseChoices(x);
  return x;
};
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
  const [meal, lecture, credit] = list(d.bt, 3);
  return {
    seed: int(d.sd, 0, 0xffffffff),
    rng: int(d.rs, 0, 0xffffffff),
    semester: int(d.sm, 0, 7),
    phase: PHASES[int(d.st, 0, PHASES.length - 1)],
    half: int(d.hf, 1, 2) as 1 | 2,
    abilities: record(ABILITIES, d.ab, (v) => int(v, 0, ABILITY.max)),
    exp: record(EXPS, d.ex, (v) => num(v, 0, EXP_MAX)),
    jobTags: record(JOBS, d.tg, (v) => num(v, 0, TAG_MAX)),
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
    ap: int(d.ap, 0, 22), // 11 + 컨디션 1 + 올빼미 1 + 밤샘 계열 2 + 카페인 2 + 이벤트 카드
    usedCaffeine: flag(d.cf),
    assignmentDone: done ? MODES[done - 1] : null,
    offer: offer < 0 ? null : OFFERS[offer],
    vacationCards: list(d.vc, 0, VACATIONS.length).map(vacation),
    vacationPicked: list(d.vp, 0, 2).map(vacation),
    log: list(d.lg, 0, 24).map(choices),
    cheatsheets: list(d.cs, 0, 12).map(course),
    courses: list(d.cu, 0, 12).map((row) => {
      const [c, readiness, prep, assignment, midterm, final, blank, retake] = list(row, 8);
      return {
        course: course(c),
        readiness: score(readiness),
        prep: num(prep, 0, 100),
        assignment: score(assignment),
        midterm: score(midterm),
        final: score(final),
        blank: flag(blank),
        retake: flag(retake),
      };
    }),
    items: list(d.iv, 0, ITEMS.length).map((i) => ITEMS[int(i, 0, ITEMS.length - 1)]),
    bought: { meal: flag(meal), lecture: flag(lecture), credit: flag(credit) },
    battle: null,
    mockDone: flag(d.md),
    track: optional(TRACKS, d.tr),
    career: optional(CAREERS, d.cr),
    seasonalCredits: int(d.sc, 0, 200),
    burnout: int(d.bn, 0, 8),
    methods: list(d.mt, 0, METHOD_IDS.length).map((v) => pick(METHOD_IDS, v)),
    methodCards: list(d.mc, 0, 3).map((v) => pick(METHOD_IDS, v)),
    postings: list(d.pt, 0, 2).map((v) => pick(ACTIVITY_IDS, v)),
    activities: list(d.ac, 0, ACTIVITY_IDS.length).map((row) => {
      const [id, turns, buddy] = list(row, 3);
      return { id: pick(ACTIVITY_IDS, id), turns: int(turns, 0, 4), ...(flag(buddy) ? { buddy: true as const } : {}) };
    }),
    failed: list(d.af, 0, ACTIVITY_IDS.length).map((v) => pick(ACTIVITY_IDS, v)),
    hackathonWon: flag(list(d.fl, 2)[0]),
    labContact: flag(list(d.fl, 2)[1]),
    ending: optional(ENDING_IDS, d.en),
    jobPrep: flag(d.jp),
    finalRun: d.fr === 0 ? null : finalRun(d.fr),
    delegated: int(d.dg, 0, 100),
    history: list(d.hs, 0, 100).map((row) => {
      const [c, value, retake] = list(row, 3);
      return { course: course(c), score: score(value), retake: flag(retake) };
    }),
    event: optional(EVENT_IDS, d.ev),
    seenEvents: list(d.se, 0, EVENT_IDS.length).map((v) => pick(EVENT_IDS, v)),
    trait: pick(TRAIT_IDS, d.ti),
    thisTurn: choices(d.tt),
    lastTurn: choices(d.lt),
    follow: list(d.fo, 0, EVENT_IDS.length).map((row) => {
      const [id, semester] = list(row, 2);
      return { event: pick(EVENT_IDS, id), semester: int(semester, 0, 8) };
    }),
    done: list(d.dn, 0, 64).map((row) => {
      const [semester, id, success] = list(row, 3);
      return { semester: int(semester, 0, 7), activity: pick(ACTIVITY_IDS, id), success: flag(success) };
    }),
  };
}

const TRACKS: TrackId[] = ['ai', 'sw'];
const CAREERS: CareerId[] = ['job', 'grad'];
const METHOD_IDS = Object.keys(METHODS) as MethodId[];
const ACTIVITY_IDS = Object.keys(ACTIVITIES) as ActivityId[];
const ENDING_IDS = ENDINGS.map((e) => e.id);
const EVENT_IDS = EVENTS.map((e) => e.id);
const STEPS: FinalRun['step'][] = ['offer', 'apply', 'papers', 'ready', 'battle', 'hired', 'missed'];
const SIZE_IDS = Object.keys(SIZES) as CompanySize[];
const LAB_IDS = Object.keys(LABS) as LabId[];

function finalRun(x: unknown): FinalRun {
  const [step, job, size, lab, round, scores, retried, spring] = list(x, 8);
  return {
    step: pick(STEPS, step),
    job: optional(JOBS, job),
    size: optional(SIZE_IDS, size),
    lab: optional(LAB_IDS, lab),
    round: int(round, 0, 3),
    scores: list(scores, 0, 3).map((v) => num(v, 0, 100)),
    retried: flag(retried),
    spring: flag(spring),
  };
}

/** 옛 버전의 JSON을 지금 형식으로 채운다. 1: 성별·방학 후보 없음, 2: 소지품·백지 제출 없음, 3: 고른 방학 카드·선택 기록 없음, 4: 모의시험 없음. */
function migrate(version: number, d: Record<string, unknown>): Record<string, unknown> {
  if (version >= 10) return d;
  // 9 → 10 (D162). 특성 없이 시작한 판이고, 지난 턴의 기록은 다음 턴부터 쌓인다
  return { ...(version === 9 ? d : toM6(older(version, d))), ti: 0, tt: '', lt: '', fo: [], dn: [] };
}

/**
 * 8 → 9 (D151). 시험 전 턴이 두 번이 되기 전의 턴이라 둘째 턴으로 보고, 없앤 소지품은 산 값을 돌려준다.
 * 형식이 틀린 값은 그대로 두어 read가 거부하게 한다.
 */
function toM6(d: Record<string, unknown>): Record<string, unknown> {
  const items = Array.isArray(d.iv) ? d.iv : [];
  const old = Object.values(RETIRED_ITEMS); // 옛 번호: 0 서적, 1~3 없앤 소지품
  const refund = items.reduce((sum: number, i) => sum + (old[(i as number) - 1]?.price ?? 0), 0);
  return {
    ...d,
    hf: 2,
    jp: 0,
    fr: Array.isArray(d.fr) ? [...d.fr, 0] : d.fr,
    tg: Array.isArray(d.tg) ? [...d.tg, 0] : d.tg,
    iv: Array.isArray(d.iv) ? items.filter((i) => i === 0 || !old[(i as number) - 1]) : d.iv,
    bt: Array.isArray(d.bt) ? [...d.bt, 0] : d.bt,
    gd: typeof d.gd === 'number' ? Math.min(1_000_000, d.gd + refund) : d.gd,
  };
}

function older(version: number, d: Record<string, unknown>): Record<string, unknown> {
  const v2 = version === 1 ? { ...d, gn: 0, vc: [] } : d;
  const m5 = { fr: 0, dg: 0 };
  if (version === 8) return v2;
  Object.assign(v2, { ev: -1, se: [] });
  if (version === 7) return v2;
  const widen = (rows: unknown, ...values: number[]) =>
    (Array.isArray(rows) ? rows.map((row) => (Array.isArray(row) ? [...row, ...values] : row)) : rows);
  if (version === 6) return { ...v2, ...m5, ac: widen(v2.ac, 0) };
  // 6에서 늘어난 값. 수강 행의 재수강 표시는 아래에서 붙인다
  const m4 = { tr: -1, cr: -1, sc: 0, bn: 0, mt: [], mc: [], pt: [], ac: [], af: [], fl: [0, 0], en: -1 };
  Object.assign(v2, m5);
  if (version === 5) return { ...v2, ...m4, cu: widen(v2.cu, 0) };
  if (version === 4) return { ...v2, ...m4, md: 0, cu: widen(v2.cu, 0) };
  const v4: Record<string, unknown> = { ...v2, ...m4, vp: [], lg: [], md: 0 };
  if (version === 3) return { ...v4, cu: widen(v4.cu, 0) };
  return { ...v4, cu: widen(v4.cu, 0, 0), iv: [], bt: [0, 0] };
}

function load(version: number, data: Record<string, unknown>): GameState {
  const state = read(migrate(version, data));
  // M4에서 전형 직전까지 간 판
  if (state.phase === 'finalBoss' && !state.finalRun) startFinal(state);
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
  if (!['1', '2', '3', '4', '5', '6', '7', '8', '9', String(VERSION)].includes(version)) return { ok: false, reason: 'version' };
  try {
    const data = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
    return { ok: true, state: load(Number(version), data) };
  } catch {
    return { ok: false, reason: 'format' };
  }
}
