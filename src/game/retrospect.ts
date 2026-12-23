// 4년의 회고 (D163). 요약 자료(facts)와 문장(retrospect)을 나눈다. 나중에 AI를 붙이면 자료만 보내고, 실패하면 이 문장을 보여 준다.
// 난수를 쓰지 않아 같은 판이면 늘 같은 글이 나온다.
import { choiceLog, gpa } from '../core';
import type { ActivityId, Choice, ClubId, EndingId, GameState, VacationId } from '../core/types';
import { ACTIVITIES } from '../data/activities';
import { COURSES } from '../data/courses';
import { ENDINGS } from '../data/endings';
import { TRAITS } from '../data/traits';
import { topClub, topCompanion } from './companions';
import { CLUB, VACATION_NAME, josa, semesterName, shortName } from './names';

export type Kind = 'study' | 'dev' | 'people' | 'rest' | 'work';
const KINDS: Kind[] = ['study', 'dev', 'people', 'rest', 'work'];

export interface YearFacts {
  year: number; // 1~4
  counts: Record<Kind, number>;
  gpa: number | null;
  before: number | null; // 지난 학년의 평점
  best: { course: number; score: number } | null;
  worst: { course: number; score: number } | null;
  summer: VacationId[];
  winter: VacationId[];
  activities: { activity: ActivityId; success: boolean }[];
  friend: { name: string; times: number } | null;
  club: { club: ClubId; times: number } | null;
}
export interface Turning { semester: number; weight: number; text: string }
export interface Facts {
  counts: Record<Kind, number>;
  total: number;
  delegated: number;
  assignments: number;
  years: YearFacts[];
  turnings: Turning[];
  least: Kind;
}

/** 어떤 종류의 시간이었나. 과제·카페인·구매·이벤트·방학은 세지 않는다 */
function kindOf(c: Choice): Kind | null {
  switch (c.type) {
    case 'focusStudy': case 'studyAll': case 'review': return 'study';
    case 'devStudy': case 'project': return 'dev';
    case 'teamProject': case 'clubActivity': return 'people';
    case 'acceptOffer': case 'boldOffer': return 'course' in c ? 'study' : 'people';
    case 'exercise': case 'leisure': case 'rest': return 'rest';
    case 'work': return 'work';
    default: return null;
  }
}
const tally = (choices: Choice[]): Record<Kind, number> => {
  const counts: Record<Kind, number> = { study: 0, dev: 0, people: 0, rest: 0, work: 0 };
  for (const c of choices) {
    const kind = kindOf(c);
    if (kind) counts[kind]++;
  }
  return counts;
};
const top = (counts: Record<Kind, number>): Kind => KINDS.reduce((a, b) => (counts[b] > counts[a] ? b : a));

const DID: Record<Kind, string> = { study: '공부', dev: '개발', people: '팀과 동아리 활동', rest: '휴식', work: '아르바이트' };

export function facts(s: GameState): Facts {
  const log = choiceLog(s);
  const semesterOf = (course: number) => COURSES[course].semester;
  const records = (from: number, to: number) => s.history.filter((h) => semesterOf(h.course) >= from && semesterOf(h.course) <= to);
  const last = Math.max(0, ...log.map((e) => e.semester), ...s.done.map((d) => d.semester));
  const years: YearFacts[] = [];
  for (let y = 0; y <= Math.floor(last / 2); y++) {
    const mine = log.filter((e) => Math.floor(e.semester / 2) === y);
    const graded = records(y * 2, y * 2 + 1).flatMap((h) => (h.score === null ? [] : [{ course: h.course, score: h.score }]))
      .sort((a, b) => a.score - b.score);
    const cards = (semester: number) => mine.filter((e) => e.semester === semester && e.slot === 'vacation')
      .flatMap((e) => e.choices.flatMap((c) => (c.type === 'vacation' ? [c.card] : [])));
    // 동료와 동아리는 그해의 기록만 남긴 상태로 센다
    const slice: GameState = { ...s, log: s.log.map((codes, i) => (Math.floor(i / 6) === y ? codes : '')), history: records(y * 2, y * 2 + 1) };
    years.push({
      year: y + 1,
      counts: tally(mine.flatMap((e) => e.choices)),
      gpa: graded.length ? gpa(slice.history) : null,
      before: years.at(-1)?.gpa ?? null,
      best: graded.at(-1) ?? null,
      worst: graded[0] ?? null,
      summer: cards(y * 2),
      winter: cards(y * 2 + 1),
      activities: s.done.filter((d) => Math.floor(d.semester / 2) === y),
      friend: topCompanion(slice),
      club: topClub(slice),
    });
  }
  const all = log.flatMap((e) => e.choices);
  const counts = tally(all);
  return {
    counts,
    total: KINDS.reduce((sum, k) => sum + counts[k], 0),
    delegated: all.filter((c) => c.type === 'assignment' && c.mode === 'delegate').length,
    assignments: all.filter((c) => c.type === 'assignment').length,
    years,
    turnings: turnings(s, log),
    least: (['study', 'dev', 'people'] as Kind[]).reduce((a, b) => (counts[b] < counts[a] ? b : a)),
  };
}

