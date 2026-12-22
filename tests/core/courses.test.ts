import { expect, test } from 'vitest';
import { COURSES } from '../../src/data/courses';

test('02의 전 과목이 있고 id가 겹치지 않는다', () => {
  expect(COURSES).toHaveLength(64);
  expect(new Set(COURSES.map((c) => c.id)).size).toBe(COURSES.length);
});

test.each(['ai', 'sw'] as const)('%s 전공의 보스전은 14회', (major) => {
  let count = 0;
  for (const c of COURSES) {
    if (c.reqFor && c.reqFor !== major) continue;
    if (c.boss) count += c.boss === 'both' ? 2 : 1;
  }
  expect(count).toBe(14);
});

// 02 §5의 전필·교양 열
test.each([
  [0, 3, 15], [1, 3, 12], [2, 6, 3], [3, 3, 3], [4, 6, 0], [5, 3, 0], [6, 2, 0], [7, 2, 0],
])('학기 %i: 전필 %i, 교양 %i 학점', (semester, req, gen) => {
  for (const major of ['ai', 'sw']) {
    const sum = (pick: (c: (typeof COURSES)[number]) => boolean) =>
      COURSES.filter((c) => c.semester === semester && pick(c)).reduce((a, c) => a + c.credits, 0);
    expect(sum((c) => c.kind === 'req' || c.reqFor === major)).toBe(req);
    expect(sum((c) => c.kind === 'gen')).toBe(gen);
  }
});
