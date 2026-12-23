# 04. 기술 구조 (초안)

기준: `decisions.md`. 지금 코드와 2026-12-23에 대조했다. 규칙 수치는 `03-balance.md`, 게임 흐름은 `01-game-design.md`.

## 1. 스택

- Vite + TypeScript(`strict`) + Phaser 3(`^3`, Phaser 4로 올리지 않음) + Vitest
- 서버 없음, 런타임 의존성은 Phaser 하나
- three.js·Blender 미사용(D9)

## 2. 규칙 엔진과 Phaser 분리

```
core (순수 TS) ← game (Phaser) ← main.ts
data (상수)    ← core, game
platform (브라우저 API) ← game, main.ts
```

`src/core`와 `src/data`에서 금지: `phaser` import, `window`·`document` 등 DOM, `Math.random`, `Date.now`. 테스트가 소스를 읽어 검사한다.

화면은 상태를 직접 바꾸지 않는다.

```ts
// src/core/index.ts : game·platform이 쓰는 유일한 입구
export function newGame(seed: number): GameState;
export function reduce(state: GameState, action: Action): { state: GameState; events: GameEvent[] };
export function availableActions(state: GameState): Action[];
export function encodeSave(state: GameState): string;
export function decodeSave(raw: string): { ok: true; state: GameState } | { ok: false; reason: 'format' | 'checksum' | 'version' };
```

`GameEvent`는 연출용 알림(성장 수치, 족보 획득, 스트레스 과부하 진입 등)이다. 화면은 이벤트를 재생한 뒤 새 상태를 다시 그린다.

## 3. 폴더 구조와 담당

| 경로 | 내용 | 담당 |
|---|---|---|
| `src/core/` | 상태, 리듀서, 난수, 학점, 보스 턴 규칙, 직렬화 | 7b |
| `src/data/` | 과목, 행동, 이벤트, 보스 수치(02·03 반영) | 7b |
| `tests/core/` | 코어 테스트 | 7b |
| `package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore` | 공용 설정 | 7b |
| `src/game/` | Phaser 씬, UI, 탄막 | e3 |
| `src/platform/` | 쿠키 읽기·쓰기 | e3 |
| `src/main.ts`, `index.html`, `vite.config.ts`, `public/`, `.github/workflows/` | 진입점, 에셋, 배포 | e3 |
| `tests/game/`, `tests/platform/` | 화면 쪽 순수 로직 테스트 | e3 |

e3에게 코어 타입이나 함수가 더 필요하면 직접 고치지 않고 오케스트레이터에게 요청한다.

## 4. 상태 타입

정본은 `src/core/types.ts`의 `GameState`다. 아래는 큰 묶음만 적는다.

| 묶음 | 필드 |
|---|---|
| 진행 | `seed`, `rng`, `semester`(0=1-1 ~ 7=4-2), `phase`, `half`(시험 전 첫 턴 1, 둘째 턴 2) |
| 캐릭터 | `abilities`(0~25), `exp`(7개, 0~200), `jobTags`(0~100), `jobTrait`, `gender`, `personality` |
| 동아리 | `clubs`, `clubDone`, `clubActive`, `clubSemesters` |
| 자원 | `fatigue`, `mental`, `money`, `menhera`, `ap`, `usedCaffeine`, `burnout` |
| 학기 | `courses`, `history`, `cheatsheets`, `items`, `bought`, `assignmentDone`, `offer`, `vacationCards`, `vacationPicked`, `seasonalCredits`, `log`, `mockDone` |
| 랜덤 이벤트 | `event`(지금 뜬 카드), `seenEvents` |
| 3~4학년 | `track`, `career`, `jobPrep`(취업 준비), `methods`, `methodCards`, `postings`, `activities`, `failed`, `hackathonWon`, `labContact`, `delegated` |
| 끝 | `finalRun`(최종 전형 진행), `ending`, `battle`(진행 중인 보스전, 저장하지 않음) |

`Phase`: `create | semesterStart | register | turn1 | clubFair | midterm | turn2 | final | grades | vacation | seasonal | finalBoss | ending`

코드의 `menhera`는 화면과 문서의 "스트레스 과부하"다 (D102).

## 5. 시드 난수

- `mulberry32`. 상태 32비트 정수 하나(`state.rng`)라 저장이 쉽다.
- 함수형으로 쓴다: `next(rng): [value, nextRng]`. 코어의 모든 무작위는 이것만 쓴다.
- 보스전 난수는 `state.rng`와 보스 번호에서 만든 `battle.rng`다. 시작할 때 `state.rng`를 소비하지 않으므로, 보스전 중 껐다 켜도 같은 패턴으로 처음부터 시작한다(D37).
- 회피마다의 탄막 시드는 `battle.rng`에서 뽑는다. 화면 흔들림·파티클 같은 순수 연출만 `Math.random`을 써도 된다.