/** 전환점 셋: 무게가 큰 것부터 고르고 시간 순서로 늘어놓는다 */
function turnings(s: GameState, log: ReturnType<typeof choiceLog>): Turning[] {
  const found: Turning[] = [];
  const add = (semester: number, weight: number, text: string) => found.push({ semester, weight, text });
  const grades = Array.from({ length: 8 }, (_, i) => {
    const mine = s.history.filter((h) => COURSES[h.course].semester === i && h.score !== null);
    return mine.length ? gpa(mine) : null;
  });
  let swing = { semester: 0, by: 0 };
  grades.forEach((now, i) => {
    const before = grades[i - 1];
    if (now !== null && before != null && Math.abs(now - before) > Math.abs(swing.by)) swing = { semester: i, by: now - before };
  });
  if (Math.abs(swing.by) >= 0.5) {
    const counts = tally(log.filter((e) => e.semester === swing.semester).flatMap((e) => e.choices));
    const kind = top(counts);
    add(swing.semester, 3 + Math.abs(swing.by), `평점이 ${grades[swing.semester - 1]!.toFixed(2)}에서 ${josa(grades[swing.semester]!.toFixed(2), '으로', '로')} ${swing.by > 0 ? '뛰어올랐어요' : '내려앉았어요'}. 가장 많이 한 일은 ${DID[kind]} ${counts[kind]}번이었어요.`);
  }
  const bold = log.flatMap((e) => e.choices.flatMap((c) => (c.type === 'boldOffer' ? [{ semester: e.semester, c }] : [])));
  if (bold.length) {
    const { semester, c } = bold.find((b) => !b.c.success) ?? bold[0];
    const what = 'course' in c ? `${shortName(COURSES[c.course].name)} 스터디` : '팀 프로젝트';
    add(semester, c.success ? 3 : 3.6, c.success ? `크게 벌인 ${josa(what, '이', '가')} 멋지게 성공했어요.` : `크게 벌인 ${josa(what, '이', '가')} 무너졌어요. 그래도 끝까지 수습했죠.`);
  }
  const wins = s.done.filter((d) => d.success);
  if (wins[0]) add(wins[0].semester, 2.8, `${josa(ACTIVITIES[wins[0].activity].name, '을', '를')} 해냈어요. 첫 대외활동 성공이었어요.`);
  if (s.hackathonWon) add(s.done.find((d) => d.activity === 'hackathon' && d.success)?.semester ?? 0, 5, '해커톤에서 90점을 넘겼어요. 심사위원이 명함을 건넸죠.');
  const retake = s.history.find((h) => h.retake);
  if (retake) add(COURSES[retake.course].semester, 3.2, `${josa(shortName(COURSES[retake.course].name), '은', '는')} 한 번에 넘지 못했어요. 다시 들어서 끝냈죠.`);
  const firstTeam = log.find((e) => e.choices.some((c) => kindOf(c) === 'people'));
  if (firstTeam && firstTeam.semester >= 2) add(firstTeam.semester, 2.4, '처음으로 사람들과 함께 움직였어요. 그전까지는 늘 혼자였죠.');
  const firstDev = log.find((e) => e.choices.some((c) => c.type === 'project' || c.type === 'teamProject'));
  if (firstDev) add(firstDev.semester, 1.5, '첫 프로젝트를 시작했어요. 돌아가는 화면을 처음 본 날이에요.');
  if (s.finalRun?.retried) add(7, 4, '첫 지원에서 떨어지고, 며칠 뒤 다시 지원했어요.');
  if (s.ending === 'jobEarly') add(6, 4.5, '상반기 공채에 붙었어요. 4-2 수업 대신 회사로 갔죠.');
  if (s.ending === 'burnout') add(s.semester, 5, '쉬지 못한 날이 쌓여 책상 앞에 앉을 수 없었어요.');
  return found.sort((a, b) => b.weight - a.weight).slice(0, 3).sort((a, b) => a.semester - b.semester);
}

