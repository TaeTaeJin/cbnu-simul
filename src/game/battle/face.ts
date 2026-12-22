// 보스의 눈과 입. stage 0 화남, 1 놀람, 2 지침.
import { px, type G } from '../art';

export const eyes = (g: G, x: number, y: number, gap: number, stage: number, color = '#8fe0d0') => {
  // 0 화난 눈썹, 1 놀람, 2 감긴 눈
  for (const side of [-1, 1]) {
    const at = x + side * gap - 6;
    if (stage === 2) px(g, color, at - 2, y + 4, 16, 4);
    else {
      px(g, color, at, y, 12, stage === 1 ? 14 : 10);
      px(g, '#1b1420', at + 4, y + (stage === 1 ? 6 : 4), 4, 4);
      if (stage === 0) px(g, color, at + (side < 0 ? 4 : -4), y - 6, 12, 4);
    }
  }
};
export const mouth = (g: G, x: number, y: number, stage: number, color = '#8fe0d0') => {
  if (stage === 2) {
    for (let i = 0; i < 5; i++) px(g, color, x - 14 + i * 6, y + (i % 2) * 4, 6, 4);
  } else px(g, color, x - (stage === 1 ? 6 : 16), y, stage === 1 ? 12 : 32, stage === 1 ? 8 : 4);
};
