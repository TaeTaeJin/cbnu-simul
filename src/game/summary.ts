import type { GameState } from '../core/types';
import { COURSES } from '../data/courses';
import { ABILITY, EXP, JOB, shortName } from './names';

export interface Change {
  text: string;
  good: boolean;
}

/** 행동 전후 상태의 차이. 화면에 보이는 반올림 값끼리 비교한다. */
export function changes(before: GameState, after: GameState): Change[] {
  const parts: Change[] = [];
  const diff = (name: string, a: number, b: number, upIsGood = true) => {
    const d = Math.round(b) - Math.round(a);
    if (d) parts.push({ text: `${name} ${d > 0 ? '+' : ''}${d}`, good: d > 0 === upIsGood });
  };
  diff('멘탈', before.mental, after.mental);
  diff('피로', before.fatigue, after.fatigue, false);
  diff('머니', before.money, after.money);
  after.courses.forEach((p) => {
    const old = before.courses.find((o) => o.course === p.course);
    if (!old) return;
    const name = shortName(COURSES[p.course].name);
    if (p.assignment !== old.assignment) parts.push({ text: `${name} 과제 ${Math.round(p.assignment!)}점`, good: true });
    if (p.readiness !== null) diff(`${name} 준비도`, old.readiness!, p.readiness);
  });
  for (const id of Object.keys(ABILITY) as (keyof typeof ABILITY)[]) diff(ABILITY[id], before.abilities[id], after.abilities[id]);
  for (const id of Object.keys(EXP) as (keyof typeof EXP)[]) diff(EXP[id], before.exp[id], after.exp[id]);
  for (const id of Object.keys(JOB) as (keyof typeof JOB)[]) diff(`${JOB[id]} 태그`, before.jobTags[id], after.jobTags[id]);
  if (after.menhera !== before.menhera) {
    parts.push({ text: after.menhera ? '스트레스 과부하 상태가 됐다' : '스트레스 과부하가 풀렸다', good: !after.menhera });
  }
  return parts;
}

export const summarize = (before: GameState, after: GameState): string =>
  changes(before, after).map((c) => c.text).join(' · ');
