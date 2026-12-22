// 진행 저장(쿠키 1슬롯). 직렬화와 체크섬은 코어가 한다.
import { decodeSave, encodeSave } from '../core';
import type { GameState } from '../core/types';
import { readCookie, writeCookie, type CookieJar } from '../platform/cookie';

const KEY = 'cbnu_save';

export interface SaveSlot {
  state?: GameState; // 이어할 수 있는 저장
  notice?: string; // 저장이 있지만 쓸 수 없을 때
}

export function loadSave(jar?: CookieJar): SaveSlot {
  const raw = readCookie(KEY, jar);
  if (raw === null) return {};
  const result = decodeSave(raw);
  if (result.ok) return { state: result.state };
  return {
    notice: result.reason === 'version'
      ? '다른 버전의 저장이 있습니다. 새로고침해 주세요.'
      : '저장이 손상되었습니다. 새 게임을 시작해 주세요.',
  };
}

export const saveGame = (state: GameState, jar?: CookieJar): boolean => writeCookie(KEY, encodeSave(state), jar);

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
