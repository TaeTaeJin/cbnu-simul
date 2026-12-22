// docs/report/index.html 프로토타입의 캠퍼스 그림을 옮긴 임시 그래픽. 2px 격자 (D39).
export type G = CanvasRenderingContext2D;

export function px(g: G, color: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.round(w / 2) * 2, Math.round(h / 2) * 2);
}

export const noise = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5;
  return s - Math.floor(s);
};

export function blob(g: G, color: string, x: number, y: number, r: number): void {
  for (let j = -r; j < r; j += 2) {
    const w = Math.sqrt(r * r - j * j);
    px(g, color, x - w, y + j, w * 2, 2);
  }
}

function tree(g: G, x: number, y: number, s: number): void {
  px(g, '#5b3326', x - 6 * s, y - 60 * s, 12 * s, 60 * s);
  px(g, '#7a4a36', x - 6 * s, y - 60 * s, 4 * s, 60 * s);
  const dark = [[0, -86, 34], [-30, -70, 26], [30, -68, 26], [-12, -104, 24], [16, -102, 22]];
  const mid = [[0, -90, 28], [-30, -74, 20], [28, -73, 20], [-12, -108, 18], [14, -106, 16]];
  dark.forEach(([a, b, r], i) => blob(g, '#d9738c', x + a * s, y + b * s + 4, r * s));
  mid.forEach(([a, b, r], i) => blob(g, '#f29db0', x + a * s - 2, y + b * s, r * s));
  [[-10, -100, 10], [-34, -80, 8], [22, -80, 8]].forEach(([a, b, r]) => blob(g, '#ffd0d8', x + a * s - 2, y + b * s, r * s));
}

let gender: 'm' | 'f' = 'm';
/** 캐릭터 그림만 바꾼다(D74). 화면 전환 때 상태의 성별을 넣는다. */
export const setHeroGender = (value: 'm' | 'f'): void => {
  gender = value;
};
export const heroGender = (): 'm' | 'f' => gender;

export function drawHero(g: G, x: number, y: number, t: number, down: boolean, sit: 0 | 1 | 2 = 0): void {
  const b = Math.sin(t * 2.4) > 0 ? 0 : 2;
  const eye = down ? '#7a4a9a' : '#2f1a24';
  if (sit !== 2) { // 2는 다리가 책상에 가린 자세
    px(g, '#0004', x - 14, y + 44, 32, 4);
    px(g, '#3a2a4a', x - 8, y + 30, 8, 14);
    px(g, '#3a2a4a', x + 4, y + 30, 8, 14);
    px(g, '#fff', x - 10, y + 42, 10, 4);
    px(g, '#fff', x + 4, y + 42, 10, 4);
  }
  px(g, '#b3213f', x - 12, y + 10 + b, 28, 22);
  px(g, '#d9405c', x - 12, y + 10 + b, 8, 22);
  px(g, '#ffe9d8', x - 4, y + 12 + b, 12, 4);
  px(g, '#f3c3a2', x - 10, y - 10 + b, 24, 20);
  px(g, '#2f1a24', x - 12, y - 16 + b, 28, 10);
  px(g, '#2f1a24', x - 12, y - 10 + b, 6, 12);
  if (gender === 'f') { // 긴 머리, 머리핀, 치마
    px(g, '#2f1a24', x - 14, y - 10 + b, 6, 26);
    px(g, '#2f1a24', x + 14, y - 10 + b, 4, 22);
    px(g, '#ffd94f', x + 8, y - 14 + b, 6, 4);
    if (sit !== 2) px(g, '#54162a', x - 14, y + 28, 32, 8);
  }
  px(g, eye, x - 2, y - 2 + b, 4, down ? 8 : 4);
  px(g, eye, x + 8, y - 2 + b, 4, down ? 8 : 4);
  if (!sit) px(g, '#4a6fa5', x - 20, y + 12 + b, 8, 18);
}

