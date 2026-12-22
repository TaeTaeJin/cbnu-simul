import { expect, test } from 'vitest';
import { moveFocus } from '../../src/game/menu';

test('방향키는 격자 안에서만 움직인다', () => {
  expect(moveFocus(0, 'ArrowRight', 6, 3)).toBe(1);
  expect(moveFocus(1, 'ArrowDown', 6, 3)).toBe(4);
  expect(moveFocus(0, 'ArrowLeft', 6, 3)).toBe(0);
  expect(moveFocus(4, 'ArrowDown', 6, 3)).toBe(4);
  expect(moveFocus(2, 'a', 6, 3)).toBe(2);
});
