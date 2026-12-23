export type AbilityId = 'ps' | 'log' | 'lrn' | 'com' | 'soc' | 'cre' | 'foc' | 'sta'; // 0~20
export type ExpId = 'coding' | 'project' | 'teamwork' | 'research' | 'infra' | 'network' | 'ai'; // 0~100 (D34)
export type JobId = 'fe' | 'be' | 'devops' | 'sys' | 'emb' | 'ai' | 'cloud'; // 뒤에만 추가한다(D146)
export type DeptClubId = 'algo' | 'webapp' | 'ai' | 'secsys'; // 학부 학술 (D58)
export type CentralClubId = 'sports' | 'reading' | 'hobby'; // 중앙 (D58)
export type ClubId = DeptClubId | CentralClubId;
export type ClubSlot = 'dept' | 'central';
export type Place = 'library' | 'clubRoom';
export type WorkId = 'campus' | 'cafe' | 'tutor';
export type OfferId = 'teamProject' | 'groupStudy'; // D59
export type Gender = 'm' | 'f'; // 그림만 달라진다 (D74)
export type VacationId = // 인턴은 M4 (D79, D90)
  | 'project' | 'books' | 'rest' | 'work' | 'bootcamp'
  | 'hackathon' | 'networking' | 'opensource' | 'contest' | 'cert' | 'travel' | 'volunteer' | 'paper'
  | 'seasonal' | 'capstoneFix'; // 계절학기(D108)와 캡스톤 보완 발표(D44). 뽑는 카드가 아니다
export type VacationBlock = 'picked' | 'money' | 'coding'; // 방학 카드를 고를 수 없는 이유
export type MoodId = 'good' | 'best'; // 컨디션 좋음, 최상 (D89)
export type LogSlot = 'turn1' | 'turn2' | 'vacation';

/** 선택 기록 한 건(D91). 대상만 있고 결과 수치는 없다. */
export type Choice =
  | { type: 'focusStudy'; course: number; place: Place }
  | { type: 'studyAll'; place: Place }
  | { type: 'review'; course: number }
  | { type: 'devStudy' | 'project' | 'teamProject'; job: JobId }
  | { type: 'clubActivity'; club: ClubId }
  | { type: 'exercise' | 'leisure' | 'rest' | 'caffeine' }
  | { type: 'work'; work: WorkId }
  | { type: 'assignment'; mode: AssignmentMode }
  | { type: 'buy'; item: Exclude<ShopItemId, 'lecture'> | RetiredItemId }
  | { type: 'buy'; item: 'lecture'; job: JobId }
  | { type: 'acceptOffer'; job: JobId }
  | { type: 'acceptOffer'; course: number }
  | { type: 'boldOffer'; job: JobId; success: boolean } // 크게 벌인 제안과 그 결과 (D159)
  | { type: 'boldOffer'; course: number; success: boolean }
  | { type: 'event'; event: EventId; choice: 0 | 1 }
  | { type: 'vacation'; card: VacationId };

export type Phase =
  | 'create' | 'semesterStart' | 'register' | 'turn1' | 'clubFair' | 'midterm'
  | 'turn2' | 'final' | 'grades' | 'vacation' | 'seasonal' | 'finalBoss' | 'ending';

export type ExamId = 'midterm' | 'final';
export type GearId = 'homelab' | 'laptop' | 'arduino'; // 졸업까지 남는 장비 (D147)
export type ShopItemId = 'meal' | 'book' | 'lecture' | 'credit' | GearId; // D84
export type RetiredItemId = 'energyBar' | 'earplugs' | 'summary'; // M6에서 없앤 소지품. 옛 선택 기록에만 나온다
export type ItemId = 'book' | GearId; // 가지고 있을 수 있는 것. 종류마다 1개
export type ExamMode = 'dodge' | 'timing' | 'order'; // 탄막, 타이밍, 순서 맞추기 (D148)
export type SpecialId = // 전략 효과
  | 'debug' | 'weakness' | 'trace' | 'forwarding' | 'divide' | 'memo'
  | 'preempt' | 'prune' | 'ask' | 'normalize' | 'sprint' | 'earlyStop' | 'refactor' | 'demo' | 'backup' | 'showcase';
