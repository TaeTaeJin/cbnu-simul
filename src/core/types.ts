export type AbilityId = 'ps' | 'log' | 'lrn' | 'com' | 'soc' | 'cre' | 'foc' | 'sta'; // 0~20
export type ExpId = 'coding' | 'project' | 'teamwork' | 'research' | 'infra' | 'network' | 'ai'; // 0~100 (D34)
export type JobId = 'fe' | 'be' | 'devops' | 'sys' | 'emb' | 'ai';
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
  | 'hackathon' | 'networking' | 'opensource' | 'contest' | 'cert' | 'travel' | 'volunteer' | 'paper';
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
  | { type: 'buy'; item: Exclude<ShopItemId, 'lecture'> }
  | { type: 'buy'; item: 'lecture'; job: JobId }
  | { type: 'acceptOffer'; job: JobId }
  | { type: 'acceptOffer'; course: number }
  | { type: 'vacation'; card: VacationId };

export type Phase =
  | 'create' | 'semesterStart' | 'register' | 'turn1' | 'clubFair' | 'midterm'
  | 'turn2' | 'final' | 'grades' | 'vacation' | 'seasonal' | 'finalBoss' | 'ending';

export type ExamId = 'midterm' | 'final';
export type BattleItemId = 'energyBar' | 'earplugs' | 'summary';
export type ShopItemId = 'meal' | 'book' | 'lecture' | BattleItemId; // D84
export type ItemId = 'book' | BattleItemId; // 가지고 있을 수 있는 것. 종류마다 1개
export type SpecialId = 'debug' | 'weakness' | 'trace' | 'forwarding' | 'divide' | 'memo'; // 전략 효과
export type BattleCommand = 'solve' | 'plan' | 'giveUp'; // 풀이, 전략, 백지 제출
export type BattleEndReason = 'cleared' | 'turns' | 'down' | 'blank'; // 만점, 턴 소진, HP 0, 백지 제출

/** 진행 중인 보스전(D83). 저장하지 않고, 불러올 때 상태에서 다시 만든다. */
export interface Battle {
  boss: number; // BOSSES의 index
  course: number;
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
  planUsed: boolean;
  special: SpecialId | null; // 이번 회피에 걸린 전략 효과
  earplugs: number; // 귀마개가 남은 적 턴 수
  used: BattleItemId[]; // 이번 보스전에서 쓴 소지품. 끝날 때 없어진다
  practice: boolean; // 1-1 모의시험(D101). 1턴, 피해 없음, 아무것도 남지 않는다
}

/** 화면이 탄막을 실행할 조건(D83) */
export interface DodgeSpec {
  pattern: string;
  seed: number;
  boxWidth: number;
  boxHeight: number;
  bulletSpeed: number; // px/s
  bulletRate: number; // 탄 수 배율
  directions: 1 | 2 | 3; // 1 위·좌·우, 2 아래 추가, 3 대각선 추가 (D64)
  preview: boolean; // 다음 탄을 미리 보여 준다(손으로 추적)
  durationMs: number;
  hitDamage: number;
  maxHits: number; // dodge로 보낼 수 있는 최대 피격 수
  maxShards: number;
}

export interface CourseProgress {
  course: number; // COURSES의 index
  readiness: number | null; // P 교양은 null (D43)
  prep: number; // 평소 점수 = 기말 직전 준비도
  assignment: number | null;
  midterm: number | null;
  final: number | null;
  blank: boolean; // 백지 제출: 과목 점수 최대 49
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
  assignmentDone: AssignmentMode | null; // 이번 행동 턴의 과제를 한 방식
  offer: OfferId | null; // 친구의 제안. 턴이 끝나면 사라진다
  vacationCards: VacationId[]; // 방학 후보. vacation phase에서만 채워진다
  vacationPicked: VacationId[]; // 이번 방학에 이미 고른 카드
  /** 선택 기록(D91). index = 학기*3 + (턴1 0, 턴2 1, 방학 2). 읽을 때는 choiceLog()를 쓴다 */
  log: string[];
  cheatsheets: number[]; // 족보를 가진 과목 index. 그 과목의 다음 시험에서 쓴다
  courses: CourseProgress[];
  items: ItemId[];
  bought: { meal: boolean; lecture: boolean }; // 이번 턴에 산 것
  battle: Battle | null;
  mockDone: boolean; // 모의시험을 끝냈거나 건너뛰었다(D101)
  history: CourseRecord[];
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
  | { type: 'battleItem'; item: BattleItemId }
  | { type: 'dodge'; hits: number; shards: number }
  | { type: 'skipPractice' } // 모의시험 건너뛰기
  | { type: 'acceptOffer'; job: JobId } // 팀 프로젝트 제안
  | { type: 'acceptOffer'; course: number } // 그룹 스터디 제안
  | { type: 'declineOffer' }
  | { type: 'toggleElective'; course: number } // 수강신청: 전선 넣기·빼기
  | { type: 'joinClub'; club: ClubId } // 같은 갈래의 동아리는 바뀐다
  | { type: 'setGender'; gender: Gender } // create에서만
  | { type: 'vacation'; card: VacationId } // 여름은 2장, 겨울은 1장 고르면 다음 학기로 간다
  | { type: 'leaveClub'; slot: ClubSlot };

export type GameEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'menhera'; on: boolean }
  | { type: 'buddy' } // 좋은 동료를 만났다
  | { type: 'award'; card: VacationId; money: number; soc: number } // 방학 카드의 확률 보상
  | { type: 'cheatsheet'; course: number }
  | { type: 'offer'; offer: OfferId }
  | { type: 'attack'; command: 'solve' | 'plan'; damage: number }
  | { type: 'damaged'; amount: number }
  | { type: 'battleEnd'; course: number; exam: ExamId; score: number; reason: BattleEndReason } // 저장 시점
  | { type: 'practiceEnd'; score: number; skipped: boolean } // 저장 시점. 성적에는 남지 않는다
  | { type: 'missedAssignment'; course: number }; // 과제를 안 내서 0점 (D80)
