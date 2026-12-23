// 버튼 글의 비용과 이득(D94). "머니-3", "AP+2"처럼 적고 색을 나눈다.
import { ABILITY, EXP } from './names';

// 띄어쓰기가 있는 이름을 먼저 맞춰 본다
const SPACED = [...Object.values(ABILITY), ...Object.values(EXP), '직군 태그'].filter((name) => name.includes(' '));
const TOKEN = new RegExp(`(${[...SPACED, '[가-힣A-Za-z]+'].join('|')})([+-])\\d+`, 'g');

export interface Sign {
  start: number; // 줄 안의 위치
  text: string;
  good: boolean;
  color?: string; // 이득·손해가 아닌 강조
}

/** 보스전 버튼의 강조(D148): 예상 피해는 노랑, 상성은 초록·빨강, 조각은 파랑 */
const BATTLE: [RegExp, string][] = [
  [/약 \d+( 피해)?/g, '#ffd94f'], [/▲(잘 먹힘)?/g, '#9ee6a8'], [/▼(안 먹힘)?|간파/g, '#ffa3a3'], [/조각 \+\d+%|강화 [\d.]+배/g, '#9fd0ff'],
];

/** 피로만 늘어나는 것이 손해다. */
export function signs(line: string): Sign[] {
  const marks = BATTLE.flatMap(([pattern, color]) => [...line.matchAll(pattern)].map((m): Sign => ({ start: m.index, text: m[0], good: color !== '#ffa3a3', color })));
  return [...[...line.matchAll(TOKEN)].map((m): Sign => ({
    start: m.index, text: m[0], good: (m[2] === '+') !== (m[1] === '피로'),
  })), ...marks];
}
