// 보스전 그림: 시험장 책상, 보스 6종, 시험지 위의 탄막. 2px 격자(D39). 화면은 흔들지 않는다(D86).
import { TIMING } from '../../data/balance';
import { BOSSES } from '../../data/bosses';
import { blob, noise, px, type G } from '../art';
import { LATE_ART } from './bossLate';
import { DIR, warnings, type Bullet, type Dodge } from './engine';
import { eyes, mouth } from './face';
import type { Timing } from './timing';

export type Mood = 'hit' | 'plan';
export const PAPER = { x: 248, y: 6, w: 372, h: 348 };
/** 회피 상자의 가운데 */
export const ARENA = { x: 434, y: 186 }; // 상자는 340×250까지

export function drawRoom(g: G, t: number, mood: Mood): void {
  const [wall, seam] = mood === 'plan' ? ['#26354f', '#2e4060'] : ['#6b7f78', '#62756e'];
  px(g, wall, 0, 0, 640, 150);
  for (let i = 0; i < 9; i++) px(g, seam, i * 80, 0, 2, 150);
  px(g, '#a8754c', 0, 150, 640, 210);
  px(g, '#c08a5c', 0, 150, 640, 6);
  for (let i = 0; i < 8; i++) px(g, '#9b6a44', (i * 97) % 600, 176 + i * 23, 90 + ((i * 9) % 60), 2);
  if (mood === 'plan') {
    for (let i = 0; i < 9; i++) {
      const k = i + Math.floor(t * 2);
      px(g, ['#8fe0d0', '#ffd94f', '#f29db0'][k % 3], 12 + (k % 4) * 8, 40 + i * 11, 14 + noise(k) * 16, 4);
    }
  }
}

