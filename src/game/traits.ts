// 입학 특성의 해금 (D161). 도감에 남은 엔딩으로 정해 따로 저장하지 않는다.
import type { Dex, EndingId, TraitId } from '../core/types';
import { ENDINGS } from '../data/endings';
import { TRAITS } from '../data/traits';

const IDS = Object.keys(TRAITS) as TraitId[];

export const traitOpen = (id: TraitId, { seen }: Pick<Dex, 'seen'>): boolean =>
  !TRAITS[id].by.length || TRAITS[id].by.some((ending) => seen.includes(ending));

/** 이 엔딩으로 열리는 특성 */
export const traitOf = (ending: EndingId): TraitId => IDS.find((id) => TRAITS[id].by.includes(ending))!;

/** 처음 보는 엔딩이라 새로 열리는 특성. 이미 열려 있었으면 null */
export function newTrait(before: Pick<Dex, 'seen'>, ending: EndingId): TraitId | null {
  const id = traitOf(ending);
  return traitOpen(id, before) ? null : id;
}

/** 잠긴 특성의 안내. 엔딩 이름은 도감처럼 가리고 힌트만 준다 */
export const traitHint = (id: TraitId): string => ENDINGS.find((e) => e.id === TRAITS[id].by[0])?.hint ?? '';
