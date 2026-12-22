// 엔딩 도감 (D37, D121). 진행 저장과 따로 둔다. 형식: `1.<체크섬>.<본 엔딩 비트>.<클리어 횟수>`
import { ENDINGS } from '../data/endings';
import { checksum } from './save';
import type { Dex, EndingId } from './types';

export const emptyDex = (): Dex => ({ seen: [], clears: 0 });

/** 판이 끝났을 때 한 번 부른다. */
export const addEnding = (dex: Dex, ending: EndingId): Dex => ({
  seen: ENDINGS.filter((e) => e.id === ending || dex.seen.includes(e.id)).map((e) => e.id),
  clears: dex.clears + 1,
});

const sum = (body: string) => checksum(`cbnu-dex.${body}`);

export function encodeDex(dex: Dex): string {
  const bits = ENDINGS.reduce((acc, e, i) => (dex.seen.includes(e.id) ? acc | (1 << i) : acc), 0);
  const body = `${bits}.${dex.clears}`;
  return `1.${sum(body)}.${body}`;
}

/** 없거나 망가진 값이면 빈 도감 */
export function decodeDex(raw: string | null): Dex {
  const match = /^1\.([0-9a-f]{8})\.((\d{1,6})\.(\d{1,6}))$/.exec(raw ?? '');
  if (!match || sum(match[2]) !== match[1]) return emptyDex();
  return { seen: ENDINGS.filter((_, i) => Number(match[3]) & (1 << i)).map((e) => e.id), clears: Number(match[4]) };
}