/** 보스는 6×(BOSSES의 순서). stage는 HP가 줄수록 0 → 1 → 2. 가운데 (x, y). */
export function drawBoss(g: G, t: number, boss: number, stage: number, x: number, y: number): void {
  const bob = Math.round(Math.sin(t * 1.6)) * 2;
  const top = y - 44 + bob;
  px(g, '#0003', x - 56, y + 48, 112, 8);
  const late = LATE_ART[BOSSES[boss].pattern];
  if (late) return late(g, t, stage, x, top);
  if (boss === 0) { // 응용컴퓨터프로그래밍: 모니터
    px(g, '#e9e2d0', x - 54, top, 108, 74);
    px(g, '#fffaf0', x - 54, top, 108, 6);
    px(g, '#26414f', x - 44, top + 10, 88, 52);
    eyes(g, x, top + 22, 20, stage);
    mouth(g, x, top + 48, stage);
    px(g, '#b9ae95', x - 16, top + 74, 32, 12);
    px(g, '#e9e2d0', x - 34, top + 84, 68, 8);
  } else if (boss === 1) { // 컴퓨터시스템개론: 칩
    for (let i = 0; i < 6; i++) {
      px(g, '#c9ccd4', x - 62, top + 8 + i * 13, 14, 6);
      px(g, '#c9ccd4', x + 48, top + 8 + i * 13, 14, 6);
    }
    px(g, '#2b2a33', x - 48, top, 96, 88);
    px(g, '#474553', x - 48, top, 96, 6);
    blob(g, '#6b6878', x - 34, top + 14, 5);
    eyes(g, x, top + 28, 20, stage, '#9df28a');
    mouth(g, x, top + 56, stage, '#9df28a');
    const bits = stage === 2 ? '??????' : Math.floor(t * 2) % 2 ? '010110' : '101001';
    for (let i = 0; i < 6; i++) px(g, bits[i] === '1' ? '#9df28a' : '#3d6b45', x - 26 + i * 10, top + 74, 6, 6);
  } else if (boss === 2) { // 자료구조: 쌓인 블록. HP가 줄면 블록이 빠진다
    const colors = ['#4a6fa5', '#d98c4a', '#7aa05a', '#b3546c'];
    const count = 4 - stage;
    for (let i = 0; i < count; i++) {
      const at = top + 70 - i * 22;
      const shift = (i % 2 ? 6 : -6) * (stage === 2 ? 2 : 1);
      px(g, colors[i], x - 40 + shift, at, 80, 20);
      px(g, '#fff3', x - 40 + shift, at, 80, 4);
    }
    const head = top + 70 - (count - 1) * 22;
    eyes(g, x, head + 2, 16, stage === 0 ? 1 : stage, '#fffaf0'); // 블록 안이라 눈썹 없이
    mouth(g, x, head + 18, stage, '#fffaf0');
    for (let i = 0; i < 3; i++) px(g, '#e9e2d0', x + 50, top + 34 + i * 18, 14, 14); // 옆에 선 큐
  } else if (boss === 3) { // 컴퓨터구조: 다섯 단 공장
    for (let i = 0; i < 5; i++) {
      const h = 18 + (i % 2) * 8;
      px(g, '#8b90a0', x - 52 + i * 22, top + 30 - h, 14, h);
      if (i < 5 - stage * 2) {
        const u = (t * 0.8 + i * 0.3) % 1;
        px(g, '#eef1f6', x - 50 + i * 22, top + 26 - h - u * 16, 8, 6);
      }
    }
    px(g, '#5d6478', x - 58, top + 30, 116, 62);
    px(g, '#737b93', x - 58, top + 30, 116, 8);
    eyes(g, x, top + 46, 24, stage, '#ffd94f');
    mouth(g, x, top + 70, stage, '#ffd94f');
    for (let i = 0; i < 5; i++) px(g, Math.floor(t * 4) % 5 === i ? '#ffd94f' : '#3d4254', x - 48 + i * 22, top + 82, 12, 6);
  } else if (boss === 4) { // 알고리즘 1페이즈: 정렬 막대
    const heights = stage === 0 ? [34, 52, 84, 62, 42, 70] : stage === 1 ? [34, 42, 84, 52, 62, 70] : [30, 40, 50, 60, 72, 84];
    heights.forEach((h, i) => {
      px(g, i % 2 ? '#d9405c' : '#b3213f', x - 54 + i * 18, top + 92 - h, 16, h);
      px(g, '#ffb3c0', x - 54 + i * 18, top + 92 - h, 16, 4);
    });
    eyes(g, x, top + 58, 18, stage, '#fffaf0');
    mouth(g, x, top + 78, stage, '#fffaf0');
  } else { // 알고리즘 2페이즈: 그래프 거미. HP가 줄면 노드가 꺼진다
    const nodes = [[-58, 14], [-42, 78], [-6, -2], [42, 76], [58, 10], [16, 88]];
    nodes.forEach(([a, b], i) => {
      for (let k = 1; k < 10; k++) px(g, '#e9e2d0', x + (a * k) / 10, top + 42 + ((b - 42) * k) / 10, 4, 4);
      blob(g, i < 6 - stage * 2 ? '#8fe0d0' : '#4b5d63', x + a, top + b, 8);
    });
    blob(g, '#3a2b52', x, top + 42, 32);
    eyes(g, x, top + 30, 13, stage, '#ff8f8f');
    mouth(g, x, top + 56, stage, '#ff8f8f');
  }
}

export function drawPaper(g: G): void {
  const { x, y, w, h } = PAPER;
  px(g, '#0003', x + 8, y + 8, w, h);
  px(g, '#fffdf3', x, y, w, h);
  for (let i = 0; i < 14; i++) px(g, '#dbe6ee', x + 16, y + 56 + i * 20, w - 32, 2);
  px(g, '#e6a3a3', x + 34, y + 46, 2, h - 60);
  px(g, '#3a2b28', x + 16, y + 24, w - 32, 2);
}

