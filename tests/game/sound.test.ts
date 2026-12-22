import { expect, test } from 'vitest';
import { SONGS, parseLevel, pitch } from '../../src/game/sound';

test('음량은 처음에 작게, 저장한 값이 이상하면 처음 값', () => {
  expect(parseLevel(null)).toBe(1);
  expect(parseLevel('0')).toBe(0);
  expect(parseLevel('3')).toBe(3);
  expect(parseLevel('9')).toBe(1);
  expect(parseLevel('')).toBe(1);
});

test('곡의 음 이름은 모두 높이로 바뀌고, 낮은 줄은 높은 줄의 절반 길이다', () => {
  expect(pitch('A4')).toBe(440);
  expect(pitch('-')).toBe(0);
  for (const { lead, bass } of Object.values(SONGS)) {
    const notes = lead.split(' ');
    for (const name of [...notes, ...bass.split(' ')]) expect(Number.isFinite(pitch(name)), name).toBe(true);
    expect(bass.split(' ').length * 2).toBe(notes.length);
  }
});
