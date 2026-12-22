import { expect, test } from 'vitest';
import { COURSES } from '../../src/data/courses';
import { shortName } from '../../src/game/names';

/** 한글을 1로 센 대략의 글 너비 */
const width = (text: string) => [...text].reduce((sum, c) => sum + (c.charCodeAt(0) < 0x2000 ? 0.55 : 1), 0);

test('줄인 과목명은 버튼 한 줄에 들어가고 서로 구별된다', () => {
  for (const { name } of COURSES) expect(width(shortName(name)), name).toBeLessThanOrEqual(8);
  const same = new Set(COURSES.filter((c) => c.name.startsWith('일반교양')).map((c) => c.name));
  const names = [...new Set(COURSES.map((c) => c.name))];
  expect(new Set(names.map(shortName)).size).toBe(names.length - (same.size - 1));
});