## 6. 씬 목록과 전환

`src/game/scenes/`: title, intro, create, clubFair(학기 시작·동아리), register, campus(행동 턴), battle, exam(시험 결과), grades, vacation, ending(계절학기·최종 전형 화면 포함, `finalScreens.ts`), records(선택 기록), dex, tutorial, turnEnd(시험 직전의 턴 정리, D148).

다음 장면은 `state.phase`와 보스전 여부만 보고 `src/game/route.ts`가 정한다. 이어하기도 같은 함수를 쓴다. 번아웃 휴학과 졸업 유예는 바로 `ending`으로 간다.

## 7. 보스전 구조

턴 규칙은 core(`src/core/battle/`), 탄막 실행은 game이 맡는다.

```ts
// 모두 reduce로만 바뀐다(D83)
GameState.battle: Battle | null;   // 시험(midterm·final), 선택 보스(turn1·turn2), 최종 전형(finalBoss)
Action: { type: 'battle', command: 'solve' | 'rush' | 'check' | 'plan' | 'giveUp' }
      | { type: 'dodge', hits: number; shards: number }   // 화면이 라운드를 끝내고 넘긴다. 세 시험 방식이 같다(D148). 피격 0~maxHits, 조각 0~상한(스치기가 있으면 2배까지 받아 자른다, D128)
      | { type: 'skipPractice' }
      | { type: 'event', choice: 0 | 1 } // 카드가 떠 있으면 이것만 (D131)
Event:  attack { command, damage } | damaged { amount } | revived { hp }
      | battleEnd { course, exam, score, reason: 'cleared' | 'turns' | 'down' | 'blank' }  // 화면은 여기서 저장
      | practiceEnd | momentum | stageEnd { round, score, pass } | retry { size }
      | randomEvent { event } | eventResult { event, choice, success, short }
seenThrough(state, style): boolean; // 간파(D135)
atRisk(state): number[];             // 이대로면 F인 수강 과목(D138)
eventOptions(state): { effect, blocked: 'money' | 'ap' | null, short }[]; // 카드 선택지
dodgeSpec(state): DodgeSpec | null; // 회피 단계에서만

interface DodgeSpec {
  pattern: string; seed: number;
  boxWidth: number; boxHeight: number;   // 준비도 높을수록 넓음. 넓은 책상 ×1.2
  bulletSpeed: number; bulletRate: number;
  directions: 1 | 2 | 3;                 // 탄 방향 단계 (D64)
  preview: boolean;                      // 손으로 추적
  calm?: true; shield?: number;          // 전략 효과
  durationMs: number;                    // 탄막 20000 (D149)
  hitDamage: number; maxHits: number; maxShards: number;
  graze?: true; eraser?: true;           // 공부법 스치기·지우개. 화면이 실행한다
}
```

보스의 풀이 방식 상성은 `src/core/matchup.ts`가 시드와 보스로 정한다(D158). 저장하지 않는다. 화면은 `knowsStyle`이 참인 방식만 표시하고, 모르는 방식은 상성이 없는 시드로 어림해 피해로도 새지 않게 한다.

- 시험 방식은 `BOSSES[].mode`('dodge' | 'timing' | 'order'). 라운드의 규칙은 Phaser 없는 `src/game/battle/engine.ts`, `timing.ts`, `order.ts`에 있고 순서 문제는 `src/data/puzzles.ts`다. 타이밍·순서 보스의 옛 탄막 패턴 코드는 쓰이지 않지만 남겨 두었다.
- 흐름: 커맨드 → `dodgeSpec` → 탄막 → `dodge` → 다음 턴. HP 0, 3턴 소진, 보스 HP 0, 백지 제출에서 끝난다.
- 시작은 `state.rng`를 읽기만 하고, 보스전 중의 난수는 `battle.rng`를 쓴다. 멘탈·소지품·족보·`state.rng`는 끝날 때 한 번에 바뀐다. 그래서 저장에는 `battle`이 없고, 불러올 때 같은 보스전을 다시 만든다.
- 보스 데이터(패턴 id, 속도, 피해, 방향, 전략)는 `src/data/bosses.ts`, 공식 계수와 조각·박스 상수는 `src/data/balance.ts`의 `BATTLE`·`STYLES`·`MATCHUP`, 전형의 규모별 값은 `src/data/final.ts`.
- 탄막 패턴은 `src/game/battle/patterns/`에 `(t, 시드 난수, spec) → 생성할 탄 목록` 함수로 둔다. 고정 시간 간격(1/60초)으로 갱신해 프레임률에 영향받지 않게 한다.
- 어떤 패턴을 쓸지는 core가 `dodgeSpec.pattern`으로 정한다. 족보가 있으면 첫 패턴 이름과 약점을 미리 보여준다.
- 충돌은 원-원 거리 검사, 탄은 객체 풀. 피격 후 짧은 무적 시간.
- 조작은 방향키/WASD, 메뉴는 마우스+키보드. 난이도 옵션 없음(D38).
- 탭이 가려지면 일시정지한다.