/** [한 줄 유형, 풀어 쓴 말] */
function styleOf(f: Facts): [string, string] {
  const share = (k: Kind) => f.counts[k] / Math.max(1, f.total);
  const [first, second] = [...KINDS].sort((a, b) => f.counts[b] - f.counts[a]);
  const count = (k: Kind) => `${DID[k]} ${f.counts[k]}번`;
  const name = f.assignments >= 6 && f.delegated / f.assignments > 0.6 ? 'AI에게 조수 자리를 내준 사람'
    : share(first) < 0.34 ? '무엇이든 조금씩 해 본 사람'
      : { study: share('study') > 0.6 ? '도서관의 밤을 지킨 사람' : second === 'dev' ? '배운 것을 바로 만들어 본 사람' : '책과 사람 사이를 오간 사람',
        dev: share('dev') > 0.6 ? '만들면서 배운 개발자' : second === 'people' ? '함께 만들 줄 아는 개발자' : '코드로 필기한 사람',
        people: share('people') > 0.5 ? '사람을 모으는 개발자' : '팀의 분위기를 만든 사람',
        rest: '자기 속도를 지킨 사람', work: '제 힘으로 학교를 다닌 사람' }[first];
  const last = f.counts[first] && f.counts[second] ? `${josa(count(first), '과', '와')} ${count(second)}` : count(first);
  return [name, `고른 행동 ${f.total}번 가운데 ${josa(last, '이', '가')} 가장 많았어요.`];
}

const pick = <T>(list: T[], n: number): T => list[Math.abs(n) % list.length];

