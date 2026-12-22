// 3~4학년 보스와 선택 보스의 그림. 2px 격자(D39). stage는 HP가 줄수록 0 → 1 → 2.
// 패턴 id로 고른다. x는 가운데, top은 그림의 윗변(높이 약 96px).
import { blob, px, type G } from '../art';
import { eyes, mouth } from './face';

type Draw = (g: G, t: number, stage: number, x: number, top: number) => void;

const beat = (t: number, speed: number, count: number): number => Math.floor(t * speed) % count;
const text = (g: G, s: string, x: number, y: number, color: string, size = 12): void => {
  g.font = `${size}px Galmuri11, sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(s, Math.round(x), Math.round(y));
};

export const LATE_ART: Record<string, Draw> = {
  // 운영체제: 서로의 자원을 쥔 두 프로세스와 자물쇠
  deadlockWalls: (g, _t, stage, x, top) => {
    for (const side of [-1, 1]) {
      const at = x + side * 36;
      px(g, side < 0 ? '#7a5a9a' : '#3f7d6a', at - 24, top + 30, 48, 58);
      eyes(g, at, top + 40, 10, stage, '#fffaf0');
      mouth(g, at, top + 64, stage, '#fffaf0');
    }
    if (stage < 2) {
      for (let i = 0; i < 9; i++) {
        px(g, '#ffd94f', x - 36 + i * 8, top + 12, 6, 4); // 위 화살: 왼쪽이 오른쪽을 기다린다
        px(g, '#ffd94f', x - 28 + i * 8, top + 94, 6, 4);
      }
      px(g, '#ffd94f', x + 34, top + 16, 4, 12);
      px(g, '#ffd94f', x - 36, top + 80, 4, 12);
    }
    px(g, '#c9ccd4', x - 8, top + 46, 16, 8);
    px(g, '#ffd94f', x - 12, top + 52, 24, 20);
    px(g, '#3a2b28', x - 2, top + 58, 4, 8);
  },
  // 인공지능: 가지를 뻗는 탐색 트리. 가지치기로 잎이 떨어진다
  searchTree: (g, t, stage, x, top) => {
    const leaves = [-52, -28, -8, 12, 32, 54];
    leaves.forEach((a, i) => {
      if (i % 3 < stage) return;
      const from = a < 0 ? -28 : 28;
      for (let k = 1; k <= 8; k++) px(g, '#e9e2d0', x + from + ((a - from) * k) / 8, top + 56 + k * 4, 4, 4);
      blob(g, beat(t, 3, 6) === i ? '#ffd94f' : '#8fe0d0', x + a, top + 90, 7);
    });
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 8; k++) px(g, '#e9e2d0', x + side * k * 3.5, top + 30 + k * 3.2, 4, 4);
      blob(g, '#5a4a8a', x + side * 28, top + 58, 10);
    }
    blob(g, '#3a2b52', x, top + 26, 30);
    eyes(g, x, top + 14, 12, stage);
    mouth(g, x, top + 38, stage);
  },
  // 시스템분석및설계: 화살이 계속 바뀌는 설계도
  changingArrows: (g, t, stage, x, top) => {
    px(g, '#8a6a4a', x - 50, top + 4, 100, 90);
    px(g, '#fffdf3', x - 44, top + 12, 88, 76);
    px(g, '#c9ccd4', x - 16, top, 32, 10);
    eyes(g, x, top + 34, 18, stage, '#3a2b28');
    mouth(g, x, top + 62, stage, '#8a2b3a');
    const turn = beat(t, 1.5, 4);
    [[-32, 20], [32, 20], [32, 76], [-32, 76]].forEach(([a, b], i) => {
      px(g, i === turn ? '#d8404a' : '#7aa05a', x + a - 8, top + b - 4, 16, 8);
      px(g, '#3a2b28', x + a + (i === turn ? -2 : 4), top + b - 8, 4, 16);
    });
    for (let i = 0; i < stage * 2; i++) px(g, '#ffd94f', x + 30 - i * 22, top + 40 + (i % 2) * 34, 20, 18); // 덧붙은 메모
  },
  // 머신러닝1: 손실 골짜기를 굴러 내려가는 공
  gradientWaves: (g, t, stage, x, top) => {
    for (let i = -58; i <= 58; i += 4) px(g, '#e9e2d0', x + i, top + 92 - (i * i) / 48, 4, 6);
    const at = [-40, -20, 0][stage] + Math.sin(t * 2) * (stage === 2 ? 1 : 5);
    const y = top + 72 - (at * at) / 48;
    blob(g, '#d9702e', x + at, y, 20);
    eyes(g, x + at, y - 10, 8, stage, '#fffaf0');
    mouth(g, x + at, y + 8, stage, '#fffaf0');
    for (let i = 0; i < 4; i++) if (beat(t, 4, 4) >= i) px(g, '#ffd94f', x - 6 + i * 2, top + 4 + i * 6, 12 - i * 2, 4);
  },
  // 소프트웨어공학1: 일정이 밀리는 간트 차트
  milestoneWalls: (g, t, stage, x, top) => {
    px(g, '#2f5548', x - 58, top + 4, 116, 90);
    px(g, '#c9a77a', x - 62, top, 124, 6);
    [[-52, 30], [-34, 44], [-8, 36], [6, 46]].forEach(([a, w], i) => {
      px(g, i < stage + 1 ? '#d8404a' : '#ffd94f', x + a, top + 56 + i * 9, w, 6);
    });
    eyes(g, x, top + 16, 20, stage, '#eaf5ea');
    mouth(g, x, top + 40, stage, '#eaf5ea');
    blob(g, '#d8404a', x + 44, top + 14 + beat(t, 3, 2) * 2, 6); // 마감 표시
  },
  // 머신러닝2: 점을 하나하나 따라가느라 꼬인 곡선
  overfitSpiral: (g, t, stage, x, top) => {
    const turns = 3 - stage;
    for (let k = 0; k < 46 * turns; k++) {
      const a = k * 0.14 + t * 1.2;
      const r = 26 + k * 0.22;
      px(g, k % 2 ? '#f29db0' : '#d9405c', x + Math.cos(a) * r, top + 48 + Math.sin(a) * r * 0.75, 4, 4);
    }
    blob(g, '#5a2b4a', x, top + 48, 28);
    eyes(g, x, top + 36, 12, stage, '#ffd94f');
    mouth(g, x, top + 62, stage, '#ffd94f');
    for (let i = 0; i < 6; i++) px(g, '#fffaf0', x - 54 + i * 20, top + 8 + ((i * 37) % 80), 6, 6);
  },
  // 소프트웨어공학2: 큰 버그와 새끼들
  bugSwarm: (g, t, stage, x, top) => {
    const crawl = beat(t, 6, 2) * 4;
    for (let i = 0; i < 3; i++) {
      px(g, '#3a2a1a', x - 56, top + 30 + i * 22 + (i % 2 ? crawl : 0), 24, 4);
      px(g, '#3a2a1a', x + 32, top + 30 + i * 22 + (i % 2 ? 0 : crawl), 24, 4);
    }
    blob(g, '#7aa05a', x, top + 52, 38);
    blob(g, '#4f6f3a', x, top + 22, 18);
    px(g, '#4f6f3a', x - 1, top + 34, 2, 54);
    for (const side of [-1, 1]) px(g, '#3a2a1a', x + side * 16, top, 4, 14);
    eyes(g, x, top + 44, 16, stage, '#fffaf0');
    mouth(g, x, top + 68, stage, '#fffaf0');
    for (let i = 0; i < 2 - stage; i++) blob(g, '#9fbf6a', x + (i ? 50 : -50), top + 90, 8);
  },
  // 캡스톤Ⅰ 중간: 질문을 든 심사위원
  questionVolley: (g, t, stage, x, top) => {
    px(g, '#3b3f55', x - 36, top + 58, 72, 34);
    px(g, '#fffaf0', x - 4, top + 58, 8, 20);
    px(g, '#f3c3a2', x - 28, top + 8, 56, 52);
    px(g, '#8b90a0', x - 30, top + 2, 60, 12);
    for (const side of [-1, 1]) px(g, '#3a2b28', x + side * 14 - 10, top + 24, 20, 2); // 안경테
    eyes(g, x, top + 28, 14, stage, '#fffaf0');
    mouth(g, x, top + 48, stage, '#8a2b3a');
    for (let i = 0; i < 3 - stage; i++) text(g, '?', x - 48 + i * 48, top + 20 + Math.sin(t * 3 + i) * 4 + (i === 1 ? -16 : 0), '#ffd94f', 22);
  },
  // 캡스톤Ⅰ 최종: 긴 탁자의 심사위원 셋
  questionBarrage: (g, t, stage, x, top) => {
    [-40, 0, 40].forEach((a, i) => {
      const bob = beat(t + i * 0.3, 2, 2) * 2;
      px(g, ['#4a3a6a', '#6a2a3a', '#2f5548'][i], x + a - 18, top + 44, 36, 26);
      px(g, '#f3c3a2', x + a - 14, top + 14 + bob, 28, 30);
      px(g, '#3a2a2a', x + a - 14, top + 10 + bob, 28, 8);
      eyes(g, x + a, top + 24 + bob, 7, Math.max(stage, i === 2 ? stage : 0), '#fffaf0');
    });
    px(g, '#8a5e44', x - 62, top + 66, 124, 12);
    px(g, '#6b4632', x - 54, top + 78, 108, 18);
    if (stage < 2) text(g, '!?', x, top + 4, '#ffd94f', 16);
  },
  // 캡스톤Ⅱ 시연: 오류 창이 뜬 노트북
  errorFall: (g, t, stage, x, top) => {
    px(g, '#8b90a0', x - 54, top + 2, 108, 76);
    px(g, '#23202e', x - 48, top + 8, 96, 64);
    px(g, '#c9ccd4', x - 62, top + 78, 124, 10);
    px(g, '#b3213f', x - 40, top + 14, 80, 12);
    text(g, 'ERROR', x, top + 25, '#fff');
    eyes(g, x, top + 34, 18, stage, '#ff8f8f');
    mouth(g, x, top + 58, stage, '#ff8f8f');
    for (let i = 0; i <= stage; i++) {
      px(g, '#fffdf3', x + 34 - i * 40, top + 48 + beat(t, 2, 2) * 2 + i * 8, 28, 20);
      px(g, '#d8404a', x + 34 - i * 40, top + 48 + beat(t, 2, 2) * 2 + i * 8, 28, 6);
    }
  },
  // 졸업작품전시회: 부스와 몰려드는 관람객
  audienceWaves: (g, t, stage, x, top) => {
    px(g, '#54162a', x - 52, top, 104, 22);
    text(g, '졸업작품전', x, top + 16, '#ffe9ec');
    px(g, '#e9e2d0', x - 40, top + 24, 80, 46);
    eyes(g, x, top + 34, 18, stage, '#3a2b28');
    mouth(g, x, top + 56, stage, '#8a2b3a');
    ['#4a6fa5', '#7aa05a', '#d98c4a', '#b3546c', '#7a5a9a'].slice(0, 5 - stage).forEach((color, i) => {
      const bob = Math.round(Math.sin(t * 4 + i * 1.3) * 3);
      px(g, '#f3c3a2', x - 56 + i * 26, top + 68 + bob, 18, 14);
      px(g, color, x - 58 + i * 26, top + 82 + bob, 22, 14);
    });
  },
  // 해커톤: 밤새 울리는 자명종
  hackathonRush: (g, t, stage, x, top) => {
    const ring = stage === 2 ? 0 : (beat(t, 12, 2) * 2 - 1) * 2;
    for (const side of [-1, 1]) {
      blob(g, '#ffd94f', x + side * 30 + ring, top + 14, 14);
      px(g, '#8b90a0', x + side * 26 - 4, top + 84, 8, 12);
    }
    blob(g, '#d9405c', x + ring, top + 52, 40);
    blob(g, '#fffaf0', x + ring, top + 52, 32);
    px(g, '#3a2b28', x + ring - 2, top + 28, 4, 12);
    eyes(g, x + ring, top + 42, 13, stage, '#3a2b28');
    mouth(g, x + ring, top + 66, stage, '#3a2b28');
  },
  // 공모전: 트로피와 점수판
  contestBoard: (g, t, stage, x, top) => {
    for (const side of [-1, 1]) {
      px(g, '#e0a92c', x + side * 40 - 6, top + 12, 12, 8);
      px(g, '#e0a92c', x + side * 46 - 4, top + 18, 8, 22);
      px(g, '#e0a92c', x + side * 40 - 6, top + 38, 12, 8);
    }
    px(g, '#ffd94f', x - 34, top + 6, 68, 50);
    blob(g, '#ffd94f', x, top + 50, 24);
    px(g, '#fff3b8', x - 28, top + 10, 8, 36);
    px(g, '#e0a92c', x - 8, top + 72, 16, 14);
    px(g, '#8a5e44', x - 30, top + 84, 60, 12);
    eyes(g, x, top + 20, 16, stage, '#3a2b28');
    mouth(g, x, top + 46, stage, '#8a2b3a');
    if (stage === 0 && beat(t, 3, 2)) text(g, '✦', x + 52, top + 6, '#fff', 16);
  },
};

/** 최종 전형의 면접관. 옷 색과 소품만 다르게 그린다. */
function examiner(g: G, t: number, stage: number, x: number, top: number, suit: string, tie: string): void {
  px(g, suit, x - 34, top + 56, 68, 36);
  px(g, '#fffaf0', x - 8, top + 56, 16, 22);
  px(g, tie, x - 3, top + 58, 6, 22);
  px(g, '#f3c3a2', x - 26, top + 8, 52, 50);
  px(g, '#3a2a2a', x - 28, top + 2, 56, 12);
  eyes(g, x, top + 24, 13, stage, '#fffaf0');
  mouth(g, x, top + 46 + (beat(t, 2, 2) && stage === 0 ? 1 : 0), stage, '#8a2b3a');
}

Object.assign(LATE_ART, {
  // 코딩테스트: 줄어드는 제한 시간과 코드
  codingTest: (g, t, stage, x, top) => {
    px(g, '#23202e', x - 56, top + 2, 112, 82);
    px(g, '#8b90a0', x - 12, top + 84, 24, 6);
    px(g, '#c9ccd4', x - 30, top + 90, 60, 6);
    px(g, stage === 2 ? '#d8404a' : '#ffd94f', x - 48, top + 10, 96 - ((t * 8) % 96), 6);
    eyes(g, x, top + 30, 18, stage);
    mouth(g, x, top + 54, stage);
    for (let i = 0; i < 4; i++) px(g, ['#9ee6a8', '#8fd0ff', '#f29db0', '#9ee6a8'][i], x - 48 + (i % 2) * 8, top + 66 + i * 4, 30 + ((i * 23) % 50), 2);
    if (beat(t, 2, 2)) text(g, 'RUN', x + 40, top + 30, '#ffd94f');
  },
  // 기술면접: 꼬리를 무는 물음표
  technicalInterview: (g, t, stage, x, top) => {
    examiner(g, t, stage, x, top, '#2f3550', '#4a7fd6');
    for (let i = 0; i < 5 - stage; i++) {
      const a = t * 1.6 - i * 0.5;
      text(g, '?', x + Math.cos(a) * 50, top + 36 + Math.sin(a) * 30, '#ffd94f', 22 - i * 3);
    }
  },
  // 인성면접: 웃는 얼굴 뒤의 압박
  personalityInterview: (g, t, stage, x, top) => {
    examiner(g, t, stage, x, top, '#5a2b3a', '#ffd94f');
    for (const side of [-1, 1]) {
      const push = beat(t, 3, 2) * 4;
      for (let i = 0; i < 3; i++) px(g, '#f29db0', x + side * (44 - push + i * 4) - 2, top + 26 + i * 8, 6, 6);
      for (let i = 0; i < 2; i++) px(g, '#f29db0', x + side * (44 - push + i * 4) - 2, top + 50 - i * 8, 6, 6);
    }
  },
  // 전공구술: 칠판과 분필
  oralExam: (g, t, stage, x, top) => {
    px(g, '#8a5e44', x - 62, top, 124, 70);
    px(g, '#2f5548', x - 56, top + 6, 112, 58);
    text(g, 'O(n log n)', x - 18, top + 24, '#eaf5ea');
    for (let i = 0; i < 12; i++) if (i <= beat(t, 5, 16)) px(g, '#eaf5ea', x + 14 + Math.cos(i * 0.52) * 24, top + 42 + Math.sin(i * 0.52) * 14, 4, 4);
    eyes(g, x - 24, top + 34, 10, stage, '#eaf5ea');
    mouth(g, x - 24, top + 52, stage, '#eaf5ea');
    px(g, '#c9a77a', x - 62, top + 70, 124, 6);
    px(g, '#fffaf0', x + 24 + beat(t, 4, 2) * 4, top + 66, 14, 4);
    px(g, '#4a3a6a', x - 20, top + 76, 40, 18);
  },
  // 면접: 논문을 쌓아 둔 연구실 책상
  labInterview: (g, t, stage, x, top) => {
    examiner(g, t, stage, x, top, '#4f6f3a', '#d98c4a');
    px(g, '#8a5e44', x - 62, top + 76, 124, 10);
    px(g, '#6b4632', x - 54, top + 86, 108, 10);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6 - stage; i++) px(g, i % 2 ? '#fffdf3' : '#e9e2d0', x + side * 46 - 14 + (i % 2) * 2, top + 72 - i * 6, 28, 5);
    }
  },
} satisfies Record<string, Draw>);
