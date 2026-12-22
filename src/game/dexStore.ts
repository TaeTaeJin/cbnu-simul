// 엔딩 도감의 저장(D121). 진행 저장과 다른 쿠키라 새 게임을 해도 남는다.
import { addEnding, decodeDex, encodeDex } from '../core';
import type { Dex, EndingId } from '../core/types';
import { readCookie, writeCookie, type CookieJar } from '../platform/cookie';

const KEY = 'cbnu_dex';

export const loadDex = (jar?: CookieJar): Dex => decodeDex(readCookie(KEY, jar));

export const recordEnding = (ending: EndingId, jar?: CookieJar): boolean =>
  writeCookie(KEY, encodeDex(addEnding(loadDex(jar), ending)), jar);
