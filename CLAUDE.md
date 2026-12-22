# cbnu-simul 작업 규칙

## 기준 문서
- `docs/decisions.md`가 최우선(나중에 정한 결정이 우선: M2 착수 결정 > 라운드 4 > 1~3 > 원본 기획서).
- 그다음 `docs/01`~`05`. 시작 전에 맡은 작업 ID를 `docs/05-task-breakdown.md`에서 확인한다.
- 결정과 어긋나는 점은 임의로 고치지 말고 보고한다.

## 경로
- 7b: `src/core/`, `src/data/`, `tests/core/`, 공용 설정 파일
- e3: `src/game/`, `src/platform/`, `src/main.ts`, `index.html`, `vite.config.ts`, `public/`, `.github/workflows/`, `tests/game/`, `tests/platform/`
- 지시받은 경로만 수정한다.

## 코드
- `src/core`, `src/data`: Phaser·DOM·`Math.random`·`Date.now` 금지.
- 게임 상태는 코어의 `reduce`로만 바꾼다.
- data 배열은 뒤에만 추가한다(저장이 index를 쓴다).

## Git·설치
- 작업자는 commit·push하지 않는다. 오케스트레이터가 리뷰 후 `main`에 올린다(D51·D52).
- 패키지 설치는 승인 후.

## 테스트
- `npm test`, `npm run typecheck`, `npm run build`
- 보고 전에 실행하고 결과를 그대로 적는다. 화면 작업은 확인한 수동 절차도 적는다.
- 규칙이나 화면을 바꾸면 `npm run e2e`(바뀐 루트만 브라우저로 점검). 절차와 루트 목록은 `docs/06-testing.md`. 기준값(`--update`)은 오케스트레이터가 변화를 확인한 뒤 저장한다.
