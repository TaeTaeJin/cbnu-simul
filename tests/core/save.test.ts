import { describe, expect, test } from 'vitest';
import { availableActions, decodeSave, encodeSave, newGame, reduce } from '../../src/core';
import { checksum } from '../../src/core/save';
import { COURSES } from '../../src/data/courses';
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
function forge(raw: string, change: (data: Record<string, unknown>) => void, version = '10') {
  const data = JSON.parse(atob(raw.split('.')[2].replace(/-/g, '+').replace(/_/g, '/')));
  change(data);
  const body = btoa(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${version}.${checksum(`cbnu-simul${version}.${body}`)}.${body}`;
}

test('진행 중 모든 상태가 왕복해도 같다', () => {
  for (let seed = 0; seed < 20; seed++) {
    for (const s of states(seed, 200)) {
      // 보스전 중의 진행은 저장하지 않는다(tests/core/m3.test.ts)
      const b = s.battle;
      if (b && (b.turn > 1 || b.step === 'dodge')) continue;
      expect(decodeSave(encodeSave(s))).toEqual({ ok: true, state: s });
    }
  }
}, 60000);

test('최악 상태도 쿠키 두 개(3500바이트씩)에 담긴다 (D151)', () => {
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
    vacationCards: ['paper', 'volunteer', 'travel', 'cert', 'contest'],
    vacationPicked: ['paper', 'volunteer'],
    // 선택 기록(D91)의 최악: 시험마다 두 턴, 턴마다 AP 14를 서적 구매+개발 공부(2AP에 4글자)로 채우고 0·1AP 선택과 상점을 모두 쓴다
    log: Array.from({ length: 24 }, (_, i) => (i % 3 === 2 ? 'vavb' : `G0s1${'b1d0'.repeat(12)}kkb0b0L0L0b6b6b7b8b9`)),
    exp: { coding: 99.99, project: 99.99, teamwork: 99.99, research: 99.99, infra: 99.99, network: 99.99, ai: 99.99 },
    jobTags: { fe: 99.99, be: 99.99, devops: 99.99, sys: 99.99, emb: 99.99, ai: 99.99, cloud: 99.99 },
    items: ['book', 'homelab', 'laptop', 'arduino'],
    bought: { meal: true, lecture: true, credit: true },
    cheatsheets: Array.from({ length: 12 }, (_, i) => 52 + i),
    courses: Array.from({ length: 12 }, (_, i) => ({
      course: 52 + i, readiness: 99.99, prep: 99.99, assignment: 99.99, midterm: 99.99, final: 99.99, blank: true, retake: false,
    })),
    // 과목 수(64)만큼. 재수강(M4) 전에는 같은 과목이 두 번 남지 않는다. 100개로 채우면 3867바이트다
    history: Array.from({ length: COURSES.length }, () => ({ course: 63, score: 99.99, retake: true })),
  };
  expect(decodeSave(encodeSave(s)).ok).toBe(true);
  expect(`cbnu_save=${encodeSave(s)}`.length).toBeLessThanOrEqual(7000);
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
    expect(reason(`7.${checksum(`cbnu-simul7.${broken}`)}.${broken}`)).toBe('format');
  });

  test('손으로 고치면 체크섬', () => {
    expect(reason(`${raw.slice(0, -2)}AA`)).toBe('checksum');
  });

  test('버전 9 저장은 특성 없이 이어진다 (D162)', () => {
    const old = decodeSave(forge(raw, (d) => { for (const key of ['ti', 'tt', 'lt', 'fo', 'dn']) delete d[key]; }, '9'));
    expect(old.ok && old.state).toMatchObject({ trait: 'plain', thisTurn: '', lastTurn: '', follow: [], done: [] });
  });

  test('모르는 버전', () => {
    expect(reason(forge(raw, () => {}, '11'))).toBe('version');
  });

  test.each<[string, unknown]>([
    ['mn', 101], ['gd', -1], ['gd', '30'], ['sm', 8], ['st', 99], ['ab', [1, 2]], ['ab', [26, 1, 1, 1, 1, 1, 1, 1]],
    ['ad', 4], ['gn', 2], ['md', 2], ['md', undefined], ['tr', 2], ['cr', 2], ['sc', -1], ['bn', 9], ['mt', [99]], ['pt', [0, 1, 2]], ['ac', [[0]]], ['fl', [2, 0]], ['en', 12], ['hf', 0], ['hf', 3], ['jp', 2], ['vc', [15]], ['vp', [15]], ['vp', [0, 1, 2]], ['lg', [1]], ['lg', ['?']], ['lg', ['f']], ['lg', ['d9']], ['lg', Array(25).fill('')], ['jt', 7], ['ti', 9], ['tt', '?'], ['lt', 3], ['fo', [[0]]], ['dn', [[0, 99, 1]]], ['cb', [4, -1]], ['cu', [[68, 0, 0, 0, 0, 0, 0]]], ['iv', [4]], ['bt', [2, 0, 0]], ['hs', null], ['mh', 2], ['ex', undefined],
  ])('체크섬이 맞아도 %s = %j 는 거부', (key, value) => {
    expect(reason(forge(raw, (d) => { d[key] = value; }))).toBe('format');
  });
});
