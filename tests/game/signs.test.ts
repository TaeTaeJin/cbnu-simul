import { expect, test } from 'vitest';
import { grouped } from '../../src/game/recordText';
import { signs } from '../../src/game/signs';

test('비용과 이득을 나눈다. 피로는 늘면 손해다', () => {
  expect(signs('머니-3 AP+2').map((s) => [s.text, s.good])).toEqual([['머니-3', false], ['AP+2', true]]);
  expect(signs('머니+20 피로+6').map((s) => s.good)).toEqual([true, false]);
  expect(signs('피로-30 AI 활용+1').map((s) => [s.text, s.good])).toEqual([['피로-30', true], ['AI 활용+1', true]]);
  expect(signs('직군 태그+12')[0].text).toBe('직군 태그+12');
  expect(signs('학습 능력+1 논리적 사고+2').map((s) => s.text)).toEqual(['학습 능력+1', '논리적 사고+2']);
  expect(signs('객체지향 프로그래밍 (C++)')).toEqual([]);
});

test('같은 선택은 횟수로 묶는다', () => {
  expect(grouped(['휴식', '운동', '휴식'])).toBe('휴식 ×2, 운동');
});