export type SolveStyle = 'solve' | 'rush' | 'check'; // 풀이, 몰아 풀기, 검토 (D110)
export type BattleCommand = SolveStyle | 'plan' | 'giveUp'; // + 전략, 백지 제출
export type TrackId = 'ai' | 'sw'; // 세부전공 (D14)
export type CareerId = 'job' | 'grad'; // 진로 (D4)
export type EventBossId = 'hackathon' | 'contest'; // 선택 보스 (D25)
export type ActivityId = // 대외활동 공고 (D25). 뒤에만 추가한다
  | EventBossId | 'clubProject' | 'academic' | 'openSource' | 'externalProject' | 'intern' | 'researcher';
export type MethodId = // 공부법 (D111). 뒤에만 추가한다
  | 'errorNote' | 'questionKing' | 'modelAnswer' | 'strongHeart' | 'caffeineBody' | 'earlyBird' | 'nightOwl'
  | 'summarizer' | 'teamLeader' | 'promptSmith' | 'lastMinute' | 'frugal' | 'walker' | 'checker' | 'deepFocus'
  | 'sharpSolver' | 'graze' | 'eraser' | 'bigDesk' | 'secondWind';
export type FamilyId = 'night' | 'study' | 'people' | 'field'; // 공부법의 계열 (D160)
export type TraitId = // 입학 특성 (D161). 뒤에만 추가한다
  | 'plain' | 'builder' | 'diligent' | 'prodigy' | 'scholar' | 'founder' | 'social' | 'comeback' | 'easygoing';
export type EventId = // 랜덤 이벤트 (D131). 뒤에만 추가한다
  | 'seniorMeal' | 'laptop' | 'cold' | 'eventStaff' | 'gameNight' | 'ghostMember' | 'scholarship' | 'serverDown'
  | 'festival' | 'heatWave' | 'clubShow' | 'ossIssue' | 'juniorAsk' | 'firstSnow'
  | 'weekendHack' | 'resale' | 'examRumor' | 'labDoor' | 'speechSub' | 'portfolio' // D159
  | 'ghostReturn' | 'labSeminar' | 'juniorReturn' | 'prMerged'; // 앞의 선택에서 이어지는 카드
export type Season = 'spring' | 'summer' | 'fall' | 'winter'; // 1학기 턴1 봄, 턴2 여름, 2학기 가을, 겨울 (D95)
/** 선택지의 효과. 화면이 그대로 숫자로 보여 준다. 성장 효율과 성향 보너스는 곱하지 않는다 */
export type EventEffect = Partial<Record<ExpId | AbilityId | 'ap' | 'money' | 'fatigue' | 'mental' | 'readiness', number>>;
export interface EventChoice {
  label: string;
  effect: EventEffect;
  check?: { ability: AbilityId; min: number; fail: EventEffect }; // 능력치가 모자라면 effect 대신 fail
  gamble?: { base: number; ability: AbilityId; per: number; fail: EventEffect }; // 확률 = base + 능력치×per. 실패하면 effect 대신 fail (D159)
  then?: EventId; // 다음 학기에 이어질 카드. gamble이면 성공했을 때만
  short?: EventEffect; // AP가 모자라도 고를 수 있고, 그때는 effect 대신 이것
}
/** 지금 뜬 카드의 선택지 하나. 화면은 effect를 보여 주고, blocked면 끄고 이유를 적는다 */
export interface EventOption {
  effect: EventEffect;
  blocked: 'money' | 'ap' | null;
  short: boolean; // AP가 모자라 short 효과가 적용된다
  chance: number | null; // 성공 확률. 확실한 선택이면 null
}
export interface EventDef {
  id: EventId;
  title: string;
  text: string;
  from?: number; // 이 학기부터 (0 = 1-1)
  season?: Season;
  club?: true; // 동아리원만
  gpa?: number; // 누적 평점이 이 이상
  chain?: true; // 앞의 선택에서만 나온다
  choices: [EventChoice, EventChoice];
}
export type EndingId = // D23, D49, D118
  | 'jobStartup' | 'jobMid' | 'jobBig' | 'grad' | 'founder' | 'professor' | 'clubLegend'
  | 'jobFail' | 'gradFail' | 'burnout' | 'deferred' | 'jobEarly'; // jobEarly: 상반기 공채 조기 취업 (D152)
