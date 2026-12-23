// 루트 목록. 설명과 추가 방법은 docs/06-testing.md. 번호는 바꾸거나 재사용하지 않는다.
export const SEED = 20261222;

/**
 * place 공부 장소 / asg 과제 방식 / study 턴마다 먼저 하는 집중 공부 횟수 / focus·second 남은 AP의 사용처
 * vacation 방학 방침 rest/project/study 또는 카드 이름(없으면 뽑힌 첫 카드, 기본 rest) / gender 성별(기본 m)
 * skill 보스전 회피마다 [피격, 조각](기본 보통 [2, 4]) / plan false면 전략을 안 씀 / blank 백지 제출 / buy 턴마다 살 것
 * care 이 멘탈 아래면 휴식(기본 35) / team 팀 과목 전선 우선 / offer false면 제안 거절 / mock false면 모의시험 건너뛰기
 * track 세부전공 ai/sw(기본 sw) / career 진로 job/grad(기본 job), change면 4-2에 바꿀 진로 / methods 먼저 고를 공부법 순서
 * join 참여할 대외활동 / style 풀이 방식 solve/rush/check(배열이면 턴마다, 없으면 보스에게 잘 먹히는 방식) / seasonal true면 늘, false면 절대 계절학기를 안 듣는다
 * special 받아들일 특별 엔딩(없으면 모두 거절) / size 지원할 규모 startup/mid/big(기본 mid) / lab 연구실 ai/sys/se/sec(기본 ai)
 * early 3-2에 취업 준비를 시작해 상반기 공채를 본다('decline'이면 합격해도 사양한다)
 * light 3학년부터도 전선을 최소로만 듣는다
 * real 탄막을 실제로 끝까지 한다(없으면 skill의 결과를 넣어 바로 끝낸다)
 * trait 입학 특성 / family 먼저 고를 공부법 계열 / bold 친구의 제안을 크게 벌인다
 * browser: mouse 마우스로 플레이, reload 중간에 새로고침, audit 단계마다 모든 버튼 확인, repeat 턴마다 지난번처럼, finale 엔딩에서 회고와 크레딧까지, dex 이미 본 엔딩(없으면 전부)
 */
