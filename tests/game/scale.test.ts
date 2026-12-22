import { expect, test } from 'vitest';
import { screenZoom } from '../../src/game/scale';

test('1280×720은 2배, 1920×1080은 3배', () => {
  expect(screenZoom(1280, 720, 1)).toBe(2);
  expect(screenZoom(1920, 1080, 1)).toBe(3);
});

test('0.5배 단위로 창을 채운다', () => {
  expect(screenZoom(1600, 900, 1)).toBe(2.5);
  expect(screenZoom(1536, 730, 1)).toBe(2);
  expect(screenZoom(1000, 600, 1)).toBe(1.5);
});

test('dpr이 있으면 실제 픽셀 기준', () => {
  expect(screenZoom(1280, 720, 1.5) * 1.5).toBe(3);
});

test('창이 작아도 1배 아래로 내려가지 않는다', () => {
  expect(screenZoom(320, 200, 1)).toBe(1);
});

test('1920×1080을 175%로 보면 CSS 크기가 정수로 잘려도 3배', () => {
  expect(screenZoom(1097, 617, 1.75) * 1.75).toBe(3);
});