function yearText(y: YearFacts, seed: number): string {
  const kind = top(y.counts);
  const n = y.counts[kind];
  const salt = (seed >>> 3) + y.year * 5;
  const lines: string[] = [];
  const did = n ? pick({
    study: [`책상 앞에 앉은 날이 많았어요. 공부만 ${n}번`, `공부를 ${n}번 골랐어요`],
    dev: [`만드는 일에 빠져 있었어요. 개발만 ${n}번`, `개발에 ${n}번 시간을 썼어요`],
    people: [`사람들 사이에 있었어요. 팀과 동아리 활동만 ${n}번`, `팀과 동아리에서 ${n}번 움직였어요`],
    rest: [`숨을 고른 해였어요. 쉰 것만 ${n}번`, `쉬는 쪽을 ${n}번 골랐어요`],
    work: [`통장을 먼저 채웠어요. 아르바이트만 ${n}번`, `아르바이트를 ${n}번 했어요`],
  }[kind], salt) : '조용히 지나간 해였어요';
  const rise = y.gpa !== null && y.before !== null ? y.gpa - y.before : 0;
  const grade = y.gpa === null ? '' : y.before === null ? `평점은 ${y.gpa.toFixed(2)}`
    : rise >= 0.25 ? `평점은 ${y.before.toFixed(2)}에서 ${josa(y.gpa.toFixed(2), '으로', '로')} 올랐고`
      : rise <= -0.25 ? `평점은 ${y.before.toFixed(2)}에서 ${josa(y.gpa.toFixed(2), '으로', '로')} 내려갔고` : `평점은 ${josa(y.gpa.toFixed(2), '으로', '로')} 비슷했고`;
  lines.push(`${did}${did.endsWith('번') ? '이에요' : ''}.`);
  if (grade) {
    const at = (r: { course: number; score: number }) => `${shortName(COURSES[r.course].name)}(${Math.round(r.score)}점)`;
    const tail = y.worst && y.worst.score < 60 ? `${josa(at(y.worst), '이', '가')} 발목을 잡았어요`
      : y.best && y.best.score >= 85 ? `${josa(at(y.best), '이', '가')} 가장 빛났어요` : y.worst ? `${josa(at(y.worst), '이', '가')} 가장 힘들었어요` : '';
    lines.push(`${grade}${tail ? `${/고$/.test(grade) ? ', ' : '이고, '}${tail}` : ''}.`);
  }
  const names = (cards: VacationId[]) => cards.map((c) => VACATION_NAME[c]).join('·');
  const rests = [y.summer.length ? `여름에는 ${josa(names(y.summer), '을', '를')}` : '', y.winter.length ? `겨울에는 ${josa(names(y.winter), '을', '를')}` : ''].filter(Boolean);
  if (rests.length) lines.push(`${rests.join(', ')} 골랐어요.`);
  const won = [...new Set(y.activities.filter((a) => a.success).map((a) => ACTIVITIES[a.activity].name))];
  const lost = [...new Set(y.activities.filter((a) => !a.success).map((a) => ACTIVITIES[a.activity].name))];
  if (won.length) lines.push(`${josa(won.join('·'), '을', '를')} 해냈어요.`);
  else if (lost.length) lines.push(`${josa(lost.join('·'), '은', '는')} 아쉽게 끝났어요.`);
  if (y.friend) lines.push(`${josa(y.friend.name, '과', '와')} ${y.friend.times}번 한 팀이었어요.`);
  else if (y.club) lines.push(`${CLUB[y.club.club]} 동아리에는 ${y.club.times}번 나갔어요.`);
  return lines.join(' ');
}

const LESS: Record<Kind, [string, EndingId[]]> = {
  study: ['공부', ['professor', 'grad']], dev: ['개발', ['jobBig', 'founder', 'jobEarly', 'jobMid', 'jobStartup']],
  people: ['팀과 동아리 활동', ['clubLegend', 'founder']], rest: ['휴식', []], work: ['아르바이트', []],
};

/** 다음 판을 위한 한마디: 거의 안 해 본 것과 아직 못 본 엔딩을 잇는다. 못 본 엔딩은 도감의 힌트로만 말한다 */
function nextText(f: Facts, seen: EndingId[]): string {
  const [name, endings] = LESS[f.least];
  const n = f.counts[f.least];
  const unseen = [...endings, 'jobBig', 'grad', 'founder', 'clubLegend', 'professor', 'jobEarly', 'jobMid', 'jobStartup'].find((id) => !seen.includes(id as EndingId));
  const hint = ENDINGS.find((e) => e.id === unseen)?.hint;
  const less = n ? `이번에는 ${josa(name, '이', '가')} ${n}번뿐이었어요.` : `이번에는 ${josa(name, '을', '를')} 한 번도 안 했어요.`;
  return `${less} ${hint ? `도감의 빈칸에는 "${hint}"라고 적혀 있어요.` : '도감은 거의 다 채웠어요. 다른 입학 특성으로 걸어 보는 건 어때요?'}`;
}

export interface Retrospect {
  title: string;
  subtitle: string;
  turnings: { when: string; text: string }[];
  next: string;
  years: { year: number; text: string }[];
}

export function retrospect(s: GameState, seen: EndingId[], f: Facts = facts(s)): Retrospect {
  const [title, subtitle] = styleOf(f);
  return {
    title,
    subtitle: s.trait === 'plain' ? subtitle : `${josa(TRAITS[s.trait].name, '으로', '로')} 입학했어요. ${subtitle}`,
    turnings: f.turnings.map(({ semester, text }) => ({ when: semesterName(semester), text })),
    next: nextText(f, seen),
    years: f.years.map((y) => ({ year: y.year, text: yearText(y, s.seed) })),
  };
}
