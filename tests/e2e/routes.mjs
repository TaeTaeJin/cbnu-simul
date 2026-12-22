// 루트 목록. 설명과 추가 방법은 docs/06-testing.md. 번호는 바꾸거나 재사용하지 않는다.
/** 점검 종료 지점. 마일스톤이 끝나면 늘린다. */
export const LAST_SEMESTER = 3; // 2-2
export const SEED = 20261222;

/**
 * place 공부 장소 / asg 과제 방식 / study 턴마다 먼저 하는 집중 공부 횟수 / focus·second 남은 AP의 사용처
 * vacation 방학 방침 rest/project/study 또는 카드 이름(없으면 뽑힌 첫 카드, 기본 rest) / gender 성별(기본 m)
 * skill 보스전 회피마다 [피격, 조각](기본 보통 [2, 4]) / plan false면 전략을 안 씀 / blank 백지 제출 / buy 턴마다 살 것
 * care 이 멘탈 아래면 휴식(기본 35) / team 팀 과목 전선 우선 / offer false면 제안 거절 / mock false면 모의시험 건너뛰기
 * real 탄막을 실제로 끝까지 한다(없으면 skill의 결과를 넣어 바로 끝낸다)
 * browser: mouse 마우스로 플레이, reload 중간에 새로고침, audit 단계마다 모든 버튼 확인
 */
export const ROUTES = {
  R01: { name: '학업 도서관', place: 'library', asg: 'direct', focus: 'study', job: 'be' },
  R02: { name: '동아리방 족보', buy: ['summary'], dept: 'algo', central: 'hobby', place: 'clubRoom', asg: 'direct', focus: 'study', job: 'be', browser: { reload: true } },
  R03: { name: '전 과목 벼락치기', place: 'library', asg: 'delegate', focus: 'all', job: 'fe', caf: true },
  R04: { name: '개인 프로젝트', skill: [0, 5], buy: ['book'], vacation: 'project', place: 'library', asg: 'assist', focus: 'project', second: 'dev', study: 1, job: 'be' },
  R05: { name: '팀과 인맥', gender: 'f', dept: 'webapp', central: 'sports', place: 'clubRoom', asg: 'direct', focus: 'club', second: 'team', study: 1, job: 'fe', team: true, browser: { mouse: true, reload: true } },
  R06: { name: 'AI 개발 공부', gender: 'f', vacation: 'books', dept: 'ai', place: 'library', asg: 'assist', focus: 'dev', study: 1, job: 'ai' },
  R07: { name: 'AI 위임과 알바', buy: ['meal', 'lecture', 'energyBar', 'earplugs', 'summary'], vacation: 'bootcamp', place: 'library', asg: 'delegate', focus: 'work', study: 1, job: 'fe', caf: true },
  R08: { name: '동아리 중심', dept: 'algo', central: 'hobby', place: 'clubRoom', asg: 'assist', focus: 'club', second: 'leisure', study: 1, job: 'sys', browser: { audit: true } },
  R09: { name: '휴식 없이 갈아넣기', skill: [5, 1], buy: ['energyBar', 'earplugs'], place: 'library', asg: 'delegate', focus: 'study', second: 'exercise', job: 'emb', caf: true, care: -1, offer: false },
  R10: { name: '균형', central: 'reading', place: 'library', asg: 'direct', focus: 'club', second: 'project', study: 2, job: 'be', team: true, browser: { audit: true } },
  R11: { name: '건강 관리', plan: false, central: 'sports', place: 'library', asg: 'direct', focus: 'club', second: 'heal', study: 1, job: 'devops', browser: { reload: true } },
  R12: { name: '보안과 DevOps', vacation: 'work', dept: 'secsys', central: 'reading', place: 'library', asg: 'assist', focus: 'club', second: 'dev', study: 1, job: 'devops', team: true },
  R13: { name: '과제 미제출', gender: 'f', place: 'library', asg: 'skip', focus: 'study', job: 'be' },
  R14: { name: '백지 제출', blank: true, place: 'library', asg: 'direct', focus: 'project', second: 'dev', job: 'sys' },
  R15: { name: '자투리 복습', mock: false, place: 'library', asg: 'direct', focus: 'project', second: 'review', study: 1, job: 'be', browser: { reload: true } },
};
/** 보스 6개의 탄막을 실제 시간으로 하는 판. 오래 걸려 --all과 --routes B1에서만 돈다. */
export const REAL = { B1: { ...ROUTES.R01, name: '탄막 실제 플레이', real: true, browser: { real: true } } };
/** 아직 눌러 보지 않은 행동부터 고르는 판. 행동 종류를 모두 실행하려고 여러 시드로 돈다. */
export const COVER = Object.fromEntries([31, 48, 65, 82, 101, 202, 303, 404].map((seed, i) =>
  [`C${i + 1}`, { ...ROUTES[['R05', 'R10', 'R08', 'R01'][i % 4]], name: `행동 전수 ${i + 1}`, seed, browser: { cover: true } }]));
