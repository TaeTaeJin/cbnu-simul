import { describe, expect, test } from 'vitest';
import { GRAD, ROUND_RECOVER, SIZES } from '../../src/data/final';
import { BATTLE, STYLES } from '../../src/data/balance';
import { BOSSES } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { ENDINGS } from '../../src/data/endings';
import {
  addEnding, availableActions, decodeDex, decodeSave, dodgeSpec, emptyDex, encodeDex, encodeSave, gradDocument,
  gradTotal, jobDocument, jobOutlook, newGame, percentile, reduce, roundReadiness, specialOffers,
  matchup,
} from '../../src/core';
import type { Action, CourseRecord, EndingId, GameEvent, GameState } from '../../src/core';
import { settled, v8Data } from './helpers';

const next: Action = { type: 'next' };
const solve: Action = { type: 'battle', command: 'solve' };
const act = (s: GameState, ...actions: Action[]) =>
  actions.reduce((state, a) => {
    const result = reduce(state, a).state;
    expect(result, JSON.stringify(a)).not.toBe(state);
    return settled(result);
  }, s);
const load = (raw: string) => {
  const result = decodeSave(raw);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
const index = (id: string) => COURSES.findIndex((c) => c.id === id);
/** 130학점이 되는 통과 기록 */
const passed = (score: number): CourseRecord[] => {
  const rows: CourseRecord[] = [];
  for (let course = 0, credits = 0; credits < 130; course++) {
    rows.push({ course, score, retake: false });
    credits += COURSES[course].credits;
  }
  return rows;
};
/** 4-2 성적 화면에서 next를 눌러 최종 전형으로 */
function graduate(overrides: Partial<GameState> = {}, score = 90): GameState {
  const s: GameState = {
    ...newGame(1), semester: 7, phase: 'grades', track: 'sw', career: 'job', history: passed(score), ...overrides,
  };
  return act(s, next);
}
/** 잘하는 사람 */
const strong: Partial<GameState> = {
  abilities: { ps: 25, log: 25, lrn: 25, com: 25, soc: 25, cre: 25, foc: 25, sta: 25 },
  exp: { coding: 180, project: 180, teamwork: 100, research: 40, infra: 100, network: 0, ai: 80 },
  jobTags: { fe: 0, be: 100, devops: 0, sys: 0, emb: 0, ai: 0, cloud: 0 },
};
/** 보스전 하나를 끝낸다 */
function fight(s: GameState, hits: number, shards = 5, plan = false) {
  const events: GameEvent[] = [];
  while (s.battle) {
    const spec = dodgeSpec(s);
    // 화면의 안내를 따라 잘 먹히는 방식을 쓴다(D127)
    const usePlan = plan && availableActions(s).some((a) => a.type === 'battle' && a.command === 'plan');
    const command: Action = { type: 'battle', command: usePlan ? 'plan' : matchup(s, s.battle.boss).favors };
    const result = reduce(s, s.battle.step === 'command' ? command : { type: 'dodge', hits: Math.min(hits, spec!.maxHits), shards });
    expect(result.state).not.toBe(s);
    events.push(...result.events);
    s = result.state;
  }
  return { s, events };
}
const apply: Action = { type: 'applyJob', job: 'be', size: 'big' };

describe('취업 전형 (D21, D119)', () => {
  test('서류 → 코딩테스트 → 기술면접 → 인성면접 → 규모의 엔딩. 전형마다 저장이 이어지고 멘탈을 되찾는다', () => {
    let s = graduate({ ...strong, mental: 40 });
    expect(s.finalRun).toMatchObject({ step: 'apply' });
    expect(availableActions(s)).toHaveLength(21);
    expect(jobOutlook(s, 'be', 'startup')).toBe('easy');
    const sent = reduce(s, apply);
    expect(sent.events.find((e) => e.type === 'papers')).toMatchObject({ cut: SIZES.big.papersCut, pass: true });
    s = act(sent.state, next);
    for (const round of ['coding', 'technical', 'personality'] as const) {
      expect(s.finalRun).toMatchObject({ step: 'ready' });
      expect(load(encodeSave(s))).toEqual(s);
      s = act(s, next);
      expect(BOSSES[s.battle!.boss].round).toBe(round);
      expect(load(encodeSave(s))).toEqual(s); // 보스전은 처음부터 다시
      const mental = s.mental;
      const { favors } = matchup(s, s.battle!.boss);
      s = act(s, { type: 'battle', command: favors });
      expect(dodgeSpec(s)!.hitDamage).toBeCloseTo(SIZES.big.damage * STYLES[favors].hitDamage * BATTLE.hitScale[BOSSES[s.battle!.boss].mode]);
      const done = fight(s, 0, 5, true);
      expect(done.events.find((e) => e.type === 'stageEnd')).toMatchObject({ round, pass: true });
      expect(done.s.mental).toBe(Math.min(100, mental + ROUND_RECOVER));
      s = done.s;
    }
    expect(s).toMatchObject({ phase: 'ending', ending: 'jobBig' });
    expect(availableActions(s)).toEqual([]);
    expect(load(encodeSave(s))).toEqual(s);
  });

  test.each([['startup', 'jobStartup'], ['mid', 'jobMid']] as const)('%s에 붙으면 %s', (size, ending) => {
    let s = act(graduate(strong), { type: 'applyJob', job: 'be', size }, next);
    while (s.phase !== 'ending') s = s.battle ? fight(s, 0).s : act(s, next);
    expect(s.ending).toBe(ending);
  });

  test('떨어지면 한 단계 낮은 규모로 한 번만 다시 지원한다', () => {
    let s = act(graduate(strong), apply, next, next);
    s = fight(act(s, solve), 9, 0).s;
    expect(s.finalRun).toMatchObject({ step: 'papers', size: 'mid', round: 0, scores: [], retried: true });
    expect(load(encodeSave(s))).toEqual(s);
    s = act(s, next, next);
    s = reduce(s, { type: 'battle', command: 'giveUp' }).state;
    expect(s).toMatchObject({ phase: 'ending', ending: 'jobFail' });
  });

  test('서류에서 떨어져도 낮추고, 스타트업에서 떨어지면 끝난다', () => {
    let s = act(graduate({}, 60), apply);
    s = act(s, next);
    expect(s.finalRun).toMatchObject({ step: 'papers', size: 'mid' });
    s = act(s, next);
    expect(s.ending).toBe('jobFail');
    const small = act(graduate({}, 60), { type: 'applyJob', job: 'be', size: 'startup' }, next);
    expect(small.ending).toBe('jobFail');
  });

  test('AI에 전부 맡긴 만큼 코딩테스트와 기술면접의 준비도가 내려간다 (D54)', () => {
    const s = graduate(strong);
    const many = { ...s, delegated: 12 };
    expect(roundReadiness(s, 'coding') - roundReadiness(many, 'coding')).toBeCloseTo(12);
    expect(roundReadiness(many, 'personality')).toBe(roundReadiness(s, 'personality'));
    expect(jobDocument(s, 'be', 'big').parts.reduce((sum, p) => sum + p.value, 0))
      .toBeCloseTo(jobDocument(s, 'be', 'big').score, 0);
  });
});

describe('대학원 전형 (D22, D45)', () => {
  const grad: Partial<GameState> = { ...strong, career: 'grad' };
  const lab: Action = { type: 'applyGrad', lab: 'ai' };

  test('서류 40 + 구술 30 + 면접 30. 백분율은 전공 과목의 학점 가중 평균', () => {
    let s = graduate({ ...grad, history: [] });
    const history = [{ course: index('discrete_math'), score: 80, retake: false }, { course: index('writing_speech'), score: null, retake: false }];
    expect(percentile({ ...s, history })).toBe(80);
    s = act(graduate({ ...grad, labContact: true }), lab);
    expect(gradDocument(s).score).toBeCloseTo(90 * GRAD.doc + 4);
    s = fight(act(s, next), 0).s;
    expect(s.finalRun).toMatchObject({ step: 'ready', round: 1 });
    expect(load(encodeSave(s))).toEqual(s);
    const last = fight(act(s, next), 0, 5, true);
    expect(last.s.ending).toBe('grad');
  });

  test('면접에서 HP가 0이면 점수와 관계없이 과락. 재도전 없음', () => {
    let s = fight(act(graduate({ ...grad, mental: 30 }), lab, next), 0).s;
    s = act({ ...s, mental: 30 }, next);
    const done = fight(s, 9, 0);
    expect(done.events.find((e) => e.type === 'stageEnd')).toMatchObject({ round: 'interview', pass: false });
    expect(done.s.ending).toBe('gradFail');
  });

  test('합산이 모자라면 불합격이고, 학부연구생 컨택은 3점', () => {
    const s = graduate({ career: 'grad' }, 60);
    const applied = act(s, lab);
    const scores = [50, 50];
    const total = gradTotal({ ...applied, finalRun: { ...applied.finalRun!, scores } });
    expect(total).toBeLessThan(GRAD.pass);
    expect(gradTotal({ ...applied, labContact: true, finalRun: { ...applied.finalRun!, scores } })).toBeCloseTo(total + GRAD.contact);
    expect(fight(act(fight(act(applied, next), 5, 1).s, next), 2, 1).s.ending).toBe('gradFail');
  });
});

describe('특별 제안 (D23, D49, D118)', () => {
  test.each<[EndingId, Partial<GameState>, number]>([
    ['founder', { hackathonWon: true, exp: { ...newGame(1).exp, project: 190 } }, 70],
    ['professor', { exp: { ...newGame(1).exp, research: 150 } }, 98],
    ['clubLegend', { exp: { ...newGame(1).exp, network: 198 }, clubSemesters: 6 }, 70],
  ])('%s: 받아들이면 그 엔딩, 거절하면 지원', (ending, overrides, score) => {
    const s = graduate(overrides, score);
    expect(specialOffers(s)).toEqual([ending]);
    expect(s.finalRun!.step).toBe('offer');
    expect(load(encodeSave(s))).toEqual(s);
    expect(act(s, { type: 'acceptSpecial', ending: ending as 'founder' }).ending).toBe(ending);
    expect(act(s, { type: 'declineSpecial' }).finalRun!.step).toBe('apply');
  });
});

describe('도감 (D37, D121)', () => {
  test('엔딩은 12종이고 도감은 왕복한다', () => {
    expect(ENDINGS).toHaveLength(12);
    const dex = ENDINGS.reduce((d, e) => addEnding(d, e.id), emptyDex());
    expect(decodeDex(encodeDex(dex))).toEqual(dex);
    expect(addEnding(dex, 'grad')).toEqual({ ...dex, clears: 13 });
    expect(decodeDex(null)).toEqual(emptyDex());
    expect(decodeDex(encodeDex(dex).replace(/\.\d+$/, '.999'))).toEqual(emptyDex());
  });
});

test('M4 저장(버전 6)의 전형 직전 판이 지원 화면으로 이어진다', () => {
  const s = graduate(strong);
  const data = v8Data(s);
  delete data.fr;
  delete data.dg;
  const old = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  let hash = 0x811c9dc5;
  for (const ch of `cbnu-simul6.${old}`) hash = Math.imul(hash ^ ch.charCodeAt(0), 0x01000193);
  expect(load(`6.${(hash >>> 0).toString(16).padStart(8, '0')}.${old}`)).toEqual({ ...s, half: 2 });
});

test('서류가 통과선에 모자라면 전망은 어려움이다', () => {
  const s = graduate(strong);
  const weak = { ...s, jobTags: { ...s.jobTags, be: 0 }, exp: { ...s.exp, teamwork: 0, project: 100 }, history: passed(62) };
  const doc = jobDocument(weak, 'be', 'big');
  expect(doc.score).toBeLessThan(doc.cut!);
  expect(jobOutlook(weak, 'be', 'big')).toBe('hard');
});
