import { GRADES } from '../data/balance';
import { COURSES } from '../data/courses';
import type { CourseRecord } from './types';

const row = (score: number) => GRADES.find(([min]) => score >= min)!;

export const gradePoint = (score: number): number => row(score)[2];

export const letterGrade = (score: number): string => row(score)[1];

/** 학점 가중 평점. P 교양은 빼고, 대상이 없으면 0. */
export function gpa(history: CourseRecord[]): number {
  let points = 0;
  let credits = 0;
  for (const { course, score } of history) {
    if (score === null) continue;
    points += gradePoint(score) * COURSES[course].credits;
    credits += COURSES[course].credits;
  }
  return credits ? points / credits : 0;
}

/** 이수 학점(D98). F는 빼고, 같은 과목은 한 번만 센다. P 교양은 포함한다. */
export function earnedCredits(history: CourseRecord[]): number {
  const passed = new Set(history.filter((h) => h.score === null || gradePoint(h.score) > 0).map((h) => h.course));
  return [...passed].reduce((sum, course) => sum + COURSES[course].credits, 0);
}
