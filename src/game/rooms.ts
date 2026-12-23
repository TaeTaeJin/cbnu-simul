// docs/report/index.html의 room()·dorm()·cafe()·lecture()를 옮긴 그림. 2px 격자 (D39, D67).
// 아래 메뉴(y 248~)와 오른쪽 능력치 창(x 424~)에 가리지 않게 일부 위치를 옮겼다.
import { blob, drawCampus, drawHero, heroGender, noise, px, type G } from './art';
import type { Scenery } from './scenery';

const pick = (colors: string[], n: number): string => colors[Math.floor(noise(n) * colors.length)];

function text(g: G, s: string, x: number, y: number, color: string, size = 11, align: CanvasTextAlign = 'center'): void {
  g.font = `${size}px Galmuri11, sans-serif`;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(s, Math.round(x), Math.round(y));
}

function glow(g: G, rgb: string, x: number, y: number, r: number): void {
  const fill = g.createRadialGradient(x, y, 4, x, y, r);
  fill.addColorStop(0, `rgba(${rgb},.32)`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function library(g: G, t: number, down: boolean): void {
  px(g, '#5a3a30', 0, 0, 640, 410);
  for (let shelf = 0; shelf < 4; shelf++) {
    px(g, '#3a231d', shelf * 164 + 8, 16, 148, 200);
    for (let r = 0; r < 4; r++) {
      px(g, '#6f4a3a', shelf * 164 + 12, 58 + r * 48, 140, 6);
      for (let i = 0; i < 12; i++) {
        const h = 24 + noise(shelf * 50 + r * 13 + i) * 12;
        const color = pick(['#8a3b35', '#c98d5a', '#4b6b5e', '#d9c3a5', '#54162a'], i + r * 7 + shelf * 31);
        px(g, color, shelf * 164 + 16 + i * 11, 58 + r * 48 - h, 9, h);
      }
    }
  }
  px(g, '#4a2f27', 0, 240, 640, 170);
  drawHero(g, 280, 252, t, down, 1);
  px(g, '#9a6a4a', 150, 284, 340, 14);
  px(g, '#7a5038', 150, 298, 340, 10);
  px(g, '#3a231d', 164, 308, 10, 40);
  px(g, '#3a231d', 466, 308, 10, 40);
  px(g, '#2b6b52', 392, 240, 44, 14);
  px(g, '#c9a34a', 412, 254, 4, 30);
  g.fillStyle = `rgba(255,224,138,${0.16 + 0.03 * Math.sin(t * 1.3) + 0.02 * Math.sin(t * 3.1)})`;
  g.beginPath();
  g.moveTo(392, 254);
  g.lineTo(436, 254);
  g.lineTo(500, 284);
  g.lineTo(300, 284);
  g.fill();
  px(g, '#fff0f2', 320, 276, 44, 8);
  px(g, '#d9c3a5', 342, 276, 2, 8);
}

function clubRoom(g: G, t: number, down: boolean): void {
  px(g, '#e9b98a', 0, 0, 640, 410);
  for (let i = 0; i < 16; i++) px(g, '#dfa976', i * 40, 0, 2, 240);
  px(g, '#7c5138', 0, 240, 640, 170);
  for (let i = 0; i < 7; i++) px(g, '#6b4430', 0, 252 + i * 24, 640, 2);
  px(g, '#2d6e6a', 60, 88, 120, 80);
  px(g, '#38857f', 64, 92, 112, 72);
  text(g, '해커톤 모집!', 120, 122, '#fff');
  text(g, '회비 내라', 120, 144, '#ffe08a');
  px(g, '#5b3326', 240, 110, 110, 8);
  for (let i = 0; i < 9; i++) px(g, ['#b3213f', '#ffd94f', '#4a6fa5'][i % 3], 246 + i * 11, 86 + (i % 2) * 4, 8, 24 - (i % 2) * 4);
  px(g, '#8a3b35', 400, 150, 190, 70);
  px(g, '#b04c42', 400, 130, 190, 40);
  px(g, '#c86355', 408, 160, 84, 30);
  px(g, '#c86355', 498, 160, 84, 30);
  // 소파의 동아리원 둘
  [[30, '#4a6fa5'], [380, '#7aa05a']].forEach(([x, color], i) => {
    const b = Math.sin(t * 3 + i * 2) > 0 ? 0 : 2;
    const left = x as number;
    px(g, color as string, left - 12, 160 + b, 26, 30);
    px(g, '#f3c3a2', left - 10, 140 + b, 22, 20);
    px(g, '#3f2a20', left - 12, 134 + b, 26, 10);
    px(g, '#2f1a24', left - 4, 148 + b, 4, 4);
    px(g, '#2f1a24', left + 6, 148 + b, 4, 4);
  });
  drawHero(g, 280, 252, t, down, 1);
  px(g, '#5b3326', 230, 276, 220, 12);
  px(g, '#3f2a20', 240, 288, 8, 50);
  px(g, '#3f2a20', 432, 288, 8, 50);
  px(g, '#fff0f2', 330, 262, 50, 14);
  for (let i = 0; i < 5; i++) px(g, ['#b3213f', '#4a6fa5', '#ffd94f'][i % 3], 336 + i * 9, 264, 4, 4);
}

function dorm(g: G, t: number, down: boolean, mode: 'code' | 'ai' | 'sleepai' | 'sleep'): void {
  const sleeping = mode === 'sleep' || mode === 'sleepai';
  px(g, sleeping ? '#2b2a4c' : '#4a4468', 0, 0, 640, 410);
  // 창밖 밤하늘
  px(g, '#1a2140', 60, 86, 150, 104);
  px(g, '#e8d9c5', 54, 80, 162, 6);
  px(g, '#e8d9c5', 54, 190, 162, 8);
  px(g, '#e8d9c5', 132, 86, 4, 104);
  for (let i = 0; i < 14; i++) {
    if (Math.sin(t * 1.5 + i * 2) > -0.5) px(g, '#ffe9a8', 66 + noise(i) * 136, 92 + noise(i + 9) * 60, 2, 2);
  }
  blob(g, '#fff3c4', 186, 112, 10);
  for (let i = 0; i < 7; i++) px(g, '#101630', 60 + i * 21, 176 - noise(i + 3) * 26, 20, 14 + noise(i + 3) * 26);
  px(g, sleeping ? '#4a3a44' : '#6b5048', 0, 250, 640, 160);
  for (let i = 0; i < 7; i++) px(g, sleeping ? '#41333d' : '#5f463f', 0, 262 + i * 22, 640, 2);
  // 침대
  px(g, '#5b3a30', 20, 226, 220, 60);
  px(g, '#7a5040', 20, 226, 220, 8);
  px(g, '#f0e6e0', 28, 206, 56, 22);
  px(g, '#b3546c', 70, 212, 166, 34);
  px(g, '#c96b82', 70, 212, 166, 8);
  px(g, '#5b3a30', 14, 190, 12, 100);

  // 책상은 능력치 창에 가리지 않게 왼쪽으로 옮긴다
  g.save();
  g.translate(-110, 0);
  px(g, '#8a5e44', 330, 232, 270, 12);
  px(g, '#6b4632', 342, 244, 10, 70);
  px(g, '#6b4632', 578, 244, 10, 70);
  px(g, '#23202e', 420, 140, 124, 80);
  px(g, '#23202e', 472, 220, 20, 12);
  const on = mode !== 'sleep';
  const ai = mode === 'ai' || mode === 'sleepai';
  px(g, on ? (ai ? '#1f4a52' : '#1b2a3a') : '#171522', 426, 146, 112, 68);
  if (on) {
    if (ai) {
      px(g, '#8fe0d0', 434, 154, 12, 12);
      const n = Math.floor(t * 6) % 30;
      for (let i = 0; i < 5; i++) {
        px(g, i % 2 ? '#5fb8a8' : '#bff2e6', 452, 156 + i * 11, Math.max(0, Math.min(76 - noise(i) * 30, (n - i * 4) * 10)), 4);
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const k = i + Math.floor(t * 1.5);
        px(g, ['#ffd94f', '#8fe0d0', '#f29db0'][k % 3], 434 + (k % 3) * 8, 152 + i * 10, 24 + noise(k) * 50, 4);
      }
    }
    glow(g, ai ? '143,224,208' : '160,190,255', 482, 180, 150);
  }
  g.restore();

  if (sleeping) {
    px(g, '#f3c3a2', 44, 196, 26, 20);
    px(g, '#2f1a24', 42, 190, 28, 10);
    px(g, '#2f1a24', 58, 206, 6, 2);
    if (heroGender() === 'f') px(g, '#2f1a24', 34, 192, 12, 26); // 베개에 흩어진 긴 머리
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.5 + i / 3) % 1;
      text(g, 'z', 84 + u * 40 + Math.sin(u * 6) * 4, 190 - u * 70, '#cfd4ff', i === 1 ? 22 : 11, 'left');
    }
  } else {
    px(g, '#3a3348', 278, 214, 40, 60);
    drawHero(g, 294, 206, t, down, 2);
    px(g, '#8a5e44', 220, 232, 270, 12);
    px(g, '#d8d2e4', 322, 226, 52, 6);
  }
}

