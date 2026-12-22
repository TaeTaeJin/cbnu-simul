// 연필 모양 마우스 포인터(D97). 누를 수 있는 곳에서는 지우개가 아닌 밝은 연필에 별이 붙는다.
const base = import.meta.env.BASE_URL;
export const PENCIL = `url("${base}pencil.svg") 2 22, auto`;
export const POINT = `url("${base}pencil-point.svg") 2 22, pointer`;
