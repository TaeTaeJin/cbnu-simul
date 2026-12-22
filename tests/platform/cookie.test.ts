import { expect, test } from 'vitest';
import { readCookie, removeCookie, writeCookie, type CookieJar } from '../../src/platform/cookie';

/** 브라우저처럼 동작하는 document.cookie 흉내. 4096바이트를 넘으면 조용히 버린다. */
function fakeJar(options: { blocked?: boolean; secure?: boolean } = {}) {
  const store = new Map<string, string>();
  const writes: string[] = [];
  const doc = {
    get cookie() {
      return [...store].map(([k, v]) => `${k}=${v}`).join('; ');
    },
    set cookie(line: string) {
      writes.push(line);
      const [pair] = line.split('; ');
      const name = pair.slice(0, pair.indexOf('='));
      if (options.blocked || pair.length > 4096) return;
      if (line.includes('Max-Age=0')) store.delete(name);
      else store.set(name, pair.slice(name.length + 1));
    },
  };
  const jar: CookieJar = { doc, path: '/cbnu-simul/', secure: options.secure ?? true };
  return { jar, writes };
}

test('쓰고 읽고 지운다', () => {
  const { jar } = fakeJar();
  expect(readCookie('cbnu_save', jar)).toBeNull();
  expect(writeCookie('cbnu_save', '1.0a1b2c3d.eyJ9-_', jar)).toBe(true);
  expect(writeCookie('cbnu_dex', 'x', jar)).toBe(true);
  expect(readCookie('cbnu_save', jar)).toBe('1.0a1b2c3d.eyJ9-_');
  expect(removeCookie('cbnu_save', jar)).toBe(true);
  expect(readCookie('cbnu_save', jar)).toBeNull();
  expect(readCookie('cbnu_dex', jar)).toBe('x');
});

test('속성: Path, Max-Age 400일, SameSite=Lax, https일 때만 Secure', () => {
  const https = fakeJar();
  writeCookie('a', '1', https.jar);
  expect(https.writes[0]).toBe('a=1; Path=/cbnu-simul/; Max-Age=34560000; SameSite=Lax; Secure');
  const http = fakeJar({ secure: false });
  writeCookie('a', '1', http.jar);
  expect(http.writes[0]).not.toContain('Secure');
});

test('쿠키가 차단되거나 너무 크면 false', () => {
  expect(writeCookie('a', '1', fakeJar({ blocked: true }).jar)).toBe(false);
  const { jar } = fakeJar();
  writeCookie('a', 'old', jar);
  expect(writeCookie('a', 'x'.repeat(5000), jar)).toBe(false);
  expect(readCookie('a', jar)).toBe('old');
});

test('document.cookie가 예외를 던져도 죽지 않는다', () => {
  const doc = {
    get cookie(): string {
      throw new Error('SecurityError');
    },
    set cookie(_: string) {
      throw new Error('SecurityError');
    },
  };
  const jar: CookieJar = { doc, path: '/', secure: false };
  expect(readCookie('a', jar)).toBeNull();
  expect(writeCookie('a', '1', jar)).toBe(false);
});
