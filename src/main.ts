import Phaser from 'phaser';
import { PENCIL } from './game/cursor';
import { fitDisplay } from './game/display';
import { spark } from './game/fx';
import { FONT } from './game/menu';
import { HEIGHT, WIDTH, screenZoom } from './game/scale';
import { examMode } from './core';
import type { GameState } from './core/types';
import { initSound, music, type SongId } from './game/sound';
import { Battle } from './game/scenes/battle';
import { Campus } from './game/scenes/campus';
import { ClubFair } from './game/scenes/clubFair';
import { Credits } from './game/scenes/credits';
import { Create } from './game/scenes/create';
import { Dex } from './game/scenes/dex';
import { Ending } from './game/scenes/ending';
import { Exam } from './game/scenes/exam';
import { Grades } from './game/scenes/grades';
import { Intro } from './game/scenes/intro';
import { Records } from './game/scenes/records';
import { Register } from './game/scenes/register';
import { Retrospect } from './game/scenes/retrospect';
import { Title } from './game/scenes/title';
import { TurnEnd } from './game/scenes/turnEnd';
import { Tutorial } from './game/scenes/tutorial';
import { Vacation } from './game/scenes/vacation';
import { toggleFullscreen } from './platform/fullscreen';

const zoom = () => screenZoom(window.innerWidth, window.innerHeight, window.devicePixelRatio);

async function main(): Promise<void> {
  // Phaser 텍스트는 그릴 때의 글꼴을 쓰므로 폰트를 먼저 읽는다.
  try {
    const font = new FontFace(FONT, `url(${import.meta.env.BASE_URL}fonts/Galmuri11.woff2)`);
    document.fonts.add(await font.load());
  } catch (error) {
    console.warn('폰트를 읽지 못해 대체 글꼴로 시작합니다.', error);
  }

  const game = new Phaser.Game({
    width: WIDTH,
    height: HEIGHT,
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, zoom: zoom() },
    scene: [Title, Create, ClubFair, Register, Campus, Exam, Grades, Vacation, Ending, Dex, Intro, TurnEnd, Battle, Credits, Tutorial, Retrospect, Records], // 겹쳐 띄우는 장면은 뒤에 둔다
  });
  // E2E 점검용(docs/06). 배포 빌드에서는 이 줄이 사라진다.
  if (import.meta.env.MODE === 'e2e') Object.assign(window, { __g: game });
  // 연필 포인터. Phaser가 버튼에서 벗어날 때 되돌리는 기본값도 연필이다
  game.events.once('ready', () => {
    game.input.defaultCursor = PENCIL;
    game.canvas.style.cursor = PENCIL;
    fitDisplay(game); // 창 크기와 dpr을 매 프레임 살핀다. dpr만 바뀌면 resize 이벤트가 오지 않는다
  });
  window.addEventListener('pointerdown', (e) => spark(e.clientX, e.clientY));
  initSound();
  // 곡은 지금 화면에 맞춘다. 겹쳐 띄운 장면에서는 아래 화면의 곡이 이어진다
  game.events.on('step', () => {
    const on = (key: string) => game.scene.isActive(key) || game.scene.isPaused(key);
    if (on('ending') || on('dex') || on('credits')) return music('ending');
    const scene = game.scene.getScenes(false).find((s) => on(s.scene.key));
    const state = (scene?.sys.settings.data as { state?: GameState } | undefined)?.state;
    if (on('battle')) return state?.battle ? music(examMode(state.battle)) : undefined; // 결과 화면은 곡을 잇는다
    music(`campus${Math.floor((state?.semester ?? 0) / 2) + 1}` as SongId);
  });
  // code는 한글 입력 상태에서도 같다
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleFullscreen();
  });
}

void main();
