import { expect, test } from 'vitest';
import { newGame, reduce } from '../../src/core';
import { loadSave, saveGame } from '../../src/game/store';
import type { CookieJar } from '../../src/platform/cookie';

function jar(): CookieJar {
  const values = new Map<string, string>();
  return {
    path: '/',
    secure: false,
    doc: {
      get cookie() {
        return [...values].map(([k, v]) => `${k}=${v}`).join('; ');
      },
      set cookie(line: string) {
        const [pair, ...options] = line.split('; ');
        const at = pair.indexOf('=');
        if (options.includes('Max-Age=0')) values.delete(pair.slice(0, at));
        else values.set(pair.slice(0, at), pair.slice(at + 1));
      },
    },
  };
}

test('저장한 상태를 그대로 이어한다', () => {
  const cookies = jar();
  expect(loadSave(cookies)).toEqual({});
  const state = reduce(newGame(7), { type: 'next' }).state;
  expect(saveGame(state, cookies)).toBe(true);
  expect(loadSave(cookies).state).toEqual(state);
});

test('손상된 저장은 이어하기 대신 안내', () => {
  const cookies = jar();
  saveGame(newGame(7), cookies);
  cookies.doc.cookie = `${cookies.doc.cookie}x; Path=/`;
  expect(loadSave(cookies)).toEqual({ notice: '저장이 손상되었습니다. 새 게임을 시작해 주세요.' });
});

test('긴 저장은 쿠키 두 개에 나눠 담고, 짧아지면 하나로 돌아간다 (D151)', () => {
  const cookies = jar();
  const long = { ...newGame(7), log: Array.from({ length: 24 }, (_, i) => `${Math.floor(i / 3)}${i % 3}${'f1d0'.repeat(45)}`) };
  expect(saveGame(long, cookies)).toBe(true);
  const parts = cookies.doc.cookie.split('; ');
  expect(parts).toHaveLength(2);
  for (const part of parts) expect(part.length).toBeLessThan(4000);
  expect(saveGame(newGame(7), cookies)).toBe(true);
  expect(cookies.doc.cookie.split('; ')).toHaveLength(1);
  expect(loadSave(cookies).state).toEqual(newGame(7));
});