## 8. 화면 크기 (D36, D39)

- 내부 해상도 640×360, `pixelArt: true`, `roundPixels: true`, `Scale.NONE` + `setZoom`. 전체 화면은 F.
- 배율은 **실제 화면 픽셀 기준** 0.5 단위(D92, `src/game/scale.ts`). 창 크기나 dpr이 바뀌면 다시 계산하고 남는 곳은 검은 여백.
- 배경은 고정하고 작은 움직임만 남긴다(D69).
- 글꼴은 Galmuri11(SIL OFL 1.1, `public/CREDITS.md`). 원본 크기의 정수배로만 쓴다.

## 9. 배포 (D154)

`main`에 푸시하면 `.github/workflows/deploy.yml`이 단위 테스트와 빌드를 거쳐 GitHub Pages에 올린다. 브라우저 점검(e2e)은 푸시 전에 직접 돌린다. `vite.config.ts`의 `base`는 `/cbnu-simul/`이고 브랜치는 `main`이다.

스크립트: `dev`, `build`(`tsc --noEmit && vite build`), `test`(`vitest run`), `typecheck`, `e2e`(`docs/06-testing.md`).

## 10. 저장: 웹 쿠키 (D37)

### 10.1 쿠키 두 개

| 이름 | 내용 |
|---|---|
| `cbnu_save` | 진행 1슬롯 |
| `cbnu_dex` | 본 엔딩 비트마스크와 클리어 횟수(`1.<체크섬>.<비트>.<횟수>`, `src/core/dex.ts`). 새 게임을 시작해도 남음 |
| `cbnu_tutorial`, `cbnu_battle_guide` | 안내를 봤는지 (D71) |

### 10.2 직렬화 형식

```
<버전>.<체크섬 8자리 16진수>.<base64url(UTF-8 JSON)>
```

- base64url은 `A-Za-z0-9-_`만 써서 쿠키 값에 추가 인코딩이 필요 없다. JSON을 `encodeURIComponent`로 감싸면 최악 상태가 2889바이트로, base64url(2117)보다 크다.
- JSON은 짧은 키와 배열을 쓰고, 문자열 id 대신 data 배열의 index를 저장한다.

저장 키(`src/core/save.ts`, 버전 10):

| 키 | 뜻 |
|---|---|
| sd, rs, sm, st | 시드, 난수 상태, 학기, 단계 |
| ab, ex, tg, jt, gn, ps | 능력치 8, 경험 7, 직무 태그 7, 성향, 성별, 외향/내향 |
| cb, cd, ca, cn | 동아리 `[학부, 중앙]`, 이번 턴 활동, 이번 학기 활동, 활동 학기 수 |
| ft, mn, gd, mh, ap, cf, bn | 피로, 멘탈, 머니, 과부하, AP, 카페인 사용, 번아웃 연속 |
| ad, of, bt, iv, cs | 과제 방식, 친구의 제안, 이번 턴 구매, 장비와 책, 족보 |
| vc, vp, sc, lg, md | 방학 후보, 고른 카드, 계절학기 학점, 선택 기록, 모의시험 |
| cu | 수강 `[과목, 준비도, 평소, 과제, 중간, 기말, 백지, 재수강]` |
| hs | 이력 `[과목, 점수, 재수강]` |
| tr, cr, mt, mc, pt, ac, af, fl | 세부전공, 진로, 공부법, 후보, 공고, 참여 중 활동 `[id, 남은 턴, 좋은 동료]`, 실패, `[해커톤 우승, 컨택]` |
| fr, dg, en | 최종 전형 진행, 위임 횟수, 엔딩 |
| ti, tt, lt, fo, dn | 입학 특성, 이번 턴과 지난 턴의 행동, 이어질 이벤트, 끝낸 활동 (버전 9 이하는 없음) |
| ev, se | 지금 뜬 랜덤 카드, 나온 카드 (버전 7 이하는 없음) |

### 10.3 크기

