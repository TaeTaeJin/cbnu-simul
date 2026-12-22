// 버튼 글의 비용과 이득(D94). "머니-3", "AP+2"처럼 적고 색을 나눈다.
import { ABILITY, EXP } from './names';

// 띄어쓰기가 있는 이름을 먼저 맞춰 본다
const SPACED = [...Object.values(ABILITY), ...Object.values(EXP), '직군 태그'].filter((name) => name.includes(' '));
const TOKEN = new RegExp(`(${[...SPACED, '[가-힣A-Za-z]+'].join('|')})([+-])\\d+`, 'g');

export interface Sign {
  start: number; // 줄 안의 위치
  text: string;
  good: boolean;
}

/** 피로만 늘어나는 것이 손해다. */
export function signs(line: string): Sign[] {
  return [...line.matchAll(TOKEN)].map((m) => ({
    start: m.index, text: m[0], good: (m[2] === '+') !== (m[1] === '피로'),
  }));
}
