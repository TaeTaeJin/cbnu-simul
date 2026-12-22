import { expect, test } from 'vitest';
import { availableActions, newGame, reduce } from '../../src/core';
import type { Action, GameState } from '../../src/core/types';
import { route } from '../../src/game/route';
import { summarize } from '../../src/game/summary';

/** 화면이 하는 것처럼 reduce와 route만으로 2-2 성적까지 간다. */
test('새 게임부터 엔딩까지 모든 phase에 화면이 있다', () => {
  let state: GameState = newGame(1);
  const seen = new Set([route(state.phase)]);
  for (let i = 0; i < 1200 && state.phase !== 'ending'; i++) {
    const actions = availableActions(state);
    const pick: Action = actions.find((a) => a.type === 'next')
      ?? actions.find((a) => a.type === 'pickMethod' || a.type === 'setCareer' || a.type === 'chooseTrack')
      ?? actions.find((a) => a.type === 'toggleElective' && !state.courses.some((p) => p.course === a.course))
      ?? actions.find((a) => a.type === 'vacation')
      ?? actions.find((a) => a.type === 'event')
      ?? actions.find((a) => a.type === 'assignment')
      ?? actions.find((a) => a.type === 'dodge')
      ?? actions.find((a) => a.type === 'declineSpecial' || a.type === 'applyJob' || a.type === 'applyGrad')
      ?? actions.find((a) => a.type === 'battle' && a.command === 'solve')!;
    state = reduce(state, pick).state;
    seen.add(route(state.phase, state.battle !== null));
  }
  expect(state.phase).toBe('ending');
  expect(state.ending).not.toBeNull();
  expect([...seen].sort()).toEqual(['battle', 'campus', 'clubFair', 'create', 'ending', 'exam', 'grades', 'register', 'vacation']);
});

test('요약은 바뀐 값만 반올림해 보여준다', () => {
  const before = reduce(newGame(1), { type: 'next' }).state;
  expect(summarize(before, before)).toBe('');
  const after = reduce(before, { type: 'rest' }).state;
  expect(summarize(before, after)).toContain('멘탈 +20');
});
