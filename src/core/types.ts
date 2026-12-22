export type AbilityId = 'ps' | 'log' | 'lrn' | 'com' | 'soc' | 'cre' | 'foc' | 'sta'; // 0~20
export type ExpId = 'coding' | 'project' | 'teamwork' | 'research' | 'infra' | 'network' | 'ai'; // 0~100 (D34)
export type JobId = 'fe' | 'be' | 'devops' | 'sys' | 'emb' | 'ai';
export type ClubId = 'algo' | 'webapp' | 'ai' | 'secsys';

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
  personality: 'extro' | 'intro';
  club: ClubId | null;
  clubSemesters: number;
  fatigue: number;
  mental: number;
  money: number;
  menhera: boolean;
  ap: number;
  usedCaffeine: boolean;
  assignmentDone: boolean; // 이번 행동 턴의 과제
  courses: CourseProgress[];
  history: CourseRecord[];
}

export type AssignmentMode = 'direct' | 'assist' | 'delegate';

export type Action =
  | { type: 'next' } // 현재 phase를 끝낸다
  | { type: 'focusStudy'; course: number } // 도서관
  | { type: 'studyAll' }
  | { type: 'project'; job: JobId }
  | { type: 'rest' }
  | { type: 'caffeine' }
  | { type: 'assignment'; mode: AssignmentMode }
  | { type: 'joinClub'; club: ClubId };

export type GameEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'menhera'; on: boolean };
