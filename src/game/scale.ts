export const WIDTH = 640;
export const HEIGHT = 360;

/** 실제 화면 픽셀 기준 정수배가 되는 CSS zoom 값 (D36, 04 §8). */
export function integerZoom(winW: number, winH: number, dpr: number): number {
  return Math.max(1, Math.floor(Math.min(Math.ceil(winW * dpr) / WIDTH, Math.ceil(winH * dpr) / HEIGHT))) / dpr;
}
