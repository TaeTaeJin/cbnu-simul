import type { GameState } from '../core/types';
import { COURSES } from '../data/courses';
import { ABILITY, EXP, JOB } from './names';

/** 행동 전후 상태의 차이를 한 줄로. 화면에 보이는 반올림 값끼리 비교한다. */
export function summarize(before: GameState, after: GameState): string {
  const parts: string[] = [];
  const diff = (name: string, a: number, b: number) => {
    const d = Math.round(b) - Math.round(a);
    if (d) parts.push(`${name} ${d > 0 ? '+' : ''}${d}`);
  };
  diff('멘탈', before.mental, after.mental);
  diff('피로', before.fatigue, after.fatigue);
  diff('머니', before.money, after.money);
  after.courses.forEach((p) => {
    const old = before.courses.find((o) => o.course === p.course);
    if (!old) return;
    const name = COURSES[p.course].name;
    if (p.assignment !== old.assignment) parts.push(`${name} 과제 ${Math.round(p.assignment!)}점`);
    if (p.readiness !== null) diff(`${name} 준비도`, old.readiness!, p.readiness);
  });
  for (const id of Object.keys(ABILITY) as (keyof typeof ABILITY)[]) diff(ABILITY[id], before.abilities[id], after.abilities[id]);
  for (const id of Object.keys(EXP) as (keyof typeof EXP)[]) diff(EXP[id], before.exp[id], after.exp[id]);
  for (const id of Object.keys(JOB) as (keyof typeof JOB)[]) diff(`${JOB[id]} 태그`, before.jobTags[id], after.jobTags[id]);
  if (after.menhera !== before.menhera) parts.push(after.menhera ? '멘헤라 상태가 됐다' : '멘헤라에서 회복했다');
  return parts.join(' · ');
}