쿠키 하나에 3500자까지 담고, 넘으면 `cbnu_save2`에 이어 담는다(`src/game/store.ts`, D151). 체크섬은 이어 붙인 전체에 건다. 전체는 **7000자 이하**여야 한다(최악 상태 약 3,540자). 코어 테스트가 최악 상태와 무작위 플레이(`tests/core/random-*.test.ts`, 평소 200판, `FULL=1`이면 1,000판)에서 검사한다. 버전 6에서 잰 현실적으로 가장 긴 판(성적 55과목, 선택 기록 24칸×25글자)은 약 2,700바이트다.

### 10.4 체크섬

- FNV-1a 32비트, 입력은 `고정 salt + 버전 + "." + base64 본문`.
- 불일치하면 불러오지 않고 "저장이 손상되었습니다"를 보여준 뒤 새 게임을 제안한다.
- 소스가 공개라 salt도 보인다. 손으로 값을 고치는 정도만 막는다.

### 10.5 버전 이전

- `migrations[n]: (json_vn) => json_v(n+1)`을 순서대로 적용한 뒤 최신 형식으로 다시 저장한다.
- 현재보다 높은 버전이면 덮어쓰지 않고 새로고침을 안내한다.
- 현재 버전은 9(M6). 8→9: 시험 전 둘째 턴으로 보고(`half` 2), 없앤 소지품은 산 값을 머니로 돌려주고, 클라우드 태그는 0이다. 7→8은 이벤트 카드. 버전 7(M5: `fr` 최종 전형 진행, `dg` 위임 횟수, `ac`에 좋은 동료 표시). 6→7은 값이 비어 있고, 전형 직전에 멈춘 판은 지원 화면으로 이어진다. 5→6은 M4의 값이 모두 비어 있다(전공 없이 3학년이 된 판은 학기 시작에 먼저 고른다). 4→5는 모의시험을 아직 안 한 것으로 본다(1-1 판은 그대로 이어져 기말 직전에 열린다). 3→4는 고른 방학 카드·선택 기록 없음. 방학 중이던 저장의 후보 3장은 그대로 두고 여름이면 2장을 고른다. 1→2는 성별 남, 방학 후보 없음. 방학 중이던 저장은 불러올 때 `state.rng`로 후보를 뽑는다. 2→3은 소지품·구매 없음, 백지 제출 아님. 이미 판정한 시험에는 보스전이 열리지 않는다. 다음 자동 저장부터 최신 버전으로 쓴다. fixture는 `tests/core/m25.test.ts`, `m3.test.ts`, `m35.test.ts`, `m36.test.ts`.
- 이전 버전 저장 문자열을 테스트 fixture로 남긴다. data 배열의 순서를 바꾸지 않는다.

### 10.6 쿠키 속성

```
cbnu_save=...; Path=/<저장소>/; Max-Age=34560000; SameSite=Lax; Secure
```

- `Path`는 `import.meta.env.BASE_URL`.
- `Max-Age` 400일(Chrome의 상한). 저장할 때마다 갱신된다.
- `Secure`는 `location.protocol === 'https:'`일 때만 붙인다.
- `Domain`은 지정하지 않는다. JS로 읽어야 하므로 `HttpOnly`는 쓸 수 없다.
- `Path`는 보안 경계가 아니다. 같은 `<계정>.github.io`의 다른 페이지가 읽거나 바꿀 수 있다.
- 쓰고 나서 다시 읽어 확인한다. 실패하면(쿠키 차단 등) "저장 안 됨"을 표시한다.
- 쿠키는 요청마다 헤더로 전송된다(최대 약 3.6KB).
- Safari는 JS로 만든 쿠키를 7일 뒤 지울 수 있다. 타이틀 화면에 안내한다.

### 10.7 자동 저장 시점

`state.phase`나 턴(`half`)이 바뀔 때마다 저장한다. 보스전 중에는 저장하지 않으며, 저장된 `phase`가 `midterm`/`final`이고 보스 과목의 점수가 비어 있으면 그 보스전을 처음부터 시작한다.

## 11. 테스트

- 코어: 난수 재현성, 행동별 수치, AP·피로·스트레스 과부하 경계값, 학점, 재수강, 보스 턴 규칙, 저장 왕복·손상·버전·크기
- 전체 진행: 시드를 고정하고 자동 선택으로 1-1부터 엔딩까지 끝나는지 여러 시드로 검사. 단계가 바뀔 때마다 저장을 왕복해 같은 상태인지 본다
- 화면: 배율 계산, `route`, 패턴 재현성, 쿠키 어댑터. 나머지는 수동 확인 목록
