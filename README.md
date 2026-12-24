# 대학생활 로그라이크 (cbnu-simul)

충북대 소프트웨어학부의 4년을 다룬 도트 로그라이크 RPG입니다. 8학기 동안 공부, 프로젝트, 동아리, 휴식에 시간을 나눠 쓰고, 마지막에는 취업에 도전하거나 대학원에 진학합니다.

![타이틀 화면](docs/images/title.png)

## 해 보기

**<https://taetaejin.github.io/cbnu-simul/>**

PC와 키보드로 하는 게임이고 한국어만 지원합니다.

### 직접 실행하기

[Node.js](https://nodejs.org/) 22.12 이상(22 또는 24)이 필요합니다.

```bash
git clone https://github.com/TaeTaeJin/cbnu-simul.git
cd cbnu-simul
npm ci
npm run dev
```

브라우저에서 <http://localhost:5173/cbnu-simul/>을 엽니다.

## 어떤 게임인가

### 턴마다 할 일 고르기

시험마다 두 턴이 있습니다. 행동력(AP)을 공부, 개발, 동아리, 과제, 알바, 휴식에 나눠 씁니다. 멘탈과 피로가 무너지면 효율이 떨어지고, 심하면 휴학합니다.

![캠퍼스 화면](docs/images/campus.png)

### 시험은 보스전

전필 과목의 시험은 세 턴짜리 보스전입니다. 시험 방식은 과목마다 셋 중 하나입니다. 잘 먹히는 풀이는 판마다 바뀌고, 보스의 한마디가 힌트입니다.

| 탄막 피하기 | 타이밍 맞추기 | 순서 맞추기 |
|---|---|---|
| ![탄막 시험](docs/images/exam-dodge.png) | ![타이밍 시험](docs/images/exam-timing.png) | ![순서 시험](docs/images/exam-order.png) |
| 20초 동안 피하며 파란 정답 조각을 모읍니다 | 막대가 파란 칸에 올 때 누릅니다 | 섞인 코드와 절차를 차례대로 고릅니다 |

![풀이 고르기](docs/images/exam-command.png)

### 졸업과 그 뒤

130학점을 채우고 진로를 정합니다. 3-2부터 취업을 준비하면 4-1 뒤의 상반기 공채로 조기 취업할 수도 있습니다. 엔딩은 12종이고 도감에 모입니다. 엔딩을 볼 때마다 다음 판에 고를 수 있는 입학 특성이 열리고, 4년의 회고와 크레딧이 나옵니다.

| 성적표 | 엔딩 |
|---|---|
| ![성적 화면](docs/images/grades.png) | ![조기 취업 엔딩](docs/images/ending.png) |

| 4년의 회고 | 입학 특성 |
|---|---|
| ![4년의 회고](docs/images/retrospect.png) | ![입학 특성 고르기](docs/images/traits.png) |

## 조작

| 키 | 하는 일 |
|---|---|
| 숫자키, 방향키 + Enter, 마우스 | 메뉴 고르기 |
| 방향키 또는 WASD | 탄막 피하기 |
| Space 또는 클릭 | 타이밍 맞추기 |
| S / B / H | 상점 / 가방 / 도움말 |
| Q / C | 할 일 / 과목·능력치 펼치기 |
| R | 지난번처럼(지난 턴의 행동을 한 번에) |
| Tab / F / Esc | 일정 / 전체 화면 / 뒤로 |

진행 상황은 브라우저 쿠키에 자동으로 저장됩니다. Safari는 7일 뒤 지울 수 있습니다.

## 개발

Vite, TypeScript, Phaser 3를 씁니다. 게임 규칙은 화면과 분리된 순수 TypeScript(`src/core`, `src/data`)이고, 화면은 `src/game`에 있습니다.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사와 배포용 빌드(`dist/`) |
| `npm test` | 단위 테스트 |
| `npm run e2e` | 실제 브라우저로 끝까지 플레이하는 점검. Playwright의 크로미움이나 `CHROME_PATH`가 필요합니다 |

`main`에 푸시하면 테스트와 빌드를 거쳐 GitHub Pages에 자동으로 배포됩니다.

설계와 결정의 기록은 [`docs/`](docs/)에 있습니다. [게임 디자인](docs/01-game-design.md), [밸런스](docs/03-balance.md), [기술 구조](docs/04-tech-architecture.md), [테스트](docs/06-testing.md)부터 보면 됩니다.

## 알려 둘 점

개인이 재미로 만든 프로젝트이며 충북대학교의 공식 자료가 아닙니다. 과목은 공개된 교육과정을 참고했지만 일부는 게임용으로 바꾸거나 더했습니다. 기업, 교수, 동아리, 동료는 모두 가상입니다. 수강 계획은 학교의 공식 안내를 확인하세요.

## 라이선스

코드와 그림, 소리는 [MIT License](LICENSE)입니다. 글꼴 Galmuri11(SIL OFL 1.1)과 Phaser(MIT)의 고지는 [`public/CREDITS.md`](public/CREDITS.md)에 있습니다.
