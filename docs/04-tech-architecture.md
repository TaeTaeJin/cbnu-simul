# 04. 기술 구조 (초안)

기준: `decisions.md` (D1, D9, D16, D31, D36~D39). 규칙 수치는 `03-balance.md`, 게임 흐름은 `01-game-design.md`.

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

```ts
type AbilityId = 'ps'|'log'|'lrn'|'com'|'soc'|'cre'|'foc'|'sta';   // 0~20
type ExpId = 'coding'|'project'|'teamwork'|'research'|'infra'|'network'|'ai'; // 0~100 (D34)
type JobId = 'fe'|'be'|'devops'|'sys'|'emb'|'ai';

type Phase =
  | 'create' | 'semesterStart' | 'register' | 'turn1' | 'clubFair' | 'midterm'
  | 'turn2' | 'final' | 'grades' | 'vacation' | 'seasonal' | 'finalBoss' | 'ending';

interface CourseProgress {
  course: number;          // data의 과목 index
  readiness: number | null; // 시작 20 + 능력치×2, 1-1은 +25. 1학년은 문턱 위를 덜 오른다 (D47, D78, D103), 학기 종료 시 소멸 (D18). P 교양은 null (D43)
  prep: number;
  assignment: number | null; // 과제 점수. 같은 과목의 두 번째 과제는 기존 값과 평균 (D42)
  midterm: number | null;
}
interface CourseRecord { course: number; score: number | null; retake: boolean; } // null = P (D43)

interface GameState {
  seed: number; rng: number;               // uint32
  semester: number;                        // 0(1-1) ~ 7(4-2)
  phase: Phase;
  abilities: Record<AbilityId, number>;
  exp: Record<ExpId, number>;
  jobTags: Record<JobId, number>;
  jobTrait: JobId;
  gender: 'm' | 'f';                        // 그림만 달라진다 (D74)
  vacationCards: VacationId[];              // 방학 후보 5장. vacation phase에서만 채워진다 (D90)
  vacationPicked: VacationId[];             // 이번 방학에 이미 고른 카드
  log: string[];                            // 선택 기록(D91). index = 학기*3 + (턴1 0, 턴2 1, 방학 2)
  personality: 'extro' | 'intro';
  major: 'ai' | 'sw' | null;               // 2-2 종료 시 (D14)
  career: 'job' | 'grad' | null;           // 4-1 선언 (D4)
  clubs: { dept: DeptClubId | null; central: CentralClubId | null }; // D58
  clubSemesters: number;                   // 동아리 활동 학기 수 0~8 (D49)
  fatigue: number; mental: number; money: number;
  menhera: boolean; burnoutStreak: number; // D31
  ap: number; usedCaffeine: boolean;
  courses: CourseProgress[];
  history: CourseRecord[];
  retakeQueue: number[];
  cheatsheets: number[];                   // 족보를 가진 과목 index
  items: number[];                         // 아이템별 수량
  activities: { id: number; turnsLeft: number }[];  // AP 선점 (D25)
  offers: number[];                        // 이번 학기 공고 카드
  seenEvents: number[];
  flags: number;                           // 비트 플래그
}
```

보스전 진행 상태(`BattleState`)는 저장하지 않으므로 `GameState`에 넣지 않는다.

코드의 `menhera`는 화면과 문서의 "스트레스 과부하"다 (D102).

## 5. 시드 난수

- `mulberry32`. 상태 32비트 정수 하나(`state.rng`)라 저장이 쉽다.
- 함수형으로 쓴다: `next(rng): [value, nextRng]`. 코어의 모든 무작위는 이것만 쓴다.
- 보스전 시드 = `hash(seed, semester, 시험 종류)`. `state.rng`를 소비하지 않으므로, 보스전 중 껐다 켜도 같은 패턴으로 처음부터 시작한다(D37).
- 탄막 생성은 이 보스전 시드에서 파생한다. 화면 흔들림·파티클 같은 순수 연출만 `Math.random`을 써도 된다.

## 6. 씬 목록과 전환

| 씬 | 역할 |
|---|---|
| Boot | 폰트·공통 에셋 로드, 저장 확인 |
| Title | 새 게임, 이어하기, 도감 |
| Create | 시드·능력치·성향 표시 |
| Register | 수강신청, 2-2 종료 후 세부전공 선택 포함 |
| Campus | 행동 턴(행동, 장소, 상점, 상태창, 이벤트 팝업) |
| ClubFair | 동아리 박람회·가입·탈퇴 |
| Battle | 보스전(메뉴 + 탄막) |
| Grades | 성적 발표 |
| Vacation | 방학 선택, 계절학기 |
| FinalBoss | 취업·대학원 전형 진행(전투는 Battle 재사용) |
| Ending | 엔딩 |
| Dex | 엔딩 도감 |