function cafe(g: G, t: number, down: boolean): void {
  px(g, '#e8c9a0', 0, 0, 640, 410);
  px(g, '#d8b488', 0, 0, 640, 74);
  px(g, '#6b4a36', 0, 74, 640, 4);
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 110;
    const b = Math.sin(t + i) * 2;
    px(g, '#4a352a', x, 78, 2, 16);
    px(g, '#ffe08a', x - 14 + b, 94, 30, 12);
    glow(g, '255,240,180', x, 106, 80);
  }
  px(g, '#54382c', 240, 122, 96, 56); // 글씨는 왼쪽 할 일 창(~236)에 가리지 않는 곳에
  text(g, '오늘의 커피', 288, 142, '#ffe9c8');
  text(g, '아메리카노', 288, 160, '#fff');
  px(g, '#8a5a40', 300, 190, 340, 110);
  px(g, '#a87050', 300, 184, 340, 10);
  for (let i = 0; i < 8; i++) px(g, '#7a4e38', 316 + i * 42, 204, 2, 90);
  // 점원과 커피 기계
  px(g, '#4a6fa5', 340, 130, 34, 54);
  px(g, '#f3c3a2', 344, 104, 26, 24);
  px(g, '#5b3326', 340, 98, 34, 12);
  px(g, '#2f1a24', 350, 114, 4, 4);
  px(g, '#2f1a24', 362, 114, 4, 4);
  px(g, '#c9ccd4', 382, 136, 40, 48);
  px(g, '#8b90a0', 382, 136, 40, 8);
  px(g, '#33303a', 390, 156, 24, 16);
  px(g, '#8c6a50', 0, 300, 640, 110);
  px(g, '#9c7a5e', 0, 300, 640, 4);
  drawHero(g, 230, 252, t, down, 1);
  px(g, '#fff', 250, 262, 14, 18);
  px(g, '#7a4a30', 250, 266, 14, 6);
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.6 + i / 3) % 1;
    g.globalAlpha = 1 - u;
    px(g, '#fff', 254 + Math.sin(t * 3 + i * 2) * 4, 256 - u * 30, 4, 4);
    g.globalAlpha = 1;
  }
}

