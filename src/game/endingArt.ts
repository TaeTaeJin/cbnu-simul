// 엔딩 12종의 그림(D121). 280×200 안에 배경과 인물을 그린다. 조롱하는 그림은 쓰지 않는다.
import type { EndingId } from '../core/types';
import { blob, drawHero, noise, px, setFace, type G } from './art';
import type { Face } from './look';

export const ENDING_ART = { w: 280, h: 200 };

type Draw = (g: G, t: number) => void;

const person = (g: G, x: number, y: number, clothes: string, hair = '#3a2a2a') => {
  px(g, '#3a2a4a', x - 8, y + 30, 8, 14);
  px(g, '#3a2a4a', x + 4, y + 30, 8, 14);
  px(g, clothes, x - 12, y + 10, 28, 22);
  px(g, '#f3c3a2', x - 10, y - 10, 24, 20);
  px(g, hair, x - 12, y - 16, 28, 10);
  px(g, hair, x - 4, y - 2, 4, 4);
  px(g, hair, x + 8, y - 2, 4, 4);
  px(g, '#8a2b3a', x, y + 4, 8, 2);
};
const text = (g: G, s: string, x: number, y: number, color: string, size = 12) => {
  g.font = `${size}px Galmuri11, sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(s, x, y);
};
const room = (g: G, wall: string, floor: string) => {
  px(g, wall, 0, 0, 280, 144);
  px(g, floor, 0, 144, 280, 56);
  px(g, '#0002', 0, 144, 280, 6);
};
const window_ = (g: G, x: number, y: number, w: number, h: number, sky: string) => {
  px(g, '#e8d9c5', x - 4, y - 4, w + 8, h + 8);
  px(g, sky, x, y, w, h);
  px(g, '#e8d9c5', x + w / 2 - 2, y, 4, h);
};
const desk = (g: G, x: number, y: number, w: number) => {
  px(g, '#8a5e44', x, y, w, 10);
  px(g, '#6b4632', x + 6, y + 10, 8, 30);
  px(g, '#6b4632', x + w - 14, y + 10, 8, 30);
};
const monitor = (g: G, t: number, x: number, y: number) => {
  px(g, '#23202e', x, y, 56, 38);
  px(g, '#8b90a0', x + 24, y + 38, 8, 8);
  for (let i = 0; i < 4; i++) px(g, ['#9ee6a8', '#8fd0ff'][i % 2], x + 6 + (i % 2) * 6, y + 7 + i * 7, 14 + Math.floor(noise(i + Math.floor(t * 2)) * 26), 2);
};
/** 떨어지는 색종이 */
const confetti = (g: G, t: number) => {
  for (let i = 0; i < 40; i++) {
    px(g, ['#ffd94f', '#f29db0', '#8fd0ff', '#9ee6a8'][i % 4], noise(i) * 276, (noise(i + 40) * 200 + t * (14 + noise(i + 9) * 20)) % 196, 4, 4);
  }
};
const petals = (g: G, t: number) => {
  for (let i = 0; i < 22; i++) px(g, '#ffc4cf', (noise(i) * 280 + t * 8) % 276, (noise(i + 30) * 200 + t * 14) % 196, 4, 4);
};

const SCENES: Record<EndingId, [Face, Draw]> = {
  // 작은 사무실: 화이트보드와 동료 둘
  jobStartup: ['happy', (g, t) => {
    room(g, '#f2d9a6', '#a8754c');
    px(g, '#fffdf3', 20, 24, 100, 64);
    text(g, 'v0.1 출시!', 70, 46, '#b3213f');
    for (let i = 0; i < 3; i++) px(g, ['#ffd94f', '#9ee6a8', '#8fd0ff'][i], 32 + i * 28, 60, 20, 18);
    window_(g, 180, 24, 72, 56, '#8fd0ff');
    person(g, 56, 108, '#4a6fa5');
    person(g, 224, 108, '#7aa05a', '#5b3326');
    drawHero(g, 140, 112, t, false);
    desk(g, 96, 150, 96);
    monitor(g, t, 100, 106);
    px(g, '#d98c4a', 170, 138, 10, 12);
  }],
  // 정돈된 사무실: 사원증
  jobMid: ['happy', (g, t) => {
    room(g, '#cfe1ea', '#8b90a0');
    for (let i = 0; i < 3; i++) window_(g, 24 + i * 86, 20, 60, 70, i === 1 ? '#a9d8f0' : '#8fd0ff');
    person(g, 56, 110, '#3b3f55');
    drawHero(g, 140, 108, t, false);
    px(g, '#b3213f', 138, 118, 2, 14);
    px(g, '#fffdf3', 132, 130, 14, 18);
    px(g, '#4a6fa5', 135, 133, 8, 8);
    desk(g, 188, 150, 76);
    monitor(g, t, 198, 106);
  }],
  // 높은 건물 앞의 밤: 합격 문자
  jobBig: ['proud', (g, t) => {
    px(g, '#1f2a4a', 0, 0, 280, 150);
    for (let i = 0; i < 30; i++) if (Math.sin(t * 2 + i) > 0) px(g, '#fff3c4', noise(i) * 276, noise(i + 7) * 60, 2, 2);
    px(g, '#4a5a80', 156, 14, 100, 136);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) px(g, noise(x * 5 + y * 11) > 0.4 ? '#ffe08a' : '#2f3a5a', 164 + x * 18, 22 + y * 15, 10, 9);
    px(g, '#3a3a46', 0, 150, 280, 50);
    px(g, '#c9ccd4', 0, 150, 280, 4);
    drawHero(g, 84, 108, t, false);
    px(g, '#23202e', 104, 108, 14, 22);
    px(g, '#9ee6a8', 106, 111, 10, 14);
    text(g, '합격!', 116, 98, '#ffd94f', 22);
    confetti(g, t);
  }],
  // 아침 출근길: 버스 정류장과 학교 정문이 멀어진다
  jobEarly: ['proud', (g, t) => {
    px(g, '#ffd9b0', 0, 0, 280, 90);
    blob(g, '#fff3c4', 214, 40, 18);
    for (let i = 0; i < 6; i++) px(g, i % 2 ? '#8fa0b8' : '#7487a3', i * 48, 44 + (i % 3) * 14, 40, 106);
    px(g, '#7aa05a', 0, 146, 280, 8);
    px(g, '#8b90a0', 0, 154, 280, 46);
    const bus = Math.round(Math.sin(t * 6)) * 2;
    px(g, '#b3213f', 160, 92 + bus, 108, 60);
    for (let i = 0; i < 4; i++) px(g, '#cfe6f5', 168 + i * 25, 100 + bus, 19, 20);
    text(g, '출근', 214, 140 + bus, '#fff0f2', 11);
    blob(g, '#23202e', 184, 154, 9);
    blob(g, '#23202e', 246, 154, 9);
    drawHero(g, 92, 112, t, false);
    px(g, '#b3213f', 90, 122, 2, 14);
    px(g, '#fffdf3', 84, 134, 14, 18);
    petals(g, t);
  }],
  // 연구실: 책장과 칠판
  grad: ['focus', (g, t) => {
    room(g, '#8a6a4a', '#5b3a24');
    for (let row = 0; row < 3; row++) {
      px(g, '#5b3326', 12, 50 + row * 32, 84, 4);
      for (let i = 0; i < 9; i++) px(g, ['#b3213f', '#4a6fa5', '#7aa05a', '#e0a92c'][(i + row) % 4], 16 + i * 9, 26 + row * 32 + (i % 3) * 2, 7, 24 - (i % 3) * 2);
    }
    px(g, '#2f5548', 150, 22, 110, 68);
    text(g, 'Q. 왜?', 205, 50, '#eaf5ea', 22);
    text(g, '∑ f(x) → ?', 205, 74, '#eaf5ea');
    drawHero(g, 168, 108, t, false, 1);
    desk(g, 112, 148, 130);
    for (let i = 0; i < 5; i++) px(g, i % 2 ? '#fffdf3' : '#e9e2d0', 200, 144 - i * 5, 30, 4);
    blob(g, '#ffd94f', 128, 134, 9);
  }],
  // 차고 사무실: 로고와 로켓
  founder: ['proud', (g, t) => {
    room(g, '#3b3f55', '#6b6b76');
    for (let i = 0; i < 9; i++) px(g, '#454a63', 0, 8 + i * 16, 280, 2);
    px(g, '#ffd94f', 24, 22, 108, 32);
    text(g, 'MY STARTUP', 78, 43, '#32101c');
    const up = Math.round(Math.sin(t * 2) * 6);
    px(g, '#fffdf3', 214, 40 + up, 20, 44);
    blob(g, '#d8404a', 224, 40 + up, 10);
    blob(g, '#8fd0ff', 224, 58 + up, 6);
    px(g, '#d8404a', 204, 74 + up, 10, 14);
    px(g, '#d8404a', 234, 74 + up, 10, 14);
    for (let i = 0; i < 5; i++) blob(g, i % 2 ? '#ffd94f' : '#d9702e', 224 + Math.sin(t * 9 + i) * 4, 94 + up + i * 8, 8 - i);
    drawHero(g, 100, 108, t, false);
    person(g, 164, 108, '#7a5a9a', '#2f1a24');
    desk(g, 40, 150, 70);
    monitor(g, t, 48, 106);
  }],
  // 교수님과 악수
  professor: ['surprised', (g, t) => {
    room(g, '#e9d9c0', '#8a5e44');
    window_(g, 24, 20, 76, 66, '#8fd0ff');
    petals(g, t * 0.5);
    px(g, '#8a5e44', 170, 18, 90, 74);
    px(g, '#fffdf3', 176, 24, 78, 62);
    text(g, '러브콜', 215, 50, '#b3213f', 16);
    text(g, '연구실 추천', 215, 70, '#3a2b28');
    drawHero(g, 100, 110, t, false);
    person(g, 176, 108, '#3b3f55', '#8b90a0');
    px(g, '#8b90a0', 168, 104, 28, 2);
    const shake = Math.round(Math.sin(t * 5)) * 2;
    px(g, '#f3c3a2', 118, 126 + shake, 44, 6);
  }],
  // 동아리방: 둘러선 사람들
  clubLegend: ['proud', (g, t) => {
    room(g, '#b97b86', '#8a5e44');
    px(g, '#fffdf3', 46, 16, 188, 30);
    text(g, '우리의 전설, 졸업 축하해', 140, 36, '#b3213f');
    for (let i = 0; i < 9; i++) px(g, ['#ffd94f', '#8fd0ff', '#9ee6a8'][i % 3], 18 + i * 30, 54 + (i % 2) * 6, 10, 10);
    const bob = (i: number) => Math.round(Math.sin(t * 4 + i) * 3);
    person(g, 44, 100 + bob(1), '#4a6fa5');
    person(g, 86, 116 + bob(2), '#7aa05a', '#5b3326');
    person(g, 196, 116 + bob(3), '#d98c4a');
    person(g, 238, 100 + bob(4), '#7a5a9a', '#2f1a24');
    drawHero(g, 140, 112 + bob(0), t, false);
    confetti(g, t);
  }],
  // 새벽의 방: 다시 펴 든 자소서
  jobFail: ['normal', (g, t) => {
    room(g, '#46506e', '#6b4632');
    window_(g, 180, 24, 72, 62, '#f2b98a');
    blob(g, '#fff3a0', 216, 84 - Math.min(30, t * 3), 12);
    px(g, '#e8d9c5', 180, 86, 72, 4);
    px(g, '#fffdf3', 30, 30, 70, 60);
    text(g, '다시', 65, 56, '#2f7fd6', 16);
    text(g, '상반기 D-90', 65, 76, '#3a2b28');
    drawHero(g, 120, 108, t, false, 1);
    desk(g, 70, 148, 130);
    px(g, '#fffdf3', 150, 140, 30, 8);
    px(g, '#d98c4a', 82, 136, 12, 14);
  }],
  // 도서관: 다음을 준비한다
  gradFail: ['focus', (g, t) => {
    room(g, '#6b4632', '#5b3a24');
    for (let col = 0; col < 3; col++) {
      for (let row = 0; row < 4; row++) {
        px(g, '#3a2418', 14 + col * 90, 34 + row * 30, 72, 4);
        for (let i = 0; i < 7; i++) px(g, ['#b3213f', '#4a6fa5', '#7aa05a', '#e0a92c'][(i + row + col) % 4], 18 + col * 90 + i * 10, 14 + row * 30, 7, 20);
      }
    }
    drawHero(g, 140, 108, t, false, 1);
    desk(g, 80, 148, 130);
    px(g, '#fffdf3', 120, 140, 24, 8);
    px(g, '#fffdf3', 146, 140, 24, 8);
    px(g, '#3a2b28', 188, 114, 6, 34);
    blob(g, '#ffd94f', 182, 112, 10);
  }],
  // 방 안의 낮잠: 창밖에 볕이 든다
  burnout: ['sleepy', (g, t) => {
    room(g, '#8fa8b0', '#a8754c');
    window_(g, 36, 24, 90, 70, '#bfe3f2');
    blob(g, '#fff3a0', 100, 46, 12);
    blob(g, '#7aa05a', 58, 92, 20);
    blob(g, '#7aa05a', 90, 96, 16);
    px(g, '#d98c4a', 214, 120, 22, 24);
    blob(g, '#7aa05a', 225, 108 + Math.round(Math.sin(t)) , 16);
    drawHero(g, 150, 112, t * 0.3, false, 1);
    px(g, '#6b4632', 86, 146, 150, 40);
    px(g, '#e9e2d0', 92, 140, 138, 26);
    px(g, '#8fd0ff', 92, 158, 138, 22);
    px(g, '#fffdf3', 186, 132, 40, 14);
  }],
  // 늦겨울의 교정: 새 시간표를 들고 걷는다
  deferred: ['normal', (g, t) => {
    px(g, '#bcd3e6', 0, 0, 280, 150);
    px(g, '#a64b41', 60, 56, 160, 94);
    px(g, '#e8d9c5', 56, 50, 168, 8);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) px(g, '#4a7f9c', 72 + x * 24, 66 + y * 26, 12, 16);
    px(g, '#dfe6ee', 0, 150, 280, 50);
    for (const x of [28, 250]) {
      px(g, '#5b3a24', x - 4, 90, 8, 62);
      for (let i = 0; i < 5; i++) blob(g, '#ffc4cf', x - 18 + i * 9, 92 - (i % 2) * 10, 6);
    }
    drawHero(g, 130, 112, t, false);
    px(g, '#fffdf3', 152, 122, 22, 28);
    for (let i = 0; i < 4; i++) px(g, '#4a6fa5', 156, 127 + i * 5, 14, 2);
    for (let i = 0; i < 24; i++) px(g, '#fff', noise(i) * 276, (noise(i + 5) * 200 + t * 12) % 190, 2, 2);
  }],
};

export function drawEnding(g: G, id: EndingId, t: number): void {
  const [face, scene] = SCENES[id];
  setFace(face);
  g.save();
  g.beginPath();
  g.rect(0, 0, ENDING_ART.w, ENDING_ART.h);
  g.clip();
  scene(g, t);
  g.restore();
}
