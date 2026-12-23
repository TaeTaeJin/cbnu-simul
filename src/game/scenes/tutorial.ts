import Phaser from 'phaser';
import type { GameState } from '../../core/types';
import { label, menu, panel } from '../menu';
import { markTutorialSeen } from '../tutorialSeen';

type Area = [number, number, number, number];
/** campus 첫 메뉴의 열 수와 버튼 너비. 친구의 제안이 있으면 여섯 칸이 된다. */
export interface Grid {
  cols: number;
  width: number | number[];
}

/** 첫 행동 턴 안내(D71). 강조할 곳은 campus 화면의 좌표이거나 첫 메뉴의 버튼 번호(0부터)다. */
const STEPS: { area: Area | number; text: string }[] = [
  { area: [228, 4, 60, 22], text: 'AP는 행동력입니다.\n행동할 때마다 쓰고, 턴마다 새로 채워집니다.' },
  { area: [292, 4, 272, 22], text: '멘탈과 피로를 살피세요.\n멘탈이 낮거나 피로가 높으면 덜 배웁니다.' },
  { area: 0, text: '공부하면 시험 준비도가 오릅니다.\n두 턴이 지나면 그 준비도로 시험을 봅니다.' },
  { area: 3, text: '과제는 시험마다 하나입니다.\n시험 전까지 안 내면 0점입니다.' },
  { area: [238, 34, 184, 20], text: '상점(S), 가방(B), 도움말(H)은 여기서 엽니다.\n왼쪽 할 일은 Q, 오른쪽 과목은 C로 펼칩니다.' },
  { area: 7, text: '할 일을 마쳤으면 턴을 마칩니다.\n턴이 끝나면 멘탈과 피로가 조금 회복됩니다.' },
];

/** campus 위에 띄운다. 그동안 campus는 멈춰 있어 버튼이 눌리지 않는다. */
export class Tutorial extends Phaser.Scene {
  constructor() {
    super('tutorial');
  }

  // state는 점검 도구가 장면의 상태를 규칙 엔진과 비교하는 데 쓴다
  create({ state, grid, step = 0 }: { state: GameState; grid: Grid; step?: number }): void {
    const { area, text } = STEPS[step];
    // menu()의 배치: 왼쪽 위 (8, 284), 간격 4, 높이 34
    const widths = Array.from({ length: grid.cols }, (_, c) => (typeof grid.width === 'number' ? grid.width : grid.width[c]));
    const [x, y, w, h]: Area = typeof area !== 'number' ? area : [
      widths.slice(0, area % grid.cols).reduce((sum, width) => sum + width + 4, 8),
      284 + Math.floor(area / grid.cols) * 38, widths[area % grid.cols], 34,
    ];
    const shade = (sx: number, sy: number, sw: number, sh: number) =>
      this.add.rectangle(sx, sy, sw, sh, 0x000000, 0.6).setOrigin(0);
    shade(0, 0, 640, y);
    shade(0, y + h, 640, 360 - y - h);
    shade(0, y, x, h);
    shade(x + w, y, 640 - x - w, h);
    this.add.rectangle(x, y, w, h).setOrigin(0).setStrokeStyle(3, 0xffd94f);

    panel(this, 120, 110, 400, 96);
    label(this, 320, 146, text).setOrigin(0.5).setAlign('center');
    label(this, 320, 190, `${step + 1} / ${STEPS.length}`, '#ffc4cf').setOrigin(0.5);

    const close = () => {
      markTutorialSeen();
      this.scene.resume('campus');
      this.scene.stop();
    };
    menu(this, [
      {
        text: step + 1 < STEPS.length ? '다음' : '시작하기',
        help: '다음 안내로 갑니다. (Enter)',
        run: () => (step + 1 < STEPS.length ? this.scene.restart({ state, grid, step: step + 1 }) : close()),
      },
      { text: '건너뛰기', help: '안내를 닫습니다. (Esc)', run: close },
    ], 222, 232, 96, 28, 2, false, 108);
    this.input.keyboard!.on('keydown-ESC', close);
  }
}
