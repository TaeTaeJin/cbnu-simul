// 화면의 움직임을 켜고 끈다(D97, D104). 탄막과 답안은 끄지 않는다. OS의 "움직임 줄이기"는 화면 전환만 끈다.
import { readCookie, writeCookie } from '../platform/cookie';

const NAME = 'cbnu_fx';
let on: boolean | undefined; // 쿠키가 꺼져 있어도 이번 접속에서는 유지한다

export const effectsOn = (): boolean => (on ??= readCookie(NAME) !== '0');

/** 효과를 끈 화면이 멈춰 있는 시각(초). 타자 글과 반짝임이 보이는 때를 골랐다. */
export const STILL = 7.3;

export function toggleEffects(): void {
  on = !effectsOn();
  writeCookie(NAME, on ? '1' : '0');
}
