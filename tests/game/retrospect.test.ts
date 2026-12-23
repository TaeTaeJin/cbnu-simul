import { describe, expect, it } from 'vitest';
import { availableActions, choiceLog, matchup, newGame, reduce } from '../../src/core';
import type { Action, GameState } from '../../src/core/types';
import { BOSSES } from '../../src/data/bosses';
import { COURSES } from '../../src/data/courses';
import { ENDINGS } from '../../src/data/endings';
import { TRAITS } from '../../src/data/traits';
import { HINTS, bossHint } from '../../src/game/battle/hints';
import { toneOf } from '../../src/game/battle/guide';
import { josa } from '../../src/game/names';
import { facts, retrospect } from '../../src/game/retrospect';
import { creditSections } from '../../src/game/scenes/creditText';
import { newTrait, traitOf, traitOpen } from '../../src/game/traits';

/** 좋아하는 행동을 먼저 고르며 끝까지 간다 */
function play(seed: number, likes: Action['type'][]): GameState {
  let s = newGame(seed);
  for (let i = 0; i < 4000 && s.phase !== 'ending' ; i++) {
    const actions = availableActions(s).filter((a) => a.type !== 'setGender' && a.type !== 'setTrait');
    const liked = likes.map((t) => actions.find((a) => a.type === t)).find(Boolean);
    const action: Action = s.battle?.step === 'dodge' ? { type: 'dodge', hits: 2, shards: 4 } : liked ?? actions.find((a) => a.type === 'next') ?? actions[i % actions.length];
    const next = reduce(s, action).state;
    s = next === s ? reduce(s, actions[i % actions.length]).state : next;
  }
  return s;
}
const everything = (s: GameState) => {
  const r = retrospect(s, []);
  return [r.title, r.subtitle, r.next, ...r.turnings.map((t) => t.text), ...r.years.map((y) => y.text)];
};
const study = play(11, ['assignment', 'focusStudy', 'rest']);
const people = play(11, ['joinClub', 'assignment', 'teamProject', 'clubActivity', 'rest']);

describe('4년의 회고 (D163)', () => {
  it('같은 판이면 같은 글, 방침이 다르면 다른 글이다', () => {
    expect(everything(study)).toEqual(everything(study));
    const a = retrospect(study, []);
    const b = retrospect(people, []);
    expect(a.title).not.toBe(b.title);
    const shared = a.years.filter((y) => b.years.some((z) => z.text === y.text));
    expect(shared).toEqual([]);
  });

  it('횟수와 성적은 선택 기록과 같다', () => {
    for (const s of [study, people]) {
      const f = facts(s);
      const all = choiceLog(s).flatMap((e) => e.choices);
      expect(f.counts.work).toBe(all.filter((c) => c.type === 'work').length);
      expect(f.assignments).toBe(all.filter((c) => c.type === 'assignment').length);
      for (const k of Object.keys(f.counts) as (keyof typeof f.counts)[]) {
        expect(f.years.reduce((sum, y) => sum + y.counts[k], 0)).toBe(f.counts[k]);
      }
      for (const y of f.years) {
        for (const r of [y.best, y.worst]) {
          if (!r) continue;
          expect(Math.floor(COURSES[r.course].semester / 2) + 1).toBe(y.year);
          expect(s.history.some((h) => h.course === r.course && h.score === r.score)).toBe(true);
        }
      }
    }
  });

  it('빈 문장, undefined, NaN이 없고 전환점은 셋까지다', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = play(seed, seed % 2 ? ['project', 'leisure'] : ['work', 'review']);
      for (const text of everything(s)) {
        expect(text).toMatch(/\S/);
        expect(text).not.toMatch(/undefined|NaN|null|\.\.|, \./);
      }
      expect(facts(s).turnings.length).toBeLessThanOrEqual(3);
    }
  });

  it('못 본 엔딩은 힌트로만 말한다', () => {
    const { next } = retrospect(study, []);
    expect(ENDINGS.some((e) => next.includes(e.hint))).toBe(true);
    expect(ENDINGS.some((e) => next.includes(e.name))).toBe(false);
    expect(retrospect(study, ENDINGS.map((e) => e.id)).next).toContain('입학 특성');
  });

  it('조사가 받침에 맞는다', () => {
    expect(josa('자료구조', '이', '가')).toBe('자료구조가');
    expect(josa('운영체제(95점)', '이', '가')).toBe('운영체제(95점)이');
    expect(josa('3.61', '으로', '로')).toBe('3.61로');
    expect(josa('3.73', '으로', '로')).toBe('3.73으로');
  });
});

describe('보스의 한마디 (D158)', () => {
  it('늘 그 판에서 잘 먹히는 방식을 말하고, 같은 문장이 두 방식에 쓰이지 않는다', () => {
    for (let seed = 0; seed < 3000; seed += 37) {
      BOSSES.forEach((boss, i) => {
        expect(HINTS[toneOf(boss)][matchup({ seed }, i).favors]).toContain(bossHint({ seed }, i));
      });
    }
    for (const styles of Object.values(HINTS)) {
      const lines = Object.values(styles).flat();
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
});

describe('입학 특성의 해금 (D161)', () => {
  it('처음에는 하나만 열려 있고, 어느 엔딩이든 하나를 연다', () => {
    expect((Object.keys(TRAITS) as (keyof typeof TRAITS)[]).filter((id) => traitOpen(id, { seen: [] }))).toEqual(['plain']);
    for (const { id } of ENDINGS) {
      expect(newTrait({ seen: [] }, id)).toBe(traitOf(id));
      expect(newTrait({ seen: [id] }, id)).toBeNull();
    }
  });
});

describe('크레딧 (D164)', () => {
  it('만든 사람, 글꼴, 엔진, 비공식 고지가 있다', () => {
    const text = creditSections(study).flat().map(([t]) => t).join('\n');
    for (const word of ['TaeTaeJin', 'Galmuri11', 'Phaser', '비공식', '가상', ENDINGS.find((e) => e.id === study.ending)!.name]) expect(text).toContain(word);
  });
});