```
Boot → Title → (새 게임) Create → Register → Campus(턴1)
                       1-1: Campus → Exam(중간) → ClubFair → Campus(턴2) → Battle(모의) → Exam(기말) → Grades
                       그 외: Campus → Battle(중간) → Campus(턴2) → Battle(기말) → Grades
Grades → Vacation → Register (다음 학기)
4-2 이후: Grades → Vacation(계절학기, 필요 시) → FinalBoss ↔ Battle → Ending → Title
```

다음 씬은 `state.phase`만 보고 정하는 함수 하나(`src/game/route.ts`)로 결정한다. 이어하기도 같은 함수를 쓴다. 번아웃 휴학은 학기 종료 시 바로 `ending`으로 간다.

## 7. 보스전 구조

턴 규칙은 core(`src/core/battle/`), 탄막 실행은 game이 맡는다.

```ts
// 모두 reduce로만 바뀐다(D83)
GameState.battle: Battle | null;   // midterm·final에 보스 과목이 있으면 채워지고, 끝나면 null
Action: { type: 'battle', command: 'solve' | 'plan' | 'giveUp' }
      | { type: 'battleItem', item: 'energyBar' | 'earplugs' | 'summary' }
      | { type: 'dodge', hits: number; shards: number }   // 화면이 탄막을 끝내고 넘긴다. 피격 0~9, 조각 0~상한(스치기가 있으면 2배까지 받아 자른다, D128)
Event:  attack { command, damage } | damaged { amount }
      | battleEnd { course, exam, score, reason: 'cleared' | 'turns' | 'down' | 'blank' }  // 화면은 여기서 저장
dodgeSpec(state): DodgeSpec | null; // 회피 단계에서만

interface DodgeSpec {
  pattern: string; seed: number;
  boxWidth: number; boxHeight: number;   // 준비도 높을수록 넓음
  bulletSpeed: number; bulletRate: number;
  directions: 1 | 2 | 3;                 // 탄 방향 단계 (D64)
  preview: boolean;                      // 손으로 추적
  durationMs: number;                    // 7000 (D63)
  hitDamage: number; maxHits: number; maxShards: number;
}
```

- 흐름: 커맨드 → `dodgeSpec` → 탄막 → `dodge` → 다음 턴. HP 0, 3턴 소진, 보스 HP 0, 백지 제출에서 끝난다.
- 시작은 `state.rng`를 읽기만 하고, 보스전 중의 난수는 `battle.rng`를 쓴다. 멘탈·소지품·족보·`state.rng`는 끝날 때 한 번에 바뀐다. 그래서 저장에는 `battle`이 없고, 불러올 때 같은 보스전을 다시 만든다.
- 보스 데이터(패턴 id, 속도, 피해, 방향, 전략)는 `src/data/bosses.ts`, 공식 계수와 조각·박스 상수는 `src/data/balance.ts`의 `BATTLE`.
- 탄막 패턴은 `src/game/battle/patterns/`에 `(t, 시드 난수, spec) → 생성할 탄 목록` 함수로 둔다. 고정 시간 간격(1/60초)으로 갱신해 프레임률에 영향받지 않게 한다.
- 어떤 패턴을 쓸지는 core가 `dodgeSpec.pattern`으로 정한다. 족보가 있으면 첫 패턴 이름과 약점을 미리 보여준다.
- 충돌은 원-원 거리 검사, 탄은 객체 풀. 피격 후 짧은 무적 시간.
- 조작은 방향키/WASD, 메뉴는 마우스+키보드. 난이도 옵션 없음(D38).
- 탭이 가려지면 일시정지한다.

## 8. 화면 크기 (D36, D39)

- 내부 해상도 640×360, `pixelArt: true`, `roundPixels: true`, `Scale.NONE` + `setZoom`.
- 배율은 **실제 화면 픽셀 기준** 정수: `k = max(1, floor(min(innerWidth*dpr/640, innerHeight*dpr/360)))`, `zoom = k / dpr`. 창 크기나 dpr이 바뀌면 다시 계산하고 남는 곳은 검은 여백.
- 배경은 시차 3겹, 정수 좌표로만 이동(D39).
- 한글 도트 폰트는 `public/fonts/`에 두고 Boot에서 로드가 끝난 뒤 텍스트를 만든다. 폰트는 **라이선스 확인 후** 정한다(후보: Galmuri, 확인 필요). 글꼴 원본 크기의 정수배로만 쓴다.