export function drawPencil(g: G, x: number, y: number, t: number): void {
  x = Math.round(x / 2) * 2;
  y = Math.round(y / 2) * 2;
  for (let i = 0; i < 4; i++) {
    px(g, '#f2b632', x + 2 + i * 2, y - 6 - i * 2, 4, 4);
    px(g, '#d99a1c', x + 4 + i * 2, y - 4 - i * 2, 2, 2);
  }
  px(g, '#ef8fa0', x + 10, y - 14, 4, 4);
  px(g, '#2c0a16', x - 6, y - 6, 12, 12); // 밝은 바탕에서 보이게 진한 테두리
  px(g, '#fff', x - 4, y - 4, 8, 8); // 판정 위치(D65)
  px(g, Math.sin(t * 10) > 0 ? '#d8404a' : '#2b2320', x - 2, y - 2, 4, 4);
}

function drawBullet(g: G, b: Bullet, x: number, y: number): void {
  const color = b.red ? '#d8404a' : '#3a2b28';
  if (b.glyph === '*') { // 빨간 채점 표시
    for (let i = -3; i < 4; i++) {
      px(g, color, x + i * 2, y + i * 2, 4, 4);
      px(g, color, x + i * 2, y - i * 2, 4, 4);
    }
  } else if (b.glyph === '▮') px(g, '#b3213f', x - 5, y - 5, 10, 10);
  else if (b.glyph === '▣') { // 파랑은 정답 조각에만 쓴다
    px(g, '#8a4b22', x - 7, y - 7, 14, 14);
    px(g, '#f0b36a', x - 3, y - 3, 6, 6);
  } else if (b.glyph === '●' || b.glyph === '○') {
    blob(g, color, x, y, 6);
    if (b.glyph === '○') blob(g, '#fffdf3', x, y, 3);
  } else if (b.glyph === '➤') { // 가는 쪽을 가리키는 화살
    const [ux, uy] = [Math.sign(Math.round(b.vx)), Math.sign(Math.round(b.vy))];
    for (let i = 0; i < 4; i++) {
      px(g, color, x + ux * (6 - i * 2) - (uy ? i * 2 : 0) - 2, y + uy * (6 - i * 2) - (ux ? i * 2 : 0) - 2, uy ? i * 4 + 4 : 4, ux ? i * 4 + 4 : 4);
    }
  } else if (b.glyph === '¤') { // 버그
    for (let i = -1; i < 2; i++) px(g, '#3a2b28', x - 8, y + i * 4 - 1, 16, 2);
    blob(g, '#5f7f3a', x, y, 6);
    px(g, '#d8404a', x - 2, y - 2, 4, 4);
  } else if (b.glyph === '◆') { // 점수판
    for (let i = -3; i <= 3; i++) px(g, '#8a4b22', x - (6 - Math.abs(i) * 2), y + i * 2, 12 - Math.abs(i) * 4 + 2, 2);
  } else if (b.glyph === '▶') {
    blob(g, '#7aa05a', x, y, 6);
    px(g, '#fffdf3', x - 2, y - 2, 4, 4);
  } else {
    if (b.glyph.length > 1) { // 글자 탄이 겹쳐도 읽히게 불투명한 조각을 깐다
      px(g, '#3a2b28', x - 14, y - 8, 28, 16);
      px(g, '#fffdf3', x - 12, y - 6, 24, 12);
    }
    g.font = `${b.glyph.length > 1 ? 11 : 22}px Galmuri11, sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = color;
    g.fillText(b.glyph, Math.round(x), Math.round(y) + (b.glyph.length > 1 ? 4 : 7));
  }
}

export function drawDodge(g: G, d: Dodge, t: number): void {
  const { boxWidth: w, boxHeight: h } = d.spec;
  const left = Math.round(ARENA.x - w / 2);
  const top = Math.round(ARENA.y - h / 2);
  px(g, '#fff8d6', left, top, w, h);
  for (let i = 0; i < w - 4; i += 12) {
    px(g, '#3a2b28', left + i, top - 2, 8, 2);
    px(g, '#3a2b28', left + i, top + h, 8, 2);
  }
  for (let i = 0; i < h - 4; i += 12) {
    px(g, '#3a2b28', left - 2, top + i, 2, 8);
    px(g, '#3a2b28', left + w, top + i, 2, 8);
  }
  g.save();
  g.beginPath();
  g.rect(left, top, w, h);
  g.clip();
  for (const b of d.bullets) drawBullet(g, b, left + b.x, top + b.y);
  // 정답 조각은 글자 탄에 덮이지 않게 탄 위에 그린다. 맞는 점(연필)은 그 위
  if (d.shard) {
    const u = Math.sin(t * 6) > 0 ? 2 : 0;
    px(g, '#2f7fd6', left + d.shard.x - 6 - u, top + d.shard.y - 6 - u, 12 + u * 2, 12 + u * 2);
    px(g, '#bfe0ff', left + d.shard.x - 2, top + d.shard.y - 2, 4, 4);
  }
  if (d.spec.preview) { // 손으로 추적: 곧 나올 탄이 들어올 자리
    for (const b of d.pending.flatMap((shot) => shot.bullets)) {
      px(g, '#2f9e6b', left + Math.max(4, Math.min(w - 4, b.x)) - 3, top + Math.max(4, Math.min(h - 4, b.y)) - 3, 6, 6);
    }
  }
  for (const s of d.sparks) { // 스친 자리의 불꽃
    const far = 3 + (d.t - s.t) * 30;
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) px(g, '#e0a92c', left + s.x + dx * far - 1, top + s.y + dy * far - 1, 3, 3);
  }
  for (const b of d.bullets) { // 상자 밖에서 뜸을 들이는 탄은 들어올 자리에 깜빡이는 표시를 낸다
    if (!b.red || !b.wait || b.wait <= 0 || Math.floor(t * 10) % 2) continue;
    const x = left + Math.max(5, Math.min(w - 5, b.x));
    const y = top + Math.max(8, Math.min(h - 8, b.y));
    px(g, '#d8404a', x - 2, y - 7, 5, 9);
    px(g, '#d8404a', x - 2, y + 4, 5, 3);
  }
  g.restore();
  if (d.invincible <= 0 || Math.floor(d.invincible * 12) % 2) drawPencil(g, left + d.pencil.x, top + d.pencil.y, t);
  for (const dir of warnings(d)) {
    const v = DIR[dir];
    const x = ARENA.x - Math.sign(v.x) * (w / 2 + 14);
    const y = ARENA.y - Math.sign(v.y) * (h / 2 + 14);
    for (let i = 0; i < 3; i++) px(g, '#d8404a', x + v.x * i * 6 - 3, y + v.y * i * 6 - 3, 6, 6);
  }
}

/** 타이밍 시험(D148): 오가는 막대와 맞는 칸 */
export function drawTiming(g: G, d: Timing, t: number): void {
  const w = 320;
  const left = ARENA.x - w / 2;
  const y = ARENA.y;
  const at = (v: number) => Math.round((left + v * w) / 2) * 2;
  px(g, '#3a2b28', left - 4, y - 18, w + 8, 36);
  px(g, '#efe6cf', left, y - 14, w, 28);
  const zone = at(d.zone - d.spec.zone / 2);
  const width = Math.max(4, at(d.zone + d.spec.zone / 2) - zone);
  if (d.spec.graze) px(g, '#bcd8f0', zone - TIMING.near * w, y - 14, width + TIMING.near * w * 2, 28);
  px(g, '#2f7fd6', zone, y - 14, width, 28);
  px(g, '#8fc0f0', zone, y - 14, width, 4);
  const x = at(d.pos);
  const color = d.last === 'good' ? '#2f9f5a' : d.last === 'miss' ? '#d8404a' : '#3a2b28';
  px(g, color, x - 3, y - 26, 6, 52);
  px(g, color, x - 7, y - 32 - (d.pause > 0 ? 0 : Math.round(Math.sin(t * 12)) * 2), 14, 8);
  // 남은 문제: 맞힘 파랑, 틀림 빨강
  for (let i = 0; i < d.spec.maxShards; i++) {
    const dot = ARENA.x - d.spec.maxShards * 11 + i * 22 + 3;
    px(g, '#3a2b28', dot, y + 46, 16, 16);
    px(g, i < d.shards ? '#2f7fd6' : i < d.tries ? '#d8404a' : '#fffdf3', dot + 2, y + 48, 12, 12);
  }
}
