import { describe, expect, test } from 'vitest';
import { availableActions, decodeSave, encodeSave, newGame, reduce } from '../../src/core';
import { checksum } from '../../src/core/save';
import type { GameState } from '../../src/core';

/** 아무 행동이나 골라 진행하며 상태를 모은다. */
function states(seed: number, steps: number): GameState[] {
  let s = newGame(seed);
  const all = [s];
  for (let i = 0; i < steps; i++) {
    const actions = availableActions(s);
    if (!actions.length) break;
    s = reduce(s, actions[(seed * 31 + i * 7919) % actions.length]).state;
    all.push(s);
  }
  return all;
}

/** 본문을 바꾸고 체크섬을 다시 맞춘다. */
function forge(raw: string, change: (data: Record<string, unknown>) => void, version = '2') {
  const data = JSON.parse(atob(raw.split('.')[2].replace(/-/g, '+').replace(/_/g, '/')));
  change(data);
  const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${version}.${checksum(`cbnu-simul${version}.${body}`)}.${body}`;
}

test('진행 중 모든 상태가 왕복해도 같다', () => {
  for (let seed = 0; seed < 20; seed++) {
    for (const s of states(seed, 200)) expect(decodeSave(encodeSave(s))).toEqual({ ok: true, state: s });
  }
});

test('최악 상태의 name=value가 3500바이트 이하', () => {
  const s: GameState = {
    ...newGame(0xffffffff),
    rng: 0xffffffff,
    semester: 7,
    phase: 'semesterStart',
    clubs: { dept: 'secsys', central: 'reading' },
    fatigue: 99.99,
    mental: 99.99,
    money: 1_000_000,
    offer: 'groupStudy',
    gender: 'f',
    vacationCards: ['bootcamp', 'project', 'books'],
    exp: { coding: 99.99, project: 99.99, teamwork: 99.99, research: 99.99, infra: 99.99, network: 99.99, ai: 99.99 },
    jobTags: { fe: 99.99, be: 99.99, devops: 99.99, sys: 99.99, emb: 99.99, ai: 99.99 },
    cheatsheets: Array.from({ length: 12 }, (_, i) => 52 + i),
    courses: Array.from({ length: 12 }, (_, i) => ({
      course: 52 + i, readiness: 99.99, prep: 99.99, assignment: 99.99, midterm: 99.99, final: 99.99,
    })),
    history: Array.from({ length: 100 }, () => ({ course: 63, score: 99.99, retake: true })),
  };
  expect(decodeSave(encodeSave(s)).ok).toBe(true);
  expect(`cbnu_save=${encodeSave(s)}`.length).toBeLessThanOrEqual(3500);
});

test.each(['direct', 'assist', 'delegate'] as const)('과제 방식 %s가 왕복한다 (D68)', (mode) => {
  const s: GameState = { ...newGame(1), assignmentDone: mode };
  expect(decodeSave(encodeSave(s))).toEqual({ ok: true, state: s });
});

describe('거부', () => {
  const raw = encodeSave(states(3, 40).at(-1)!);
  const reason = (value: string) => {
    const result = decodeSave(value);
    return result.ok ? 'ok' : result.reason;
  };

  test('형식', () => {
    for (const value of ['', 'abc', '1.zz.zz', `${raw} `]) expect(reason(value)).toBe('format');
    const broken = 'AAAA';
    expect(reason(`2.${checksum(`cbnu-simul2.${broken}`)}.${broken}`)).toBe('format');
  });

  test('손으로 고치면 체크섬', () => {
    expect(reason(`${raw.slice(0, -2)}AA`)).toBe('checksum');
  });

  test('모르는 버전', () => {
    expect(reason(forge(raw, () => {}, '3'))).toBe('version');
  });

  test.each<[string, unknown]>([
    ['mn', 101], ['gd', -1], ['gd', '30'], ['sm', 8], ['st', 99], ['ab', [1, 2]], ['ab', [21, 1, 1, 1, 1, 1, 1, 1]],
    ['ad', 4], ['gn', 2], ['vc', [5]], ['jt', 6], ['cb', [4, -1]], ['cu', [[64, 0, 0, 0, 0, 0]]], ['hs', null], ['mh', 2], ['ex', undefined],
  ])('체크섬이 맞아도 %s = %j 는 거부', (key, value) => {
    expect(reason(forge(raw, (d) => { d[key] = value; }))).toBe('format');
  });
});
