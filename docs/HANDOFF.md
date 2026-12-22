# 진행 상황 인계 (중간 세이브: 2026-12-22)

새 세션은 이 파일 → `decisions.md` → `research/` 순서로 읽고 이어서 진행한다.

## 역할
- 오케스트레이터(Opus 세션): 사용자와 grill-me 인터뷰, 문서 확정, 작업 분해·지시·리뷰. 직접 코드를 쓰지 않는다.
- 작업자: Claude Code Sonnet 5.5 세션 2개(현재 `cbnu-simul-7b`, `cbnu-simul-e3`). SendMessage로 지시하고 완료 보고를 받는다. 세션 이름은 재시작 후 바뀔 수 있으니 ListAgents로 다시 확인한다.
- 작업자 규칙: 지시받은 경로만 수정, git commit 금지, 끝나면 3~5줄 요약 보고.

## 지금까지 한 일
- git init, grill-me·grilling 스킬 설치(`.claude/skills/`, 출처 mattpocock/skills)
- 원본 기획서 보관: `00-original-spec-v0.2.md` (6.5절까지만 있음)
- 사전 조사 완료: `research/cbnu-curriculum.md`, `research/final-boss-reference.md`
- grill-me 라운드 1~4 완료 → `decisions.md` D1~D80 (충돌 시 라운드 4 우선)

## 다음 할 일
1. 문서 초안 01~05 완료, 리뷰·2차 시뮬레이션 반영(D41~D50). 보고 페이지 원본은 `report/index.html`
2. **M1 완료(2026-12-22).** 새 게임 → 1-1 → 성적까지 키보드·마우스로 진행된다. 실행: `npm ci && npm run dev`. 리뷰 9건(코어 1, 화면 8) 수정 후 `main`에 push
3. **M2 완료(2026-12-22).** 1-1~2-2 성적까지 진행(시험은 자동 판정), 동아리 두 갈래, 좋은 동료·친구의 제안, 선택별 배경, 쿠키 저장·이어하기. 결정은 D57~D68. 점검은 `06-testing.md`(`npm run e2e`), 기준값은 `tests/e2e/baseline.json`
4. **M2.5 완료(2026-12-22).** 플레이 피드백 D69~D80 반영: 배경 고정, 인트로·튜토리얼·설명·도움말, 상태 막대와 아이콘, 성별, 일정표, 동아리 유지·바꾸기, 1-1 준비도 보정, 방학 3번, 할 일 목록과 과제 미제출 0점. 저장 버전 2(버전 1도 이어짐). 소리(D76)는 M5
   - **다음: M3 보스전**(사용자 승인 후 시작). 기준은 D57·D63~D66과 프로토타입 `docs/report/index.html`. 상점도 M3에서 넣고 알바의 쓸모를 다시 확인. 시작할 때 `npm run e2e -- --no-browser`로 바뀐 루트 0개부터 확인
5. **M4 밸런스 숙제:** 방학이 들어간 뒤 한 분야만 파면 2-2에 코딩 98, 프로젝트 100, 팀 협업 100으로 상한에 닿는다(정답지 검사, 2026-12-22). 3~4학년 성장 여지를 위해 상한이나 후반 성장률을 조정한다
6. 러브콜·번아웃 엔딩 0%, 동아리의 전설 0~2%는 M5 밸런스에서 조건 조정. private 저장소의 GitHub Pages는 요금제에 따라 막힐 수 있어 M5 전에 확인

## 계획 원본
`/home/user/.claude/plans/94452e99-48d6-473f-965d-f58cbfe5ce22-drafts/plan-for-review.md`