/** 칠판에 적는 것. 이번 과제의 과목에 맞춘다 */
let board: [string, string, string] = ['과제', '', ''];
export const setBoard = (title: string, first: string, second: string): void => {
  board = [title, first, second];
};

function lecture(g: G, t: number, down: boolean): void {
  px(g, '#d9d2c0', 0, 0, 640, 410);
  px(g, '#2f5548', 40, 84, 370, 100);
  px(g, '#c9a77a', 34, 78, 382, 6);
  px(g, '#c9a77a', 34, 184, 382, 8);
  text(g, board[0], 326, 127, '#eaf5ea', 16);
  const n = Math.floor(t * 8) % 60;
  board.slice(1).forEach((line, i) => {
    text(g, line.slice(0, Math.max(0, n - i * 14)), 262, 149 + i * 18, '#ffe9a8', 11, 'left');
  });
  px(g, '#b98a62', 0, 250, 640, 160);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 160 + j * 30;
      const y = 218 + j * 62;
      if (j === 1 && i === 1) continue;
      px(g, '#8a5e44', x, y, 120, 10);
      px(g, '#6b4632', x + 8, y + 10, 6, 40);
      px(g, '#6b4632', x + 106, y + 10, 6, 40);
    }
  }
  drawHero(g, 270, 246, t, down, 2);
  px(g, '#8a5e44', 200, 276, 150, 12);
  px(g, '#6b4632', 210, 288, 6, 48);
  px(g, '#6b4632', 334, 288, 6, 48);
  px(g, '#fffdf3', 284, 270, 40, 6);
  px(g, '#f2b632', 296 + Math.sin(t * 14) * 5, 256, 4, 14);
}

/** 640×360 배경 하나. 방 그림은 아래 메뉴 위로 오게 50px 올려 그린다. */
export function drawScenery(g: G, t: number, place: Scenery, down: boolean, heroX: number, heroY: number): void {
  if (place === 'campus') {
    drawCampus(g, t);
    drawHero(g, heroX, heroY, t, down);
    return;
  }
  g.save();
  g.translate(0, -50);
  if (place === 'lib' || place === 'night') library(g, t, down);
  else if (place === 'club') clubRoom(g, t, down);
  else if (place === 'cafe') cafe(g, t, down);
  else if (place === 'class') lecture(g, t, down);
  else dorm(g, t, down, place);
  g.restore();
  if (place === 'night') {
    g.fillStyle = 'rgba(16,14,56,.42)';
    g.fillRect(0, 0, 640, 360);
    glow(g, '255,214,120', 400, 212, 130 + 4 * Math.sin(t * 2));
    px(g, '#1a1638', 16, 112, 92, 30);
    text(g, '새벽 2:47', 62, 131, '#ff8f8f');
  }
}

/** 장소가 바뀔 때의 픽셀 전환. left는 1에서 0으로 줄어든다. */
export function drawWipe(g: G, left: number): void {
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 16; x++) {
      if (noise(x * 3 + y * 17) < left) px(g, '#54162a', x * 40, y * 40, 40, 40);
    }
  }
}
