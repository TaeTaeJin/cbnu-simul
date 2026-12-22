import { expect, test } from 'vitest';
import { availableActions, newGame, reduce } from '../../src/core';
import type { Action, GameState } from '../../src/core/types';
import { route } from '../../src/game/route';
import { summarize } from '../../src/game/summary';

/** 화면이 하는 것처럼 reduce와 route만으로 1-1 성적까지 간다. */
test('새 게임부터 성적까지 create → campus → clubFair → campus → grades', () => {
  let state: GameState = newGame(1);
  const seen = [route(state.phase)];
  for (let i = 0; i < 20 && state.phase !== 'grades'; i++) {
    const actions = availableActions(state);
    const pick: Action = actions.find((a) => a.type === 'next') ?? actions.find((a) => a.type === 'assignment')!;
    state = reduce(state, pick).state;
    const scene = route(state.phase);
    if (scene !== seen[seen.length - 1]) seen.push(scene);
  }
  expect(seen).toEqual(['create', 'campus', 'clubFair', 'campus', 'grades']);
});

test('요약은 바뀐 값만 반올림해 보여준다', () => {
  const before = reduce(newGame(1), { type: 'next' }).state;
  expect(summarize(before, before)).toBe('');
  const after = reduce(before, { type: 'rest' }).state;
  expect(summarize(before, after)).toContain('멘탈 +20');
});
