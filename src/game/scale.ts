export const WIDTH = 640;
export const HEIGHT = 360;

/** 실제 화면 픽셀 기준 0.5배 단위가 되는 CSS zoom 값. 작은 창에서도 1배 아래로 줄이지 않는다 (D92, 04 §8). */
export function screenZoom(winW: number, winH: number, dpr: number): number {
  const fit = Math.min(Math.ceil(winW * dpr) / WIDTH, Math.ceil(winH * dpr) / HEIGHT);
  return Math.max(1, Math.floor(fit * 2) / 2) / dpr;
}

/** 캔버스의 배율과 자리. 자리는 실제 픽셀에 맞추고, copy는 겹칠 사본의 정수 배율이다(정수배면 0, 사본 없음). */
export function placeCanvas(winW: number, winH: number, dpr: number): { zoom: number; left: number; top: number; copy: number } {
  const zoom = screenZoom(winW, winH, dpr);
  const scale = Math.round(zoom * dpr * 2) / 2;
  const at = (win: number, size: number) => Math.round((win * dpr - size * scale) / 2) / dpr;
  return { zoom, left: at(winW, WIDTH), top: at(winH, HEIGHT), copy: Number.isInteger(scale) ? 0 : Math.ceil(scale) };
}