## 9. 배포 (GitHub Pages)

- `vite.config.ts`: `base: '/<저장소 이름>/'`. 저장소 이름은 **미확정**(가정: `cbnu-simul`).
- 에셋 경로는 `import.meta.env.BASE_URL` 기준.
- `.github/workflows/deploy.yml`: `main` push → `npm ci` → `npm test` → `npm run build` → `upload-pages-artifact` → `deploy-pages`.
- 현재 로컬 작업 브랜치가 `master`라서 저장소를 만들 때 브랜치 이름을 맞춰야 한다.

스크립트: `dev`, `build`(`tsc --noEmit && vite build`), `test`(`vitest run`), `typecheck`.

## 10. 저장: 웹 쿠키 (D37)

### 10.1 쿠키 두 개

| 이름 | 내용 |
|---|---|
| `cbnu_save` | 진행 1슬롯 |
| `cbnu_dex` | 본 엔딩 비트마스크, 클리어 횟수 등. 새 게임을 시작해도 남음 |

### 10.2 직렬화 형식

```
<버전>.<체크섬 8자리 16진수>.<base64url(UTF-8 JSON)>
```

- base64url은 `A-Za-z0-9-_`만 써서 쿠키 값에 추가 인코딩이 필요 없다. JSON을 `encodeURIComponent`로 감싸면 최악 상태가 2889바이트로, base64url(2117)보다 크다.
- JSON은 짧은 키와 배열을 쓰고, 문자열 id 대신 data 배열의 index를 저장한다.

| 키 | 뜻 | 키 | 뜻 |
|---|---|---|---|
| sd, rs | 시드, 난수 상태 | ft, mn, gd | 피로, 멘탈, 머니 |
| sm, st | 학기, 단계 | mh, bo | 스트레스 과부하, 번아웃 연속 |
| ab | 능력치 8개 | ap, cf | AP, 카페인 사용 |
| ex | 경험 지표 7개 | cu | 수강 `[과목, 준비도, 평소, 과제, 중간]` |
| tg | 직무 태그 6개 | hs | 이력 `[과목, 점수, 재수강]` |
| jt, ps | 직군 성향, 외향/내향 | rq, cs, it | 재수강, 족보, 아이템 |
| mj, cr, cb, cn | 전공, 진로, 동아리, 동아리 학기 수 | av, of, ev, fl | 활동, 공고, 본 이벤트, 플래그 |

M2에서 실제로 저장하는 키(`src/core/save.ts`)는 위에서 `mj, cr, bo, rq, it, av, ev, fl`을 뺀 것이다. 이 키들은 해당 기능과 함께 M3~M5에서 버전을 올리며 추가한다. 바뀌거나 더해진 것:

| 키 | 뜻 |
|---|---|
| cb | 동아리 `[학부, 중앙]`, 없으면 -1 (D58) |
| cd, ca | 이번 턴 동아리 활동 여부 `[학부, 중앙]`, 이번 학기 활동 여부 |
| ad | 이번 턴 과제 방식: 0 아직 안 함, 1 직접, 2 AI 보조, 3 전적 위임 (D68) |
| gn, vc | 성별(0 남, 1 여), 방학 후보 카드 index (버전 2) |
| iv, bt | 소지품 index, 이번 턴 구매 `[식사, 강의]` (버전 3). `cu`의 7번째는 백지 제출 (버전 3) |
| vp, lg | 이번 방학에 고른 카드 index, 선택 기록 문자열 배열 (버전 4). 기록은 종류 1글자 + 대상 1글자(`src/core/log.ts`) |
| md | 모의시험을 끝냈거나 건너뜀 (버전 5) |
| tr, cr, sc, bn | 세부전공, 진로(없으면 -1), 계절학기 학점, 번아웃 연속 (버전 6) |
| mt, mc, pt, ac, af, fl, en | 공부법, 공부법 후보, 공고, 참여 중 활동 `[id, 남은 턴]`, 실패한 활동, `[해커톤 우승, 컨택]`, 엔딩. `cu`의 8번째는 재수강 (버전 6) |
| of | 친구의 제안(D59), 없으면 -1. 공고 카드는 M4에서 다른 키를 쓴다 |
| cu | 수강 `[과목, 준비도, 평소, 과제, 중간, 기말]` |

### 10.3 크기 측정

아래는 설계 때의 예시 측정이다. M2 코어 테스트의 최악 상태는 `name=value` 2767바이트다.


