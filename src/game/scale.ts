export const WIDTH = 640;
export const HEIGHT = 360;

/** 실제 화면 픽셀 기준 0.5배 단위가 되는 CSS zoom 값. 작은 창에서도 1배 아래로 줄이지 않는다 (D92, 04 §8). */
export function screenZoom(winW: number, winH: number, dpr: number): number {
  const fit = Math.min(Math.ceil(winW * dpr) / WIDTH, Math.ceil(winH * dpr) / HEIGHT);
  return Math.max(1, Math.floor(fit * 2) / 2) / dpr;
}
