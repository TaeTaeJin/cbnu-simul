// 튜토리얼을 봤는지는 진행 저장과 별도 쿠키에 둔다(D71).
import { readCookie, writeCookie } from '../platform/cookie';

const NAME = 'cbnu_tutorial';
let seen = false; // 쿠키가 꺼져 있어도 이번 접속에서는 다시 띄우지 않는다

export const tutorialSeen = (): boolean => seen || readCookie(NAME) === '1';

export function markTutorialSeen(): void {
  seen = true;
  writeCookie(NAME, '1');
}
