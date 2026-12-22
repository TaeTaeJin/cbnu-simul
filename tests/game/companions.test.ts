import { expect, test } from 'vitest';
import { assignmentCourse, newGame } from '../../src/core';
import type { GameState } from '../../src/core/types';
import { COURSES } from '../../src/data/courses';
import { buddyLine, companionOf, COMPANIONS, meetings } from '../../src/game/companions';

test('팀 과목에서 화면에 나온 동료가 meetings()가 센 동료다', () => {
  const teams = COURSES.flatMap((c, course) => (c.team ? [course] : []));
  for (let seed = 0; seed < 20; seed++) {
    for (const course of teams) {
      const state: GameState = { ...newGame(seed), semester: COURSES[course].semester, phase: 'turn1', courses: [{ course } as GameState['courses'][number]] };
      expect(assignmentCourse(state)).toBe(course);
      // 행동으로 상태가 바뀌어도(log, 다시 듣는 학기) 같은 과목은 같은 사람이다
      const shown = buddyLine({ ...state, log: ['e', 'e'], semester: 7 }, assignmentCourse(state)).name;
      const count = meetings({ ...state, history: [{ course, score: 70, retake: false }] });
      expect(shown).toBe(COMPANIONS[count.indexOf(1)].name);
    }
  }
});

test('과목이 없는 만남은 그 턴 동안 같은 사람이다', () => {
  const state: GameState = { ...newGame(3), semester: 4, phase: 'turn2' };
  expect(companionOf({ ...state, log: ['e', 'l', 'r'], ap: 0 })).toBe(companionOf(state));
});

test('받아들인 친구의 제안은 화면에 나온 사람으로 센다', () => {
  for (let seed = 0; seed < 20; seed++) {
    const state: GameState = { ...newGame(seed), semester: 2, phase: 'turn2', log: [] };
    const next: GameState = { ...state };
    next.log = Array.from({ length: 2 * 3 + 2 }, (_, i) => (i === 2 * 3 + 1 ? 'T0' : ''));
    expect(meetings(next).indexOf(1)).toBe(companionOf(state));
  }
});