export type CompanySize = 'startup' | 'mid' | 'big';
export type LabId = 'ai' | 'sys' | 'se' | 'sec'; // AI, 시스템, SW공학, 네트워크·보안 (D22)
export type RoundId = 'coding' | 'technical' | 'personality' | 'oral' | 'interview';
export type SpecialEndingId = 'founder' | 'professor' | 'clubLegend';
/**
 * 최종 전형의 진행. offer 특별 제안 → apply 지원 → papers 서류 결과(취업)
 * → ready 다음 전형 앞 → battle 보스전 → (다음 ready 또는 ending)
 */
export interface FinalRun {
  step: 'offer' | 'apply' | 'papers' | 'ready' | 'battle' | 'hired' | 'missed'; // 뒤의 둘은 상반기 공채의 결과
  job: JobId | null;
  size: CompanySize | null;
  lab: LabId | null;
  round: number; // 이번(다음) 전형의 순번
  scores: number[]; // 끝낸 전형의 보스 점수
  retried: boolean; // 규모를 낮춰 다시 지원했다 (D21)
  spring: boolean; // 4-1 뒤의 상반기 공채. 떨어져도 끝나지 않는다 (D152)
}
/** 서류 점수와 통과선 (D119) */
export interface DocumentScore {
  parts: { id: 'tag' | 'project' | 'coding' | 'gpa' | 'teamwork' | 'ai' | 'percent' | 'research'; value: number }[];
  score: number;
  cut: number | null; // 대학원 서류는 통과선 없이 합산한다
}
export type Outlook = 'easy' | 'fair' | 'hard'; // 여유, 해볼 만함, 어려움
export interface Dex { seen: EndingId[]; clears: number }
export interface Activity { id: ActivityId; turns: number; buddy?: true } // turns: 남은 턴. 0이면 선택 보스를 치를 차례
export interface CreditPlan {
  earned: number; // 이수 학점 (계절학기 포함)
  remaining: number; // 졸업까지 남은 학점
  semestersLeft: number; // 성적이 아직 안 나온 학기 수
  perSemester: number; // 학기마다 필요한 학점. 마지막 계절학기로 채울 몫은 뺀다
  cap: number; // 이번 학기 학점 상한 (D145)
  reachable: boolean; // 상한까지 듣고 마지막 계절학기를 쓰면 졸업할 수 있는가
  bySeasonal: boolean; // 남은 학점을 마지막 계절학기만으로 채울 수 있는가
}
export type BattleEndReason = 'cleared' | 'turns' | 'down' | 'blank'; // 만점, 턴 소진, HP 0, 백지 제출