export const ROUTES = {
  R01: { name: '학업 도서관', style: 'solve', track: 'ai', career: 'grad', join: ['academic', 'researcher'], place: 'library', asg: 'direct', focus: 'study', job: 'be' },
  R02: { name: '동아리방 족보', size: 'big', track: 'sw', style: ['solve', 'rush', 'check'], methods: ['modelAnswer', 'errorNote'], buy: ['credit'], dept: 'algo', central: 'hobby', place: 'clubRoom', asg: 'direct', focus: 'study', job: 'be', browser: { reload: true } },
  R03: { name: '전 과목 벼락치기', place: 'library', asg: 'delegate', focus: 'all', job: 'fe', caf: true },
  R04: { name: '개인 프로젝트', size: 'big', join: ['hackathon', 'externalProject', 'intern'], style: 'rush', methods: ['sharpSolver', 'strongHeart'], skill: [0, 5], buy: ['book'], vacation: 'project', place: 'library', asg: 'assist', focus: 'project', second: 'dev', study: 1, job: 'be' },
  R05: { name: '팀과 인맥', special: 'clubLegend', lab: 'se', join: ['clubProject'], methods: ['teamLeader'], change: 'grad', gender: 'f', dept: 'webapp', central: 'sports', place: 'clubRoom', asg: 'direct', focus: 'club', second: 'team', study: 1, job: 'fe', team: true, browser: { mouse: true, reload: true } },
  R06: { name: 'AI 개발 공부', size: 'big', track: 'ai', join: ['openSource', 'contest'], methods: ['promptSmith'], gender: 'f', vacation: 'books', dept: 'ai', place: 'library', asg: 'assist', focus: 'dev', study: 1, job: 'ai' },
  R07: { name: 'AI 위임과 알바', size: 'startup', buy: ['meal', 'lecture', 'credit', 'arduino'], vacation: 'bootcamp', place: 'library', asg: 'delegate', focus: 'work', study: 1, job: 'fe', caf: true },
  R08: { name: '동아리 중심', size: 'startup', join: ['clubProject', 'contest'], style: 'check', methods: ['walker'], dept: 'algo', central: 'hobby', place: 'clubRoom', asg: 'assist', focus: 'club', second: 'leisure', study: 1, job: 'sys', browser: { audit: true } },
  R09: { name: '휴식 없이 갈아넣기', methods: ['caffeineBody', 'nightOwl'], skill: [5, 1], buy: ['arduino', 'laptop'], place: 'library', asg: 'delegate', focus: 'study', second: 'exercise', job: 'emb', caf: true, care: -1, offer: false },
  R10: { name: '균형', track: 'ai', join: ['openSource', 'intern'], career: 'grad', change: 'job', central: 'reading', place: 'library', asg: 'direct', focus: 'club', second: 'project', study: 2, job: 'be', team: true, browser: { audit: true } },
  R11: { name: '건강 관리', plan: false, central: 'sports', place: 'library', asg: 'direct', focus: 'club', second: 'heal', study: 1, job: 'devops', browser: { reload: true } },
  R12: { name: '보안과 DevOps', join: ['openSource', 'intern'], buy: ['homelab', 'credit'], vacation: 'work', dept: 'secsys', central: 'reading', place: 'library', asg: 'assist', focus: 'club', second: 'dev', study: 1, job: 'devops', team: true },
  R13: { name: '과제 미제출', seasonal: false, light: true, gender: 'f', place: 'library', asg: 'skip', focus: 'study', job: 'be' },
  R14: { name: '백지 제출', blank: true, place: 'library', asg: 'direct', focus: 'project', second: 'dev', job: 'sys' },
  R16: { name: '해커톤과 창업', special: 'founder', join: ['hackathon', 'contest', 'externalProject'], style: 'rush', skill: [0, 5], vacation: 'project', place: 'library', asg: 'assist', focus: 'project', second: 'dev', study: 1, job: 'fe', caf: true, browser: { reload: true } },
  R17: { name: '학점과 연구', special: 'professor', track: 'ai', career: 'grad', join: ['researcher', 'academic'], methods: ['deepFocus', 'modelAnswer'], skill: [0, 5], dept: 'ai', vacation: 'study', buy: ['laptop'], place: 'library', asg: 'direct', focus: 'study', job: 'ai', caf: true },
  R18: { name: '조기 취업', early: true, size: 'mid', join: ['openSource', 'intern'], methods: ['sharpSolver', 'modelAnswer'], skill: [0, 5], buy: ['book'], vacation: 'project', place: 'library', asg: 'direct', focus: 'project', second: 'dev', study: 1, job: 'be', browser: { reload: true } },
  R19: { name: '상반기 합격 뒤 하반기', early: 'decline', size: 'startup', skill: [1, 5], buy: ['credit', 'homelab'], vacation: 'project', place: 'library', asg: 'assist', focus: 'project', second: 'dev', study: 1, job: 'cloud' },
  R20: { name: '지난번처럼', dept: 'algo', size: 'startup', place: 'library', asg: 'direct', focus: 'project', second: 'review', study: 1, job: 'emb', vacation: 'cert', browser: { repeat: true } },
  R21: { name: '특성과 크게 벌이기', trait: 'diligent', family: 'people', bold: true, size: 'startup', join: ['openSource'], central: 'hobby', place: 'library', asg: 'direct', focus: 'project', second: 'club', study: 1, job: 'fe', vacation: 'project', browser: { finale: true, dex: ['jobMid'] } },
  R15: { track: 'ai', methods: ['summarizer'], name: '자투리 복습', mock: false, place: 'library', asg: 'direct', focus: 'project', second: 'review', study: 1, job: 'be', browser: { reload: true } },
};
/** 보스전(탄막·타이밍·순서)을 실제 시간으로 하는 판. 오래 걸려 --all과 --routes B1에서만 돈다. */
export const REAL = { B1: { ...ROUTES.R01, name: '탄막 실제 플레이', real: true, browser: { real: true } } };
/** 아직 눌러 보지 않은 행동부터 고르는 판. 행동 종류를 모두 실행하려고 여러 시드로 돈다. */
export const COVER = Object.fromEntries([31, 48, 65, 82, 101, 202, 303, 404].map((seed, i) =>
  [`C${i + 1}`, { ...ROUTES[['R05', 'R10', 'R08', 'R01'][i % 4]], name: `행동 전수 ${i + 1}`, seed, browser: { cover: true } }]));