위 키로 만든 예시 상태를 `1.<체크섬>.<base64url>` 형식으로 인코딩해 Node 24에서 쟀다(2026-12-22). 수치는 모두 최댓값(능력치 20, 지표 100, 점수 100)으로 채웠다.

| 상태 | JSON | 쿠키 값 | `cbnu_save=값` |
|---|---:|---:|---:|
| 새 게임(1-1, 수강 6) | 447 | 607 | 617 |
| 4-2 일반(이력 42, 수강 5, 이벤트 40) | 1026 | 1379 | 1389 |
| 최악(이력 60, 수강 8, 이벤트 128) | 1579 | 2117 | **2127** |

`cbnu_dex`는 66바이트. 최악에서도 4096바이트의 약 52%다. 코어 테스트가 최악 상태의 `name=value`가 **3500바이트 이하**인지 검사한다. 필드를 늘리면 이 테스트로 확인한다.

M3.5(선택 기록 추가) 측정: 턴마다 AP 14를 가장 긴 기록(39글자)으로 채우고 성적 64과목이면 3243바이트, 같은 상태에서 기록이 없으면 2273바이트다. 성적을 100개로 채운 인위적인 상태는 3867바이트로 넘는다. 과목은 64개라 재수강(M4) 전에는 생기지 않는다. 무작위 플레이 100판의 최대는 1312바이트다.

### 10.4 체크섬

- FNV-1a 32비트, 입력은 `고정 salt + 버전 + "." + base64 본문`.
- 불일치하면 불러오지 않고 "저장이 손상되었습니다"를 보여준 뒤 새 게임을 제안한다.
- 소스가 공개라 salt도 보인다. 손으로 값을 고치는 정도만 막는다.

### 10.5 버전 이전

- `migrations[n]: (json_vn) => json_v(n+1)`을 순서대로 적용한 뒤 최신 형식으로 다시 저장한다.
- 현재보다 높은 버전이면 덮어쓰지 않고 새로고침을 안내한다.
- 현재 버전은 7(M5: `fr` 최종 전형 진행, `dg` 위임 횟수, `ac`에 좋은 동료 표시). 6→7은 값이 비어 있고, 전형 직전에 멈춘 판은 지원 화면으로 이어진다. 5→6은 M4의 값이 모두 비어 있다(전공 없이 3학년이 된 판은 학기 시작에 먼저 고른다). 4→5는 모의시험을 아직 안 한 것으로 본다(1-1 판은 그대로 이어져 기말 직전에 열린다). 3→4는 고른 방학 카드·선택 기록 없음. 방학 중이던 저장의 후보 3장은 그대로 두고 여름이면 2장을 고른다. 1→2는 성별 남, 방학 후보 없음. 방학 중이던 저장은 불러올 때 `state.rng`로 후보를 뽑는다. 2→3은 소지품·구매 없음, 백지 제출 아님. 이미 판정한 시험에는 보스전이 열리지 않는다. 다음 자동 저장부터 7로 쓴다. fixture는 `tests/core/m25.test.ts`, `m3.test.ts`, `m35.test.ts`, `m36.test.ts`.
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
- 쿠키는 요청마다 헤더로 전송된다(최대 약 2.2KB).
- Safari는 JS로 만든 쿠키를 7일 뒤 지울 수 있다. 타이틀 화면에 안내한다.

### 10.7 자동 저장 시점

`state.phase`가 바뀔 때마다 저장한다. 행동 하나마다 저장할지는 비용이 작으므로 M4에서 함께 적용해도 된다. 보스전 중에는 저장하지 않으며, 저장된 `phase`가 `midterm`/`final`이고 보스 과목의 점수가 비어 있으면 그 보스전을 처음부터 시작한다.

## 11. 테스트

- 코어: 난수 재현성, 행동별 수치, AP·피로·스트레스 과부하 경계값, 학점, 재수강, 보스 턴 규칙, 저장 왕복·손상·버전·크기
- 전체 진행: 시드를 고정하고 자동 선택으로 1-1부터 엔딩까지 끝나는지 여러 시드로 검사
- 화면: 배율 계산, `route`, 패턴 재현성, 쿠키 어댑터. 나머지는 수동 확인 목록

### 저장 크기 (버전 6)

현실적으로 가장 긴 판(성적 55과목, 선택 기록 24칸×25글자, 공부법·공고·활동 포함)이 약 2,700바이트다. 한도 3,500바이트. 무작위 플레이 1,000판(`tests/core/random-*.test.ts`)도 한도 안이다.

