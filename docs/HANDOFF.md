# 진행 상황 인계 (중간 세이브: 2026-12-22)

새 세션은 이 파일 → `decisions.md` → `research/` 순서로 읽고 이어서 진행한다.

## 역할
- 오케스트레이터(Opus 세션): 사용자와 grill-me 인터뷰, 문서 확정, 작업 분해·지시·리뷰. 직접 코드를 쓰지 않는다.
- 작업자: Claude Code Sonnet 5.5 세션 2개(`cbnu-simul-b4`, `cbnu-simul-77`). SendMessage로 지시하고 완료 보고를 받는다. 세션 이름은 재시작 후 바뀔 수 있으니 ListAgents로 다시 확인한다.
- 작업자 규칙: 지시받은 경로만 수정, git commit 금지, 끝나면 3~5줄 요약 보고.

## 지금까지 한 일
- git init, grill-me·grilling 스킬 설치(`.claude/skills/`, 출처 mattpocock/skills)
- 원본 기획서 보관: `00-original-spec-v0.2.md` (6.5절까지만 있음)
- 사전 조사 완료: `research/cbnu-curriculum.md`, `research/final-boss-reference.md`
- grill-me 라운드 1~3 완료 → `decisions.md` D1~D25

## 다음 할 일
1. grill-me 라운드 4: `decisions.md`의 "남은 인터뷰" 항목. 한 라운드에 지금 답할 수 있는 질문을 모두 묶어 번호와 추천안을 붙여 묻는다.
2. 인터뷰를 마치면 문서를 작성한다(작업자에게 초안을 맡기고 오케스트레이터가 리뷰):
   - `01-game-design.md` GDD, `02-curriculum.md` 과목→게임 데이터 매핑, `03-balance.md` 수치표
   - `04-tech-architecture.md` (Vite + TS + Phaser 3, 규칙 엔진 분리, LocalStorage 스키마)
   - `05-task-breakdown.md` 작업 단위와 완료 기준, 루트 `CLAUDE.md` 작업자 규칙
3. 개발 단계: b4는 코어 규칙 엔진, 77은 Phaser 화면·보스전. 마일스톤 M1~M5(계획 파일 참고)

## 계획 원본
`/home/user/.claude/plans/94452e99-48d6-473f-965d-f58cbfe5ce22-drafts/plan-for-review.md`
