// 작은 효과를 켜고 끈다(D97). OS의 "움직임 줄이기"는 화면 전환만 끄고 여기는 건드리지 않는다.
import { readCookie, writeCookie } from '../platform/cookie';

const NAME = 'cbnu_fx';
let on: boolean | undefined; // 쿠키가 꺼져 있어도 이번 접속에서는 유지한다

export const effectsOn = (): boolean => (on ??= readCookie(NAME) !== '0');

export function toggleEffects(): void {
  on = !effectsOn();
  writeCookie(NAME, on ? '1' : '0');
}
