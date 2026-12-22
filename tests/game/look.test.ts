import { expect, test } from 'vitest';
import { clipOf, faceOf, reactionOf, seasonOf } from '../../src/game/look';

const calm = { fatigue: 0, mental: 60, menhera: false };

test('학기와 턴에 따라 계절이 바뀐다(D95)', () => {
  expect(seasonOf(0, 'turn1')).toBe('spring');
  expect(seasonOf(0, 'turn2')).toBe('summer');
  expect(seasonOf(1, 'turn1')).toBe('autumn');
  expect(seasonOf(1, 'turn2')).toBe('winter');
  expect(seasonOf(0, 'vacation')).toBe('summer');
  expect(seasonOf(1, 'vacation')).toBe('winter');
  expect(seasonOf(2, 'clubFair')).toBe('spring');
});

test('피로와 멘탈에 따라 평소 표정이 다르다', () => {
  expect(faceOf(calm)).toBe('normal');
  expect(faceOf({ ...calm, mental: 80 })).toBe('happy');
  expect(faceOf({ ...calm, mental: 80, fatigue: 70 })).toBe('tired');
  expect(faceOf({ ...calm, menhera: true })).toBe('tired');
});

test('행동마다 동작이 있고 뜻밖의 일에는 놀란다', () => {
  expect(clipOf({ type: 'exercise' })).toBe('exercise');
  expect(clipOf({ type: 'assignment', mode: 'direct' })).toBe('write');
  expect(clipOf({ type: 'next' })).toBeUndefined();
  const state = calm as never;
  expect(reactionOf({ type: 'exercise' }, [], state)).toBe('proud');
  expect(reactionOf({ type: 'exercise' }, [{ type: 'buddy' }], state)).toBe('surprised');
});
