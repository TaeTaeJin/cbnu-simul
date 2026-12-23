import { describe, expect, test } from 'vitest';
import { availableActions, decodeSave, encodeSave, eventOptions, newGame, reduce } from '../../src/core';
import { checksum } from '../../src/core/save';
import { BOSSES } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { EVENTS } from '../../src/data/events';
import type { Action, EventId, GameState } from '../../src/core';
import { v8Data } from './helpers';

const act = (s: GameState, a: Action): GameState => {
  const result = reduce(s, a);
  expect(result.state, JSON.stringify(a)).not.toBe(s);
  return result.state;
};
const load = (s: GameState) => {
  const result = decodeSave(encodeSave(s));
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
const card = (id: EventId, over: Partial<GameState> = {}): GameState =>
  ({ ...newGame(1), semester: 1, phase: 'turn1', half: 2, ap: 6, money: 30, mental: 50, fatigue: 20, event: id, seenEvents: [id], ...over });
/** 학기 중간의 동아리 화면에서 둘째 턴으로 (여름·겨울) */
const nextTurn = (rng: number, over: Partial<GameState> = {}) =>
  act({ ...newGame(1), semester: 2, phase: 'clubFair', rng, ...over }, { type: 'next' });

describe('랜덤 이벤트 (D131)', () => {
  test('카드 데이터: id가 겹치지 않고 선택지 하나는 머니가 들지 않는다', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      expect(e.choices).toHaveLength(2);
      expect(e.choices.some((c) => (c.effect.money ?? 0) >= 0)).toBe(true);
    }
  });

  test('턴이 시작될 때 30%쯤 뜨고, 친구의 제안과 겹치지 않으며, 저장해도 남는다', () => {
    let shown = 0;
    for (let rng = 0; rng < 300; rng++) {
      const s = nextTurn(rng);
      if (!s.event) continue;
      shown++;
      expect(s.offer).toBeNull();
      expect(s.seenEvents).toEqual([s.event]);
      if (shown === 1) expect(load(s)).toEqual(s);
    }
    expect(shown / 300).toBeGreaterThan(0.2);
    expect(shown / 300).toBeLessThan(0.4);
  });

  test('1-1에는 없고, 나온 카드는 다시 나오지 않고, 조건이 안 맞는 카드는 빠진다', () => {
    for (let rng = 0; rng < 100; rng++) expect(nextTurn(rng, { semester: 0 }).event).toBeNull();
    const seen = EVENTS.filter((e) => e.id !== 'cold').map((e) => e.id);
    for (let rng = 0; rng < 100; rng++) expect([null, 'cold']).toContain(nextTurn(rng, { seenEvents: seen }).event);
    for (let rng = 0; rng < 200; rng++) { // 1-2 겨울, 동아리도 성적도 없다
      expect([null, 'seniorMeal', 'laptop', 'cold', 'eventStaff', 'gameNight', 'firstSnow', 'weekendHack', 'resale', 'examRumor']).toContain(nextTurn(rng, { semester: 1 }).event);
    }
  });

  test('카드가 있으면 두 선택만 할 수 있다. 낼 머니가 없는 선택은 빠진다', () => {
    const s = card('seniorMeal');
    expect(availableActions(s)).toEqual([{ type: 'event', choice: 0 }, { type: 'event', choice: 1 }]);
    expect(reduce(s, { type: 'next' }).state).toBe(s);
    expect(availableActions(card('laptop', { money: 10 }))).toEqual([{ type: 'event', choice: 1 }]);
  });

  test('모든 카드는 AP와 머니가 없어도 고를 것이 있고, AP를 내는 선택이 공짜가 되지 않는다', () => {
    for (const e of EVENTS) {
      for (const ap of [0, 1, 2, 6]) {
        for (const money of [0, 100]) {
          const s = card(e.id, { ap, money });
          const actions = availableActions(s);
          expect(actions.length, `${e.id} ap ${ap} 머니 ${money}`).toBeGreaterThan(0);
          eventOptions(s).forEach((o, choice) => {
            const open = actions.some((a) => a.type === 'event' && a.choice === choice);
            expect(open).toBe(o.blocked === null);
            if (open) expect(ap + (o.effect.ap ?? 0), `${e.id} ${choice}`).toBeGreaterThanOrEqual(0);
          });
        }
      }
    }
    expect(eventOptions(card('cold', { ap: 1 }))[0].blocked).toBe('ap');
    expect(eventOptions(card('laptop', { money: 0 }))[0].blocked).toBe('money');
    const out = reduce(card('laptop', { ap: 0, money: 0 }), { type: 'event', choice: 1 });
    expect(out.state).toMatchObject({ ap: 0, mental: 32, event: null });
    expect(out.events).toContainEqual({ type: 'eventResult', event: 'laptop', choice: 1, success: true, short: true });
  });

  test('효과는 데이터의 숫자 그대로이고, check를 못 넘으면 fail', () => {
    const s = card('seniorMeal');
    const out = act(s, { type: 'event', choice: 0 });
    expect(out).toMatchObject({ event: null, ap: 5, mental: 59 });
    expect(out.exp.network).toBeCloseTo(s.exp.network + 11);
    const low = card('ghostMember', { abilities: { ...newGame(1).abilities, com: 3 } });
    const failed = reduce(low, { type: 'event', choice: 1 });
    expect(failed.state.mental).toBe(41);
    expect(failed.events).toContainEqual({ type: 'eventResult', event: 'ghostMember', choice: 1, success: false, short: false });
    const high = card('ghostMember', { abilities: { ...newGame(1).abilities, com: 8 } });
    expect(act(high, { type: 'event', choice: 1 }).exp.teamwork).toBeCloseTo(high.exp.teamwork + 14);
  });
});

test('저장 버전 7은 카드 없이 읽힌다', () => {
  const data = v8Data(newGame(3));
  delete data.ev;
  delete data.se;
  const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const result = decodeSave(`7.${checksum(`cbnu-simul7.${body}`)}.${body}`);
  expect(result).toMatchObject({ ok: true, state: { event: null, seenEvents: [] } });
});

test('탄 방향: 3학년 2·3·3, 4학년과 전형 3·3·3 (D132)', () => {
  for (const b of BOSSES) {
    const year = b.course ? Math.floor(COURSES.find((c) => c.id === b.course)!.semester / 2) + 1 : null;
    if (year === 3) expect(b.directions, b.name).toEqual([2, 3, 3]);
    if (year === 4 || b.round) expect(b.directions, b.name).toEqual([3, 3, 3]);
  }
});

test('외향 보너스는 대외활동 경험에도 붙는다 (D133)', () => {
  const run = (personality: 'intro' | 'extro') => {
    for (let rng = 0; ; rng++) {
      const s = act({ ...newGame(1), semester: 4, track: 'sw', phase: 'turn1', half: 2, ap: 6, rng, personality,
        activities: [{ id: 'openSource', turns: 1 }], exp: { ...newGame(1).exp, coding: 100 } }, { type: 'next' });
      if (s.exp.infra > 0) return s.exp.infra;
    }
  };
  expect(run('extro')).toBeCloseTo(run('intro') * 1.1);
});

test('방금 실패한 인턴은 4-1에 진로를 골라도 공고에 돌아오지 않는다', () => {
  const s: GameState = { ...newGame(1), semester: 6, track: 'sw', phase: 'semesterStart',
    failed: ['intern'], postings: ['researcher', 'academic'] };
  const picked = act(s, { type: 'setCareer', career: 'job' });
  expect(picked.postings).not.toContain('intern');
});
