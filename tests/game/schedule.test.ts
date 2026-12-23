import { expect, test } from 'vitest';
import { schedule } from '../../src/game/schedule';

test('남은 턴은 지금 턴을 포함해 센다', () => {
  expect(schedule({ semester: 0, phase: 'turn1', half: 1 }).turnsLeft).toBe(32);
  expect(schedule({ semester: 0, phase: 'turn2', half: 1 }).turnsLeft).toBe(30);
  expect(schedule({ semester: 7, phase: 'turn2', half: 2 }).turnsLeft).toBe(1);
});

test('이번 학기의 남은 단계와 앞으로의 일정', () => {
  const s = schedule({ semester: 3, phase: 'turn2', half: 1 });
  expect(s.remaining).toBe('행동 턴 3~4 → 기말고사 → 성적 → 방학');
  expect(s.semesters.map((x) => x.status)).toEqual(['done', 'done', 'done', 'now', 'later', 'later', 'later', 'later']);
  expect(s.upcoming).toHaveLength(5);
  expect(schedule({ semester: 7, phase: 'turn1', half: 1 }).upcoming).toEqual(['4-2 끝: 졸업 판정(130학점)']);
});
