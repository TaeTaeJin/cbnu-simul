import { describe, expect, test } from 'vitest';
import { COURSES } from '../../src/data/courses';
import { newGame } from '../../src/core';
import type { GameState } from '../../src/core';
import { semesterReview } from '../../src/game/review';

const index = (id: string) => COURSES.findIndex((c) => c.id === id);
/** 2-1을 마친 성적 화면. 두 과목의 최종 점수가 score다 */
function graded(score: number, over: Partial<GameState> = {}): GameState {
  const base = newGame(1);
  const ids = ['data_structures', 'computer_arch'].map(index);
  return {
    ...base, semester: 2, phase: 'grades', personality: 'intro',
    courses: ids.map((course) => ({ course, readiness: 60, prep: 60, assignment: 80, midterm: score, final: score }) as GameState['courses'][number]),
    history: ids.map((course) => ({ course, score, retake: false })),
    ...over,
  };
}

describe('학기 돌아보기 (M6)', () => {
  test('잘한 점, 모자란 점 순서로 두세 문장', () => {
    const lines = semesterReview(graded(92));
    expect(lines.length).toBeGreaterThanOrEqual(2);
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines[0]).toContain('시험을 잘 봤어요');
    expect(lines[1]).toMatch(/^(하지만|다만)/);
  });

  test('F가 있으면 계절학기를, 과제를 안 냈으면 과제를 권한다', () => {
    expect(semesterReview(graded(30))[1]).toContain('자료구조 외 1과목이 F');
    const s = graded(80);
    s.courses[0].assignment = 0;
    expect(semesterReview(s)[1]).toContain('과제를 1번 안 냈어요');
  });

  test('이번 학기에 듣지 않은 과목의 성적은 섞지 않는다', () => {
    const s = graded(92);
    s.history = [{ course: index('basic_prog'), score: 20, retake: false }, ...s.history];
    expect(semesterReview(s)[0]).toContain('잘 봤어요');
    expect(semesterReview(s).join()).not.toContain('F예요');
  });
});