/** 진행 중인 보스전(D83). 저장하지 않고, 불러올 때 상태에서 다시 만든다. */
export interface Battle {
  boss: number; // BOSSES의 index
  course: number; // 선택 보스는 -1
  exam: ExamId;
  turn: number; // 1~3
  step: 'command' | 'dodge';
  bossHp: number; // 100에서 시작. 시험 점수 = 100 - bossHp
  hp: number;
  startHp: number;
  readiness: number; // 족보·과제 벌점·요약 노트를 반영한 값
  cheatsheet: boolean; // 참이면 첫 패턴 이름과 약점을 보여 준다
  rng: number; // 보스전 전용 난수. state.rng는 끝날 때까지 바뀌지 않는다
  seed: number; // 이번(또는 직전) 회피의 탄막 시드
  directions: number; // 이번(또는 직전) 회피의 방향 단계
  shards: number; // 다음 풀이·전략에 얹을 정답 조각
  boost: number; // 전략으로 얻은 다음 풀이 배율. 없으면 1
  planUsed: boolean; // 전략을 더 쓸 수 없다
  plans: number; // 전략을 쓴 횟수
  tried: SolveStyle[]; // 이번 보스전에서 써 봐서 상성을 아는 방식 (D158)
  style: SolveStyle; // 이번 회피에 걸린 풀이 방식
  last: SolveStyle | null; // 직전 턴의 풀이 방식. 전략 턴 뒤에는 null (D135 간파)
  errorBoost: number; // 오답 노트로 쌓은 다음 풀이 가산
  special: SpecialId | null; // 이번 회피에 걸린 전략 효과
  practice: boolean; // 1-1 모의시험(D101). 1턴, 피해 없음, 아무것도 남지 않는다
  revived: boolean; // 기사회생을 썼다(D128)
}

/** 화면이 시험 방식(탄막·타이밍·순서)을 실행할 조건(D83, D148). 결과는 모두 틀린 수(hits)와 조각 수(shards)로 돌아온다 */
export interface DodgeSpec {
  mode: ExamMode;
  zone: number; // 타이밍: 맞는 칸의 너비(막대 전체가 1)
  sweepMs: number; // 타이밍: 막대가 한쪽 끝에서 다른 끝까지 가는 시간
  limitMs: number; // 순서: 제한 시간
  hint: number; // 순서: 처음부터 놓여 있는 줄 수
  pattern: string;
  seed: number;
  boxWidth: number;
  boxHeight: number;
  bulletSpeed: number; // px/s
  bulletRate: number; // 탄 수 배율
  directions: 1 | 2 | 3; // 1 위·좌·우, 2 아래 추가, 3 대각선 추가 (D64)
  preview: boolean; // 다음 탄을 미리 보여 준다(손으로 추적)
  calm?: true; // 가속·증식이 없다(정규화, 리팩터링)
  shield?: number; // 무효가 되는 피격 수(백업 영상). 코어가 피격 수에서 뺀다
  durationMs: number;
  hitDamage: number;
  maxHits: number; // dodge로 보낼 수 있는 최대 피격 수
  maxShards: number;
  graze?: true; // 탄을 가까이 스치면 정답 조각이 찬다(D128, 화면이 실행)
  eraser?: true; // 조각을 먹으면 둘레의 탄이 사라진다(D128, 화면이 실행)
}

export interface CourseProgress {
  course: number; // COURSES의 index
  readiness: number | null; // P 교양은 null (D43)
  prep: number; // 평소 점수 = 기말 직전 준비도
  assignment: number | null;
  midterm: number | null;
  final: number | null;
  blank: boolean; // 백지 제출: 과목 점수 최대 49
  retake: boolean; // 재수강: 최고 B+, 보스전 없이 자동 판정 (D20)
}

export interface CourseRecord {
  course: number;
  score: number | null; // null = P (D43)
  retake: boolean;
}

