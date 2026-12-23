// 최종 전형의 점수 (D21, D22, D45, D54, D119). 진행은 game.ts와 battle이 한다.
import { BATTLE, MATCHUP } from '../data/balance';
import { BOSSES } from '../data/bosses';
import { COURSES } from '../data/courses';
import { DELEGATED, DOCUMENT, GRAD, JOB_ROUNDS, LABS, OUTLOOK, SIZES, SPECIAL_OFFERS } from '../data/final';
import { TRAITS } from '../data/traits';
import { gpa } from './grade';
import { matchup } from './matchup';
import type {
  CompanySize, DocumentScore, ExpId, GameState, JobId, LabId, Outlook, RoundId, SpecialEndingId,
} from './types';

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (x: number) => Math.round(x * 100) / 100;

export const GRAD_ROUNDS: RoundId[] = ['oral', 'interview'];

/** 지금 지원한 갈래의 전형 순서 */
export const finalRounds = (s: GameState): RoundId[] =>
  (s.finalRun?.lab ? GRAD_ROUNDS : JOB_ROUNDS.map((r) => r.round));

/** 전공 과목 점수(0~100)의 학점 가중 평균 (D43, D45). tags를 주면 그 분야 과목만, 없으면 전체 */
export function percentile(s: GameState, tags?: JobId[]): number {
  const scored = s.history.filter((h) => h.score !== null
    && (!tags || COURSES[h.course].tags.some((t) => tags.includes(t))));
  if (!scored.length) return tags ? percentile(s) : 0;
  const credits = scored.reduce((sum, h) => sum + COURSES[h.course].credits, 0);
  return round(scored.reduce((sum, h) => sum + COURSES[h.course].credits * h.score!, 0) / credits);
}

/** 취업 서류: 내역과 통과선 */
export function jobDocument(s: GameState, job: JobId, size: CompanySize): DocumentScore {
  const exp = (id: ExpId) => Math.min(100, s.exp[id] * DOCUMENT.expScale);
  const parts: DocumentScore['parts'] = [
    { id: 'tag', value: DOCUMENT.tag * s.jobTags[job] },
    { id: 'project', value: DOCUMENT.project * exp('project') },
    { id: 'coding', value: DOCUMENT.coding * exp('coding') },
    { id: 'gpa', value: (DOCUMENT.gpa * gpa(s.history) * 100) / 4.5 },
    { id: 'teamwork', value: DOCUMENT.teamwork * exp('teamwork') },
    { id: 'ai', value: DOCUMENT.ai * exp('ai') },
  ];
  const score = round(Math.min(100, parts.reduce((sum, p) => sum + p.value, 0)));
  return { parts: parts.map((p) => ({ ...p, value: round(p.value) })), score, cut: SIZES[size].papersCut };
}

export function gradDocument(s: GameState): DocumentScore {
  const percent = GRAD.doc * percentile(s);
  const research = Math.min(GRAD.researchMax, s.exp.research / 10);
  return {
    parts: [{ id: 'percent', value: round(percent) }, { id: 'research', value: round(research) }],
    score: round(Math.min(GRAD.docMax, percent + research)),
    cut: null,
  };
}

/** 전형 보스전의 준비도. 학기 준비도 대신 쌓은 경험과 성적을 쓴다. */
export function roundReadiness(s: GameState, id: RoundId): number {
  if (id === 'oral') return percentile(s, LABS[s.finalRun!.lab!].tags);
  if (id === 'interview') return clamp(percentile(s) - GRAD.interviewOffset, 0, 100);
  const def = JOB_ROUNDS.find((r) => r.round === id)!;
  const exp = def.exps.reduce((sum, e) => sum + s.exp[e], 0) / def.exps.length;
  const penalty = def.ai ? Math.min(DELEGATED.max, s.delegated * DELEGATED.per) : 0;
  const again = s.finalRun?.retried ? TRAITS[s.trait].retake ?? 0 : 0;
  return round(clamp(def.base + exp * def.scale - penalty + again, 0, 100));
}

/** 전형 보스의 탄 속도와 피격 피해 (규모별) */
export function roundStats(s: GameState): { speed: number; damage: number } {
  return s.finalRun?.size ? SIZES[s.finalRun.size] : GRAD;
}

/** 합산 점수 (D22). 구술·면접을 마친 뒤 */
export const gradTotal = (s: GameState): number => round(gradDocument(s).score
  + GRAD.part * ((s.finalRun?.scores[0] ?? 0) + (s.finalRun?.scores[1] ?? 0))
  + (s.labContact ? GRAD.contact : 0));

/** 화면의 상성 안내대로 보통 실력이 세 번 풀었을 때의 어림 점수 */
function estimate(s: GameState, id: RoundId): number {
  const boss = BOSSES.find((b) => b.round === id)!;
  const { base, ability, readiness } = BATTLE.damage;
  const turn = base + s.abilities[boss.ability!] * ability + roundReadiness(s, id) * readiness;
  return Math.min(100, turn * MATCHUP.favored[matchup(s, BOSSES.indexOf(boss)).favors] * MATCHUP.scale * BATTLE.turns * (1 + 4 * BATTLE.shard.bonus * 0.7));
}

/** margin은 어림 점수 - 통과선. 어림이 실제보다 낮아 기준이 음수다(OUTLOOK) */
const outlookOf = (margin: number, { easy, fair }: { easy: number; fair: number }): Outlook =>
  (margin >= easy ? 'easy' : margin >= fair ? 'fair' : 'hard');

/** 지원하기 전에 지금 능력으로 어느 정도인지 (D119) */
export function jobOutlook(s: GameState, job: JobId, size: CompanySize): Outlook {
  const view: GameState = { ...s, finalRun: { ...s.finalRun!, job, size, lab: null } };
  const doc = jobDocument(view, job, size);
  if (doc.score < doc.cut!) return 'hard'; // 서류는 운이 없어 모자라면 떨어진다
  return outlookOf(Math.min(...JOB_ROUNDS.map((r) => estimate(view, r.round) - SIZES[size].pass[r.round])), OUTLOOK.job);
}

export function gradOutlook(s: GameState, lab: LabId): Outlook {
  const view: GameState = { ...s, finalRun: { ...s.finalRun!, lab, size: null } };
  const scores = GRAD_ROUNDS.map((id) => estimate(view, id));
  return outlookOf(gradTotal({ ...view, finalRun: { ...view.finalRun!, scores } }) - GRAD.pass, OUTLOOK.grad);
}

/** 졸업할 때 조건을 채운 특별 제안 (D23, D49, D118) */
export function specialOffers(s: GameState): SpecialEndingId[] {
  const { founder, professor, clubLegend } = SPECIAL_OFFERS;
  const offers: SpecialEndingId[] = [];
  if (s.hackathonWon && s.exp.project >= founder.project) offers.push('founder');
  if (gpa(s.history) >= professor.gpa && s.exp.research >= professor.research) offers.push('professor');
  if (s.exp.network >= clubLegend.network && s.clubSemesters >= clubLegend.clubSemesters) offers.push('clubLegend');
  return offers;
}
