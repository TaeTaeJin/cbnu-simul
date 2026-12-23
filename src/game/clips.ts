// 행동을 하는 짧은 동작(D97). 2px 격자, 글은 캔버스에 그려 점검 도구의 Text에 잡히지 않는다.
import { blob, noise, px, type G } from './art';
import type { Clip } from './look';

export const CLIP = { w: 176, h: 112, ms: 1500 };

const CAPTION: Record<Clip, string> = {
  study: '공부 중', code: '코딩 중', write: '과제 푸는 중', ai: 'AI에게 맡기는 중', exercise: '운동 중',
  cafe: '커피 충전', club: '동아리 모임', work: '아르바이트 중', rest: '쉬는 중', leisure: '노는 중', shop: '구입!',
};

function say(g: G, text: string, x: number, y: number, color: string, size = 12): void {
  g.font = `${size}px Galmuri11, sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(text, x, y);
}

/** t는 시작하고 흐른 초. */
export function drawClip(g: G, clip: Clip, t: number): void {
  const beat = Math.floor(t * 8);
  px(g, '#ffd94f', 0, 0, CLIP.w, CLIP.h);
  px(g, '#2c0a16', 4, 4, CLIP.w - 8, CLIP.h - 8);
  if (clip === 'study') { // 책장이 넘어간다
    px(g, '#8a3b35', 36, 28, 104, 56);
    px(g, '#fffdf3', 40, 30, 46, 50);
    px(g, '#fffdf3', 90, 30, 46, 50);
    for (let i = 0; i < 6; i++) {
      px(g, '#9aa6b2', 46, 38 + i * 7, 32 - (i % 3) * 6, 2);
      px(g, '#9aa6b2', 96, 38 + i * 7, 30 - ((i + 1) % 3) * 6, 2);
    }
    const u = (t * 2.2) % 1;
    const width = Math.abs(1 - 2 * u) * 46;
    px(g, '#f1e8d2', u < 0.5 ? 88 : 88 - width, 28 - Math.sin(u * Math.PI) * 8, width, 52);
  } else if (clip === 'code') { // 코드와 타자 치는 손
    px(g, '#1b2a3a', 34, 12, 108, 56);
    for (let i = 0; i < 6; i++) {
      const shown = Math.max(0, Math.min(1, t * 7 - i));
      px(g, ['#ffd94f', '#8fe0d0', '#f29db0'][i % 3], 42 + (i % 3) * 8, 20 + i * 8, shown * (40 + noise(i) * 44), 4);
    }
    px(g, '#c9ccd4', 44, 76, 88, 12);
    for (let i = 0; i < 10; i++) px(g, '#6b7080', 48 + i * 8, 80, 4, 4);
    px(g, '#f3c3a2', 56, beat % 2 ? 72 : 78, 18, 10);
    px(g, '#f3c3a2', 102, beat % 2 ? 78 : 72, 18, 10);
  } else if (clip === 'write') { // 연필이 답을 적는다
    px(g, '#fffdf3', 40, 16, 96, 72);
    for (let i = 0; i < 4; i++) {
      const shown = Math.max(0, Math.min(1, t * 5 - i));
      px(g, '#3a2b28', 50, 30 + i * 14, shown * (70 - (i % 2) * 18), 4);
    }
    const row = Math.min(3, Math.floor(t * 5));
    const tip = 50 + ((t * 5) % 1) * 60;
    for (let i = 0; i < 6; i++) px(g, '#f2b632', tip + i * 4, 28 + row * 14 - i * 4, 6, 6);
    px(g, '#ef8fa0', tip + 24, 4 + row * 14, 6, 6);
  } else if (clip === 'ai') { // 칩이 혼자 일한다
    px(g, '#1f4a52', 62, 24, 52, 52);
    for (let i = 0; i < 4; i++) {
      px(g, '#8fe0d0', 52, 30 + i * 12, 10, 4);
      px(g, '#8fe0d0', 114, 30 + i * 12, 10, 4);
    }
    say(g, 'AI', 88, 56, '#bff2e6', 16);
    for (let i = 0; i < 3; i++) if (beat % 4 > i) blob(g, '#8fe0d0', 132 + i * 10, 50, 4);
  } else if (clip === 'exercise') { // 역기를 든다
    const lift = Math.abs(Math.sin(t * 5)) * 22;
    px(g, '#f3c3a2', 78, 54, 20, 18);
    px(g, '#b3213f', 76, 70, 24, 18);
    px(g, '#f3c3a2', 68, 46 - lift / 2, 8, 28 + lift / 2);
    px(g, '#f3c3a2', 100, 46 - lift / 2, 8, 28 + lift / 2);
    px(g, '#c9ccd4', 36, 40 - lift, 104, 6);
    for (const x of [30, 134]) px(g, '#4a5064', x, 28 - lift, 12, 30);
    if (lift > 16) say(g, '흡!', 140, 82, '#ffd94f');
  } else if (clip === 'cafe') { // 커피 김
    px(g, '#fffdf3', 68, 48, 38, 36);
    px(g, '#fffdf3', 106, 54, 12, 20);
    px(g, '#2c0a16', 106, 60, 6, 8);
    px(g, '#7a4a30', 72, 52, 30, 8);
    for (let i = 0; i < 9; i++) {
      const u = (t * 1.1 + i / 9) % 1;
      px(g, '#e8d9c5', 76 + (i % 3) * 10 + Math.sin(u * 7 + i) * 5, 44 - u * 32, 4, 4);
    }
  } else if (clip === 'club') { // 동아리원들의 말풍선
    [[40, '#4a6fa5', 'ㅋㅋ'], [88, '#b3546c', '이거!'], [136, '#7aa05a', '좋아']].forEach(([x, color, word], i) => {
      const at = x as number;
      px(g, color as string, at - 14, 68, 28, 22);
      px(g, '#f3c3a2', at - 10, 50, 20, 18);
      px(g, '#2f1a24', at - 12, 44, 24, 8);
      px(g, '#2f1a24', at - 5, 56, 4, 4);
      px(g, '#2f1a24', at + 3, 56, 4, 4);
      if (t > i * 0.22) {
        px(g, '#fffdf3', at - 20, 12 + (i % 2) * 4, 40, 22);
        px(g, '#fffdf3', at - 4, 34 + (i % 2) * 4, 8, 6);
        say(g, word as string, at, 28 + (i % 2) * 4, '#32101c');
      }
    });
  } else if (clip === 'work') { // 동전이 쌓인다
    px(g, '#8a5a40', 34, 74, 108, 14);
    const coins = Math.min(8, 1 + Math.floor(t * 9));
    for (let i = 0; i < coins; i++) {
      const x = 56 + (i % 3) * 28;
      px(g, '#e0a92c', x, 66 - Math.floor(i / 3) * 8, 20, 6);
      px(g, '#ffe98a', x, 66 - Math.floor(i / 3) * 8, 20, 2);
    }
    px(g, '#ffd94f', 136, 20 + ((beat * 4) % 24), 8, 8);
  } else if (clip === 'rest') { // 베개에서 잔다
    px(g, '#f0e6e0', 40, 56, 40, 20);
    px(g, '#f3c3a2', 50, 48, 22, 18);
    px(g, '#2f1a24', 48, 42, 26, 8);
    px(g, '#2f1a24', 56, 58, 10, 2);
    px(g, '#b3546c', 72, 60, 70, 24);
    px(g, '#c96b82', 72, 60, 70, 8);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.8 + i / 3) % 1;
      say(g, 'z', 86 + u * 44, 46 - u * 30, '#cfd4ff', 12 + i * 3);
    }
  } else if (clip === 'leisure') { // 풍선과 음표
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.7 + i / 3) % 1;
      blob(g, ['#b3213f', '#4a6fa5', '#ffd94f'][i], 52 + i * 36, 70 - u * 34, 12);
      px(g, '#c9b49c', 52 + i * 36, 82 - u * 34, 2, 12);
      say(g, i % 2 ? '♪' : '♬', 36 + i * 52, 40 - u * 16, '#fff0f2', 16);
    }
  } else { // 장바구니
    px(g, '#d98c4a', 64, 40, 48, 44);
    px(g, '#e9a766', 64, 40, 12, 44);
    px(g, '#8a4b22', 74, 30, 4, 14);
    px(g, '#8a4b22', 98, 30, 4, 14);
    px(g, '#8a4b22', 74, 28, 28, 4);
    for (let i = 0; i < 4; i++) if (beat % 4 >= i) say(g, '✦', 40 + i * 32, 28 + (i % 2) * 44, '#ffd94f', 16);
  }
  say(g, CAPTION[clip], CLIP.w / 2, CLIP.h - 9, '#fff0f2');
}