export interface GameState {
  seed: number;
  rng: number;
  semester: number; // 0(1-1) ~ 7(4-2)
  phase: Phase;
  half: 1 | 2; // turn1·turn2 안의 몇 번째 턴인가. 시험마다 2턴이다 (D140)
  abilities: Record<AbilityId, number>;
  exp: Record<ExpId, number>;
  jobTags: Record<JobId, number>;
  jobTrait: JobId;
  gender: Gender;
  personality: 'extro' | 'intro';
  clubs: { dept: DeptClubId | null; central: CentralClubId | null };
  clubDone: Record<ClubSlot, boolean>; // 이번 턴에 동아리 활동을 했는가
  clubActive: boolean; // 이번 학기에 동아리 활동을 했는가
  clubSemesters: number; // 동아리 활동을 한 번 이상 한 학기 수 (D49, D58)
  fatigue: number;
  mental: number;
  money: number;
  menhera: boolean;
  ap: number;
  usedCaffeine: boolean;
  assignmentDone: AssignmentMode | null; // 이번 시험 구간(2턴)의 과제를 한 방식
  offer: OfferId | null; // 친구의 제안. 턴이 끝나면 사라진다
  vacationCards: VacationId[]; // 방학 후보. vacation phase에서만 채워진다
  vacationPicked: VacationId[]; // 이번 방학에 이미 고른 카드
  /** 선택 기록(D91). index = 학기*3 + (턴1 0, 턴2 1, 방학 2). 읽을 때는 choiceLog()를 쓴다 */
  log: string[];
  cheatsheets: number[]; // 족보를 가진 과목 index. 그 과목의 다음 시험에서 쓴다
  courses: CourseProgress[];
  items: ItemId[];
  bought: { meal: boolean; lecture: boolean; credit: boolean }; // 이번 턴에 산 것
  battle: Battle | null;
  mockDone: boolean; // 모의시험을 끝냈거나 건너뛰었다(D101)
  track: TrackId | null; // 2-2 성적에서 고른다
  career: CareerId | null; // 4-1 시작에 선언
  seasonalCredits: number; // 계절학기 교양 학점 (D109)
  burnout: number; // "스트레스 과부하 + 피로 80 이상"으로 끝난 학기가 이어진 수 (D31)
  methods: MethodId[]; // 고른 공부법
  methodCards: MethodId[]; // 학기 시작의 후보 3장. 고르면 비워진다
  postings: ActivityId[]; // 이번 학기 공고. 학기 시작에만 채워진다
  activities: Activity[]; // 참여 중인 대외활동
  failed: ActivityId[]; // 지난번에 실패해 다음 공고에서 빠지는 활동
  hackathonWon: boolean; // 해커톤 90점 이상 (창업 엔딩)
  labContact: boolean; // 4-1에 학부연구생을 했다 (대학원 가산)
  ending: EndingId | null; // phase가 ending일 때
  jobPrep: boolean; // 3-2 시작에 취업 준비를 시작했다. 상반기 공채의 조건 (D152)
  finalRun: FinalRun | null; // phase가 finalBoss일 때
  delegated: number; // 과제를 AI에 전부 맡긴 횟수 (D54)
  history: CourseRecord[];
  event: EventId | null; // 지금 뜬 카드. 고를 때까지 다른 행동을 할 수 없다 (D131)
  seenEvents: EventId[]; // 이번 판에 나온 카드
  follow: { event: EventId; semester: number }[]; // 이 학기부터 이어질 카드 (D159)
  trait: TraitId; // 입학 특성 (D161)
  thisTurn: string; // 이번 턴의 선택(log와 같은 글자)
  lastTurn: string; // 지난 턴의 선택. "지난번처럼"이 쓴다 (D157)
  done: { semester: number; activity: ActivityId; success: boolean }[]; // 끝낸 대외활동
}

export type AssignmentMode = 'direct' | 'assist' | 'delegate';

