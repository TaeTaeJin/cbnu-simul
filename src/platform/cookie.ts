/** 쿠키 읽기·쓰기·지우기 (04 §10.6). 직렬화와 체크섬은 코어가 맡는다. */
const MAX_AGE = 400 * 24 * 60 * 60; // Chrome의 상한

export interface CookieJar {
  doc: { cookie: string };
  path: string;
  secure: boolean;
}

const browserJar = (): CookieJar => ({
  doc: document,
  path: import.meta.env.BASE_URL,
  secure: location.protocol === 'https:',
});

/** 없거나 쿠키에 접근할 수 없으면 null. */
export function readCookie(name: string, jar: CookieJar = browserJar()): string | null {
  try {
    const found = jar.doc.cookie.split('; ').find((pair) => pair.startsWith(`${name}=`));
    return found === undefined ? null : found.slice(name.length + 1);
  } catch {
    return null;
  }
}

function set(jar: CookieJar, pair: string, maxAge: number): void {
  try {
    jar.doc.cookie = `${pair}; Path=${jar.path}; Max-Age=${maxAge}; SameSite=Lax${jar.secure ? '; Secure' : ''}`;
  } catch {
    // 실패는 호출한 쪽이 다시 읽어서 확인한다
  }
}

/** 쓴 뒤 다시 읽어 저장됐는지 돌려준다. 쿠키 차단이나 4KB 초과면 false. */
export function writeCookie(name: string, value: string, jar: CookieJar = browserJar()): boolean {
  set(jar, `${name}=${value}`, MAX_AGE);
  return readCookie(name, jar) === value;
}

export function removeCookie(name: string, jar: CookieJar = browserJar()): boolean {
  set(jar, `${name}=`, 0);
  return readCookie(name, jar) === null;
}