/** 640×360 캠퍼스. t는 초. */
export function drawCampus(g: G, t: number): void {
  ['#6fb7d9', '#86c6e0', '#a3d5e4', '#c4e3e4', '#e6ecdf', '#f7e3d6'].forEach((c, i) => px(g, c, 0, i * 36, 640, 38));
  for (let i = 0; i < 5; i++) {
    const x = ((i * 170 + t * 4 * (1 + (i % 2))) % 840) - 100;
    const y = 26 + noise(i) * 50;
    [[0, 0, 14], [18, -6, 18], [40, 0, 14]].forEach(([a, b, r]) => blob(g, '#fff7f0', x + a, y + b, r));
    px(g, '#dfe9ea', x - 12, y + 6, 64, 6);
  }
  for (let i = 0; i < 14; i++) blob(g, '#7fae9a', i * 56 - 30, 214, 44);
  for (let i = 0; i < 16; i++) blob(g, '#5f957f', i * 50 - 20, 232, 34);

  const bx = 170;
  px(g, '#8a3b35', bx, 96, 300, 150);
  px(g, '#a64b41', bx, 96, 292, 146);
  for (let j = 0; j < 9; j++) px(g, '#963f38', bx, 110 + j * 16, 292, 2);
  px(g, '#e8d9c5', bx - 6, 88, 312, 10);
  px(g, '#c9b49c', bx - 6, 96, 312, 4);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 7; i++) {
      if (j === 2 && i === 3) continue;
      const x = bx + 16 + i * 40;
      const y = 112 + j * 40;
      const lit = noise(i * 7 + j * 13 + Math.floor(t * 0.25 + noise(i + j * 9))) > 0.55;
      px(g, '#e8d9c5', x - 2, y - 2, 26, 28);
      px(g, lit ? '#ffe08a' : '#4a7f9c', x, y, 22, 24);
      px(g, lit ? '#fff3c4' : '#7fb2c8', x, y, 8, 10);
      px(g, '#e8d9c5', x + 10, y, 2, 24);
    }
  }
  px(g, '#e8d9c5', bx + 126, 184, 48, 62);
  px(g, '#3b5c6e', bx + 132, 192, 36, 54);
  px(g, '#e8d9c5', bx + 148, 192, 4, 54);
  px(g, '#54162a', bx + 88, 72, 124, 18);
  g.font = '12px Galmuri11, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#ffe9ec';
  g.fillText('소프트웨어학부', Math.round(bx + 150), 85);

  px(g, '#8fb56a', 0, 240, 640, 120);
  px(g, '#a7c97b', 0, 240, 640, 6);
  px(g, '#d9c3a5', 0, 280, 640, 44);
  px(g, '#ecdcc2', 0, 280, 640, 4);
  px(g, '#b99f80', 0, 322, 640, 4);
  for (let i = 0; i < 20; i++) px(g, '#c7ae8d', i * 36, 284 + (i % 3) * 12, 14, 2);

  tree(g, 90, 276, 1);
  tree(g, 560, 272, 0.9);

  // 바람 속도 18 + 8*(0.6 sin .31t + 0.4 sin(.83t+1))를 적분한 이동 거리. 속도에 t를 곱하면 점점 빨라진다.
  const wind = t * 18 - 8 * ((Math.cos(t * 0.31) * 0.6) / 0.31 + (Math.cos(t * 0.83 + 1) * 0.4) / 0.83);
  for (let i = 0; i < 34; i++) {
    const z = 0.6 + noise(i) * 0.9;
    const x = ((((noise(i + 50) * 700 + wind * z) % 700) + 700) % 700) - 30;
    const y = ((noise(i + 90) * 380 + t * 22 * z) % 380) - 10;
    px(g, i % 3 ? '#ffc4cf' : '#fff0f2', x + Math.sin(t * 1.7 + i) * 6, y, z > 1 ? 4 : 2, z > 1 ? 4 : 2);
  }
  blob(g, '#c75f7a', 10, -8, 50);
  blob(g, '#e98aa0', 0, -14, 46);
  blob(g, '#c75f7a', 640, -14, 60);
  blob(g, '#e98aa0', 648, -22, 54);
}
