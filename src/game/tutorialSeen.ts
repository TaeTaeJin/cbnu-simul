// 튜토리얼을 봤는지는 진행 저장과 별도 쿠키에 둔다(D71).
import { readCookie, writeCookie } from '../platform/cookie';

const seen = new Set<string>(); // 쿠키가 꺼져 있어도 이번 접속에서는 다시 띄우지 않는다
const has = (name: string): boolean => seen.has(name) || readCookie(name) === '1';
const mark = (name: string): void => {
  seen.add(name);
  writeCookie(name, '1');
};

export const tutorialSeen = (): boolean => has('cbnu_tutorial');
export const markTutorialSeen = (): void => mark('cbnu_tutorial');
export const battleGuideSeen = (): boolean => has('cbnu_battle_guide');
export const markBattleGuideSeen = (): void => mark('cbnu_battle_guide');
