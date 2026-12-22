import Phaser from 'phaser';
import { FONT } from './game/menu';
import { HEIGHT, WIDTH, integerZoom } from './game/scale';
import { Campus } from './game/scenes/campus';
import { ClubFair } from './game/scenes/clubFair';
import { Create } from './game/scenes/create';
import { Exam } from './game/scenes/exam';
import { Grades } from './game/scenes/grades';
import { Intro } from './game/scenes/intro';
import { Register } from './game/scenes/register';
import { Title } from './game/scenes/title';
import { Tutorial } from './game/scenes/tutorial';
import { Vacation } from './game/scenes/vacation';

const zoom = () => integerZoom(window.innerWidth, window.innerHeight, window.devicePixelRatio);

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
    scene: [Title, Create, ClubFair, Register, Campus, Exam, Grades, Vacation, Intro, Tutorial], // 겹쳐 띄우는 Tutorial은 campus 뒤에 둔다
  });
  // E2E 점검용(docs/06). 배포 빌드에서는 이 줄이 사라진다.
  if (import.meta.env.MODE === 'e2e') Object.assign(window, { __g: game });
  // dpr만 바뀌면 resize 이벤트가 오지 않으므로 매 프레임 비교한다.
  game.events.on('step', () => {
    const next = zoom();
    if (game.scale.zoom !== next) game.scale.setZoom(next);
  });
}

void main();
