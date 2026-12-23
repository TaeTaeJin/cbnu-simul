import { expect, test } from 'vitest';
import { placeCanvas, screenZoom } from '../../src/game/scale';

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

test('정수배면 사본이 없고, 자리는 실제 픽셀에 맞는다', () => {
  expect(placeCanvas(1280, 800, 1.5)).toEqual({ zoom: 2, left: 0, top: 40, copy: 0 });
});

test('2.5배면 3배 사본을 겹치고, 자리가 실제 픽셀의 정수다', () => {
  const p = placeCanvas(1280, 665, 1.5);
  expect(p.zoom * 1.5).toBe(2.5);
  expect(p.copy).toBe(3);
  for (const v of [p.left, p.top]) expect(Math.abs(v * 1.5 - Math.round(v * 1.5))).toBeLessThan(1e-9);
});