export type Action =
  | { type: 'next' } // 현재 phase를 끝낸다
  | { type: 'focusStudy'; course: number; place: Place }
  | { type: 'studyAll'; place: Place }
  | { type: 'review'; course: number } // 짧은 복습(D107)
  | { type: 'devStudy'; job: JobId }
  | { type: 'project'; job: JobId }
  | { type: 'teamProject'; job: JobId }
  | { type: 'clubActivity'; slot: ClubSlot }
  | { type: 'exercise' }
  | { type: 'work'; work: WorkId }
  | { type: 'leisure' }
  | { type: 'rest' }
  | { type: 'caffeine' }
  | { type: 'assignment'; mode: AssignmentMode }
  | { type: 'buy'; item: Exclude<ShopItemId, 'lecture'> } // 상점은 AP를 쓰지 않는다
  | { type: 'buy'; item: 'lecture'; job: JobId }
  | { type: 'battle'; command: BattleCommand }
  | { type: 'chooseTrack'; track: TrackId } // 2-2 성적에서. 골라야 next가 열린다
  | { type: 'setCareer'; career: CareerId } // 4-1 시작부터 4-2 첫 턴까지
  | { type: 'pickMethod'; method: MethodId }
  | { type: 'joinActivity'; activity: ActivityId } // 학기 시작의 공고
  | { type: 'acceptSpecial'; ending: SpecialEndingId } // 특별 제안을 받아들이면 바로 엔딩 (D118)
  | { type: 'declineSpecial' }
  | { type: 'acceptHire' } // 상반기 공채 합격을 받아들여 조기 취업 (D152)
  | { type: 'skipRecruit' } // 상반기 공채를 넘기거나 합격을 사양하고 하반기를 준비
  | { type: 'applyJob'; job: JobId; size: CompanySize }
  | { type: 'applyGrad'; lab: LabId }
  | { type: 'dodge'; hits: number; shards: number }
  | { type: 'skipPractice' } // 모의시험 건너뛰기
  | { type: 'acceptOffer'; job: JobId; bold?: boolean } // 팀 프로젝트 제안. bold면 크게 벌인다 (D159)
  | { type: 'acceptOffer'; course: number; bold?: boolean } // 그룹 스터디 제안
  | { type: 'declineOffer' }
  | { type: 'event'; choice: 0 | 1 } // 랜덤 이벤트의 선택지
  | { type: 'toggleElective'; course: number } // 수강신청: 전선 넣기·빼기
  | { type: 'joinClub'; club: ClubId } // 같은 갈래의 동아리는 바뀐다
  | { type: 'setGender'; gender: Gender } // create에서만
  | { type: 'setTrait'; trait: TraitId } // create에서만. 열린 특성인지는 화면이 도감으로 거른다
  | { type: 'vacation'; card: VacationId } // 여름은 2장, 겨울은 1장 고르면 다음 학기로 간다
  | { type: 'leaveClub'; slot: ClubSlot };

export type GameEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'turn' } // 시험 구간의 둘째 턴이 시작됐다. 저장 시점
  | { type: 'menhera'; on: boolean }
  | { type: 'buddy' } // 좋은 동료를 만났다
  | { type: 'bold'; success: boolean } // 크게 벌인 제안의 결과
  | { type: 'award'; card: VacationId; money: number; soc: number } // 방학 카드의 확률 보상
  | { type: 'cheatsheet'; course: number }
  | { type: 'offer'; offer: OfferId }
  | { type: 'attack'; command: SolveStyle | 'plan'; damage: number }
  | { type: 'damaged'; amount: number }
  | { type: 'revived'; hp: number } // 기사회생(D128)
  | { type: 'method'; method: MethodId | FamilyId } // 보스전에서 공부법이나 계열 보너스가 발동했다 (D158)
  | { type: 'randomEvent'; event: EventId }
  | { type: 'eventResult'; event: EventId; choice: 0 | 1; success: boolean; short: boolean } // success는 check나 gamble 통과, short는 AP가 모자라 short 효과
  | { type: 'battleEnd'; course: number; exam: ExamId; score: number; reason: BattleEndReason } // 저장 시점
  | { type: 'practiceEnd'; score: number; skipped: boolean } // 저장 시점. 성적에는 남지 않는다
  | { type: 'missedAssignment'; course: number }
  | { type: 'freeRider' } // 무임승차 팀원 (D113)
  | { type: 'momentum'; exam: ExamId; bonus: number } // 보스전의 기세가 다른 과목에 더해졌다 (D112)
  | { type: 'activityEnd'; activity: ActivityId; success: boolean; score: number }
  | { type: 'seasonal'; courses: number[]; credits: number } // 계절학기: 재수강한 과목, 더한 교양 학점
  | { type: 'ending'; ending: EndingId }
  | { type: 'papers'; score: number; cut: number | null; pass: boolean }
  | { type: 'stageEnd'; round: RoundId; score: number; pass: boolean }
  | { type: 'retry'; size: CompanySize }; // 한 단계 낮은 규모로 다시 지원한다 // 과제를 안 내서 0점 (D80)
