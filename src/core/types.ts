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
export type VacationId = 'project' | 'books' | 'rest' | 'work' | 'bootcamp'; // 인턴은 M4 (D79)

export type Phase =
  | 'create' | 'semesterStart' | 'register' | 'turn1' | 'clubFair' | 'midterm'
  | 'turn2' | 'final' | 'grades' | 'vacation' | 'seasonal' | 'finalBoss' | 'ending';

export interface CourseProgress {
  course: number; // COURSES의 index
  readiness: number | null; // P 교양은 null (D43)
  prep: number; // 평소 점수 = 기말 직전 준비도
  assignment: number | null;
  midterm: number | null;
  final: number | null;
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
  cheatsheets: number[]; // 족보를 가진 과목 index. 그 과목의 다음 시험에서 쓴다
  courses: CourseProgress[];
  history: CourseRecord[];
}

export type AssignmentMode = 'direct' | 'assist' | 'delegate';

export type Action =
  | { type: 'next' } // 현재 phase를 끝낸다
  | { type: 'focusStudy'; course: number; place: Place }
  | { type: 'studyAll'; place: Place }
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
  | { type: 'acceptOffer'; job: JobId } // 팀 프로젝트 제안
  | { type: 'acceptOffer'; course: number } // 그룹 스터디 제안
  | { type: 'declineOffer' }
  | { type: 'toggleElective'; course: number } // 수강신청: 전선 넣기·빼기
  | { type: 'joinClub'; club: ClubId } // 같은 갈래의 동아리는 바뀐다
  | { type: 'setGender'; gender: Gender } // create에서만
  | { type: 'vacation'; card: VacationId } // 고르면 다음 학기로 간다
  | { type: 'leaveClub'; slot: ClubSlot };

export type GameEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'menhera'; on: boolean }
  | { type: 'buddy' } // 좋은 동료를 만났다
  | { type: 'cheatsheet'; course: number }
  | { type: 'offer'; offer: OfferId }
  | { type: 'missedAssignment'; course: number }; // 과제를 안 내서 0점 (D80)
