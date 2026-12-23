// 진행 저장(쿠키 1슬롯). 직렬화와 체크섬은 코어가 한다.
import { decodeSave, encodeSave } from '../core';
import type { GameState } from '../core/types';
import { readCookie, removeCookie, writeCookie, type CookieJar } from '../platform/cookie';

const KEY = 'cbnu_save';
/** 쿠키 하나는 4KB까지라 넘치는 저장은 둘로 나눈다(D151). 체크섬은 합친 글에 걸려 있다 */
const REST = 'cbnu_save2';
const PART = 3500;

export interface SaveSlot {
  state?: GameState; // 이어할 수 있는 저장
  notice?: string; // 저장이 있지만 쓸 수 없을 때
}

export function loadSave(jar?: CookieJar): SaveSlot {
  const raw = readCookie(KEY, jar);
  if (raw === null) return {};
  const result = decodeSave(raw + (readCookie(REST, jar) ?? ''));
  if (result.ok) return { state: result.state };
  return {
    notice: result.reason === 'version'
      ? '다른 버전의 저장이 있습니다. 새로고침해 주세요.'
      : '저장이 손상되었습니다. 새 게임을 시작해 주세요.',
  };
}

export function saveGame(state: GameState, jar?: CookieJar): boolean {
  const raw = encodeSave(state);
  const rest = raw.slice(PART);
  // 뒷부분부터 쓴다. 못 쓰면 앞부분을 건드리지 않아 옛 저장이 남는다
  const kept = rest ? writeCookie(REST, rest, jar) : readCookie(REST, jar) === null || removeCookie(REST, jar);
  return kept && writeCookie(KEY, raw.slice(0, PART), jar);
}

/** 저장 실패 표시. 장면이 바뀌어도 남도록 DOM에 둔다. */
export function showSaveStatus(ok: boolean): void {
  const id = 'save-warning';
  const old = document.getElementById(id);
  if (ok) return old?.remove();
  if (old) return;
  const badge = document.createElement('div');
  badge.id = id;
  badge.textContent = '저장 안 됨: 브라우저의 쿠키 설정을 확인해 주세요.';
  badge.style.cssText = 'position:fixed;left:0;bottom:0;padding:4px 8px;background:#b3213f;color:#fff;font:14px sans-serif';
  document.body.append(badge);
}
