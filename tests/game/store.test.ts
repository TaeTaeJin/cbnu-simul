import { expect, test } from 'vitest';
import { newGame, reduce } from '../../src/core';
import { loadSave, saveGame } from '../../src/game/store';
import type { CookieJar } from '../../src/platform/cookie';

function jar(): CookieJar {
  let value = '';
  return {
    path: '/',
    secure: false,
    doc: {
      get cookie() {
        return value;
      },
      set cookie(line: string) {
        value = line.split('; ')[0];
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
  cookies.doc.cookie = `${cookies.doc.cookie}x`;
  expect(loadSave(cookies)).toEqual({ notice: '저장이 손상되었습니다. 새 게임을 시작해 주세요.' });
});
