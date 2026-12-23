// docs/report/index.html 프로토타입의 캠퍼스 그림을 옮긴 임시 그래픽. 2px 격자 (D39).
import type { Face, Season } from './look';

/** 상자에 반쯤 가려지는 화면에서는 간판 글씨를 그리지 않는다 */
let signShown = true;
export const setSign = (shown: boolean): void => void (signShown = shown);

export type G = CanvasRenderingContext2D;

export function px(g: G, color: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.round(w / 2) * 2, Math.round(h / 2) * 2);
}

/** 움직이는 것은 모양째로 1px씩 옮긴다. 줄마다 따로 반올림하면 흐르는 동안 모양이 일그러진다(D155). */
function moved(g: G, x: number, y: number, draw: () => void): void {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  draw();
  g.restore();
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

interface Look {
  sky: string[];
  hills: [string, string];
  crown: [string, string, string] | null; // 나뭇잎: 어두운, 중간, 밝은. 없으면 앙상한 가지
  ground: [string, string];
  path: [string, string];
  corner: [string, string];
}
const LOOK: Record<Season, Look> = {
  spring: {
    sky: ['#6fb7d9', '#86c6e0', '#a3d5e4', '#c4e3e4', '#e6ecdf', '#f7e3d6'], hills: ['#7fae9a', '#5f957f'],
    crown: ['#d9738c', '#f29db0', '#ffd0d8'], ground: ['#8fb56a', '#a7c97b'], path: ['#d9c3a5', '#ecdcc2'], corner: ['#c75f7a', '#e98aa0'],
  },
  summer: {
    sky: ['#3f9fe0', '#55aee6', '#72beea', '#97d0ee', '#c2e4f0', '#e4f2ea'], hills: ['#4f9a70', '#347a55'],
    crown: ['#245c34', '#35803f', '#5aa84e'], ground: ['#5f9e45', '#77b853'], path: ['#e2c99c', '#f4e0b6'], corner: ['#245c34', '#35803f'],
  },
  autumn: {
    sky: ['#7f9fc4', '#98b0ca', '#b8c3cc', '#d9d0c4', '#eed6b4', '#f5c99a'], hills: ['#b08a5a', '#8c6a44'],
    crown: ['#a8402a', '#d9702e', '#f2b03a'], ground: ['#a89552', '#bfa95e'], path: ['#c9a983', '#dcc09a'], corner: ['#a8402a', '#d9702e'],
  },
  winter: {
    sky: ['#7b8aa8', '#8d9bb6', '#a3afc4', '#bcc6d4', '#d4dbe4', '#e8ebf0'], hills: ['#c2ccd8', '#a2afc0'],
    crown: null, ground: ['#e4e9f0', '#ffffff'], path: ['#bfc3cc', '#d6d9e0'], corner: ['#dfe6ee', '#ffffff'],
  },
};

let season: Season = 'spring';
export const setSeason = (value: Season): void => {
  season = value;
};

function tree(g: G, x: number, y: number, s: number): void {
  const { crown } = LOOK[season];
  px(g, '#5b3326', x - 6 * s, y - 60 * s, 12 * s, 60 * s);
  px(g, '#7a4a36', x - 6 * s, y - 60 * s, 4 * s, 60 * s);
  if (!crown) { // 앙상한 가지와 쌓인 눈
    const branches = [[-34, -92], [-20, -112], [2, -120], [24, -108], [36, -86], [-30, -66], [30, -62]];
    for (const [a, b] of branches) {
      for (let k = 1; k <= 10; k++) {
        const bx = x + ((a * k) / 10) * s;
        const by = y - 56 * s + (((b + 56) * k) / 10) * s;
        px(g, '#5b3326', bx - 2, by, 4, 6);
        if (k % 3 === 0) px(g, '#ffffff', bx - 2, by - 4, 6, 4);
      }
    }
    return;
  }
  const dark = [[0, -86, 34], [-30, -70, 26], [30, -68, 26], [-12, -104, 24], [16, -102, 22]];
  const mid = [[0, -90, 28], [-30, -74, 20], [28, -73, 20], [-12, -108, 18], [14, -106, 16]];
  dark.forEach(([a, b, r]) => blob(g, crown[0], x + a * s, y + b * s + 4, r * s));
  mid.forEach(([a, b, r]) => blob(g, crown[1], x + a * s - 2, y + b * s, r * s));
  [[-10, -100, 10], [-34, -80, 8], [22, -80, 8]].forEach(([a, b, r]) => blob(g, crown[2], x + a * s - 2, y + b * s, r * s));
}

/** 바람에 날리거나 내리는 것. 봄 꽃잎, 여름 햇빛 조각, 가을 낙엽, 겨울 눈. */
function drifting(g: G, t: number): void {
  // 바람 속도 18 + 8*(0.6 sin .31t + 0.4 sin(.83t+1))를 적분한 이동 거리. 속도에 t를 곱하면 점점 빨라진다.
  const wind = t * 18 - 8 * ((Math.cos(t * 0.31) * 0.6) / 0.31 + (Math.cos(t * 0.83 + 1) * 0.4) / 0.83);
  const count = season === 'summer' ? 12 : season === 'winter' ? 60 : 34;
  for (let i = 0; i < count; i++) {
    const z = 0.6 + noise(i) * 0.9;
    const calm = season === 'winter' ? 0.3 : 1;
    const x = ((((noise(i + 50) * 700 + wind * z * calm) % 700) + 700) % 700) - 30;
    const y = ((noise(i + 90) * 380 + t * 22 * z) % 380) - 10;
    const at = x + Math.sin(t * 1.7 + i) * 6;
    const size = z > 1 ? 4 : 2;
    if (season === 'spring') moved(g, at, y, () => px(g, i % 3 ? '#ffc4cf' : '#fff0f2', 0, 0, size, size));
    else if (season === 'winter') moved(g, at, y, () => px(g, '#ffffff', 0, 0, size, size));
    else if (season === 'summer') {
      if (Math.sin(t * 2 + i * 1.7) > 0.3) px(g, '#fff7c4', noise(i + 3) * 640, 30 + noise(i + 7) * 200, 2, 2);
    } else moved(g, at, y, () => px(g, ['#d9702e', '#f2b03a', '#a8402a'][i % 3], 0, 0, size + 2, size));
  }
}

/** 640×360 캠퍼스. t는 초. */
export function drawCampus(g: G, t: number): void {
  const look = LOOK[season];
  look.sky.forEach((c, i) => px(g, c, 0, i * 36, 640, 38));
  if (season === 'summer') {
    blob(g, '#fff3a0', 300, 62, 20);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + t * 0.2;
      const far = 28 + Math.sin(t * 3 + i) * 3;
      px(g, '#fff3a0', 298 + Math.cos(angle) * far, 60 + Math.sin(angle) * far, 4, 4);
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = ((i * 170 + t * 4 * (1 + (i % 2))) % 840) - 100;
    const y = 26 + noise(i) * 50;
    moved(g, x, y, () => {
      [[0, 0, 14], [18, -6, 18], [40, 0, 14]].forEach(([a, b, r]) => blob(g, '#fff7f0', a, b, r));
      px(g, '#dfe9ea', -12, 6, 64, 6);
    });
  }
  for (let i = 0; i < 14; i++) blob(g, look.hills[0], i * 56 - 30, 214, 44);
  for (let i = 0; i < 16; i++) blob(g, look.hills[1], i * 50 - 20, 232, 34);

  const bx = 170;
  px(g, '#8a3b35', bx, 96, 300, 150);
  px(g, '#a64b41', bx, 96, 292, 146);
  for (let j = 0; j < 9; j++) px(g, '#963f38', bx, 110 + j * 16, 292, 2);
  px(g, '#e8d9c5', bx - 6, 88, 312, 10);
  px(g, '#c9b49c', bx - 6, 96, 312, 4);
  if (season === 'winter') px(g, '#ffffff', bx - 8, 84, 316, 8);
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
  if (signShown) {
    px(g, '#54162a', bx + 88, 72, 124, 18);
    g.font = '12px Galmuri11, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#ffe9ec';
    g.fillText('소프트웨어학부', Math.round(bx + 150), 85);
  }

  px(g, look.ground[0], 0, 240, 640, 120);
  px(g, look.ground[1], 0, 240, 640, 6);
  px(g, look.path[0], 0, 280, 640, 44);
  px(g, look.path[1], 0, 280, 640, 4);
  px(g, '#b99f80', 0, 322, 640, 4);
  for (let i = 0; i < 20; i++) px(g, season === 'winter' ? '#eef1f6' : '#c7ae8d', i * 36, 284 + (i % 3) * 12, 14, 2);

  tree(g, 90, 276, 1);
  tree(g, 560, 272, 0.9);
  if (season === 'summer') { // 매미
    px(g, '#3a2a1a', 92, 232, 8, 12);
    px(g, '#cfe8ef', 86, 234, 6, 8);
    px(g, '#cfe8ef', 100, 234, 6, 8);
    if (Math.sin(t * 2.2) > -0.3) {
      g.font = '12px Galmuri11, sans-serif';
      g.textAlign = 'left';
      g.fillStyle = '#24401c';
      g.fillText('맴맴', 108 + Math.round(Math.sin(t * 20)) * 2, 226);
    }
  }
  if (season === 'autumn') {
    for (let i = 0; i < 26; i++) px(g, ['#d9702e', '#f2b03a', '#a8402a'][i % 3], (i < 13 ? 40 : 510) + noise(i) * 100, 270 + noise(i + 4) * 12, 6, 4);
  }
  if (season === 'winter') {
    px(g, '#ffffff', 52, 272, 76, 8);
    px(g, '#ffffff', 524, 268, 70, 8);
  }

  drifting(g, t);
  blob(g, look.corner[0], 10, -8, 50);
  blob(g, look.corner[1], 0, -14, 46);
  blob(g, look.corner[0], 640, -14, 60);
  blob(g, look.corner[1], 648, -22, 54);
}

let gender: 'm' | 'f' = 'm';
/** 캐릭터 그림만 바꾼다(D74). 화면 전환 때 상태의 성별을 넣는다. */
export const setHeroGender = (value: 'm' | 'f'): void => {
  gender = value;
};
export const heroGender = (): 'm' | 'f' => gender;

let face: Face = 'normal';
export const setFace = (value: Face): void => {
  face = value;
};

const CLOTHES: Record<Season, [string, string]> = {
  spring: ['#b3213f', '#d9405c'], summer: ['#4fb4c8', '#8fdce8'], autumn: ['#9a5a28', '#c4813f'], winter: ['#39467a', '#55659c'],
};

export function drawHero(g: G, x: number, y: number, t: number, down: boolean, sit: 0 | 1 | 2 = 0): void {
  const b = Math.sin(t * 2.4) > 0 ? 0 : 2;
  if (sit !== 2) { // 2는 다리가 책상에 가린 자세
    px(g, '#0004', x - 14, y + 44, 32, 4);
    px(g, '#3a2a4a', x - 8, y + 30, 8, 14);
    px(g, '#3a2a4a', x + 4, y + 30, 8, 14);
    px(g, '#fff', x - 10, y + 42, 10, 4);
    px(g, '#fff', x + 4, y + 42, 10, 4);
  }
  const [main, light] = CLOTHES[season];
  px(g, main, x - 12, y + 10 + b, 28, 22);
  px(g, light, x - 12, y + 10 + b, 8, 22);
  if (season === 'summer') { // 반팔 아래의 팔
    px(g, '#f3c3a2', x - 16, y + 18 + b, 4, 12);
    px(g, '#f3c3a2', x + 16, y + 18 + b, 4, 12);
  } else if (season === 'winter') { // 긴 코트와 목도리
    px(g, main, x - 14, y + 26 + b, 32, 8);
    px(g, '#ffd94f', x - 10, y + 8 + b, 24, 6);
    px(g, '#e0a92c', x + 8, y + 14 + b, 6, 12);
  } else {
    px(g, '#ffe9d8', x - 4, y + 12 + b, 12, 4);
    if (season === 'autumn') px(g, '#5b3326', x + 2, y + 16 + b, 2, 16);
  }
  px(g, '#f3c3a2', x - 10, y - 10 + b, 24, 20);
  px(g, '#2f1a24', x - 12, y - 16 + b, 28, 10);
  px(g, '#2f1a24', x - 12, y - 10 + b, 6, 12);
  if (gender === 'f') { // 긴 머리, 머리핀, 치마
    px(g, '#2f1a24', x - 14, y - 10 + b, 6, 26);
    px(g, '#2f1a24', x + 14, y - 10 + b, 4, 22);
    px(g, '#ffd94f', x + 8, y - 14 + b, 6, 4);
    if (sit !== 2) px(g, '#54162a', x - 14, y + 28, 32, 8);
  }
  drawFace(g, x, y + b, t, down);
  if (!sit) px(g, '#4a6fa5', x - 20, y + 12 + b, 8, 18);
}

/** 눈·눈썹·입과 작은 기호. 머리는 x-10~14, y-10~10이다. */
function drawFace(g: G, x: number, y: number, t: number, down: boolean): void {
  const ink = down ? '#7a4a9a' : '#2f1a24';
  const dot = (dx: number, dy: number, w: number, h: number, color = ink) => px(g, color, x + dx, y + dy, w, h);
  const eyes = [-4, 8]; // 두 눈의 왼쪽
  const caret = () => eyes.forEach((e) => { dot(e, 0, 2, 2); dot(e + 2, -2, 2, 2); dot(e + 4, 0, 2, 2); });
  switch (face) {
    case 'focus': // 안쪽으로 모인 눈썹, 가는 눈, 다문 입
      dot(-4, -6, 4, 2); dot(0, -4, 4, 2); dot(10, -6, 4, 2); dot(6, -4, 4, 2);
      eyes.forEach((e) => dot(e, -2, 6, 2));
      dot(2, 6, 6, 2);
      break;
    case 'happy': // ^ ^ 눈과 벌린 입
      caret();
      dot(0, 4, 10, 2, '#8a2b3a'); dot(2, 6, 6, 2, '#8a2b3a');
      break;
    case 'proud': // 감은 눈웃음, 큰 입, 반짝임
      caret();
      dot(-2, 4, 14, 2, '#8a2b3a'); dot(0, 6, 10, 2, '#fff'); dot(2, 8, 6, 2, '#8a2b3a');
      if (Math.sin(t * 6) > -0.3) {
        dot(20, -18, 2, 10, '#ffd94f'); dot(16, -14, 10, 2, '#ffd94f');
        dot(-22, -10, 2, 6, '#ffd94f'); dot(-24, -8, 6, 2, '#ffd94f');
      }
      break;
    case 'tired': // 반쯤 감긴 눈, 처진 입, 땀방울
      eyes.forEach((e) => { dot(e, -2, 6, 2); dot(e + 2, 0, 2, 2); });
      dot(2, 4, 6, 2); dot(0, 6, 2, 2); dot(8, 6, 2, 2);
      dot(18, -10 + (Math.floor(t * 3) % 3) * 2, 4, 6, '#6fc3f0');
      break;
    case 'sleepy': // 감은 눈, 작은 입, z
      eyes.forEach((e) => dot(e, 0, 6, 2));
      dot(4, 4, 4, 4);
      g.font = '12px Galmuri11, sans-serif';
      g.textAlign = 'left';
      g.fillStyle = '#fff8ea';
      g.fillText('z', x + 18, y - 10 - Math.floor(t * 2) % 3 * 4);
      break;
    case 'surprised': // 크게 뜬 눈, 벌어진 입, 느낌표
      eyes.forEach((e) => { dot(e - 2, -4, 8, 8, '#fff'); dot(e, -2, 4, 4); });
      dot(2, 4, 6, 6, '#8a2b3a');
      dot(20, -22, 4, 10, '#ffd94f'); dot(20, -10, 4, 4, '#ffd94f');
      break;
    default:
      eyes.forEach((e) => dot(e + 2, -2, 4, down ? 8 : 4));
      dot(2, down ? 8 : 6, 6, 2);
  }
}
