import { expect, test } from 'vitest';
import { sceneryOf } from '../../src/game/scenery';

test('행동마다 D67의 장소로 바뀐다', () => {
  expect(sceneryOf({ type: 'focusStudy', course: 0, place: 'library' })).toBe('lib');
  expect(sceneryOf({ type: 'studyAll', place: 'library' })).toBe('night');
  expect(sceneryOf({ type: 'studyAll', place: 'clubRoom' })).toBe('club');
  expect(sceneryOf({ type: 'project', job: 'be' })).toBe('code');
  expect(sceneryOf({ type: 'assignment', mode: 'direct' })).toBe('class');
  expect(sceneryOf({ type: 'assignment', mode: 'assist' })).toBe('ai');
  expect(sceneryOf({ type: 'assignment', mode: 'delegate' })).toBe('sleepai');
  expect(sceneryOf({ type: 'rest' })).toBe('sleep');
  expect(sceneryOf({ type: 'caffeine' })).toBe('cafe');
  expect(sceneryOf({ type: 'next' })).toBe('campus');
});
