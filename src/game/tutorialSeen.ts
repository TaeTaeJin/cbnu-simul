// 튜토리얼을 봤는지는 진행 저장과 별도 쿠키에 둔다(D71).
import type { ExamMode } from '../core/types';
import { readCookie, writeCookie } from '../platform/cookie';

const seen = new Set<string>(); // 쿠키가 꺼져 있어도 이번 접속에서는 다시 띄우지 않는다
const has = (name: string): boolean => seen.has(name) || readCookie(name) === '1';
const mark = (name: string): void => {
  seen.add(name);
  writeCookie(name, '1');
};

export const tutorialSeen = (): boolean => has('cbnu_tutorial');
export const markTutorialSeen = (): void => mark('cbnu_tutorial');
/** 시험 방식마다 처음 한 번 안내한다(D148). 탄막은 예전 이름을 그대로 쓴다 */
const guideName = (mode: ExamMode): string => (mode === 'dodge' ? 'cbnu_battle_guide' : `cbnu_battle_guide_${mode}`);
export const battleGuideSeen = (mode: ExamMode): boolean => has(guideName(mode));
export const markBattleGuideSeen = (mode: ExamMode): void => mark(guideName(mode));
