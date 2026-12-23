import type { AbilityId, JobId } from '../core/types';

// docs/02-curriculum.md의 표를 옮긴 것. 저장이 배열 번호를 쓰므로 뒤에만 추가하고 순서를 바꾸지 않는다.
export interface Course {
  id: string;
  name: string;
  semester: number; // 0(1-1) ~ 7(4-2)
  kind: 'req' | 'elec' | 'gen';
  credits: number;
  ability: AbilityId;
  tags: JobId[];
  difficulty: number;
  track?: 'ai' | 'sw'; // 그 세부전공에 개설. 다른 전공은 전선으로 수강(D14)
  reqFor?: 'ai' | 'sw'; // 이 세부전공에서는 전필이고, boss도 이 전공에만 적용
  boss?: 'mid' | 'final' | 'both';
  graded?: true; // 교양이지만 준비도·평점 대상(D43)
  pass?: true; // P/NP: 준비도·시험·평점이 없고 학점 상한에도 넣지 않는다 (D145)
  team?: true; // 팀 과목: 과제에 좋은 동료가 적용된다(D59)
}

export const COURSES: readonly Course[] = [
  { id: 'discrete_math', name: '이산수학', semester: 0, kind: 'req', credits: 3, ability: 'log', tags: ['ai', 'be'], difficulty: 3 },
  { id: 'writing_speech', name: '글쓰기와발표', semester: 0, kind: 'gen', credits: 3, ability: 'com', tags: [], difficulty: 2 },
  { id: 'action_english', name: 'Action English', semester: 0, kind: 'gen', credits: 3, ability: 'soc', tags: [], difficulty: 1 },
  { id: 'math_1', name: '수학Ⅰ', semester: 0, kind: 'gen', credits: 3, ability: 'log', tags: ['ai'], difficulty: 3 },
  { id: 'basic_prog', name: '기초컴퓨터프로그래밍', semester: 0, kind: 'gen', credits: 3, ability: 'ps', tags: ['be', 'sys'], difficulty: 2, graded: true },
  { id: 'gened_1_1', name: '일반교양(1·2·3영역 중 1)', semester: 0, kind: 'gen', credits: 3, ability: 'soc', tags: [], difficulty: 1 },
  { id: 'computer_systems', name: '컴퓨터시스템개론', semester: 1, kind: 'req', credits: 3, ability: 'lrn', tags: ['sys', 'emb'], difficulty: 3, boss: 'final' },
  { id: 'oss_intro', name: '오픈소스소프트웨어의이해와실습', semester: 1, kind: 'elec', credits: 3, ability: 'lrn', tags: ['be', 'devops'], difficulty: 2, team: true },
  { id: 'math_2', name: '수학Ⅱ', semester: 1, kind: 'gen', credits: 3, ability: 'log', tags: ['ai'], difficulty: 3 },
  { id: 'applied_prog', name: '응용컴퓨터프로그래밍', semester: 1, kind: 'gen', credits: 3, ability: 'ps', tags: ['be', 'sys'], difficulty: 3, boss: 'mid', graded: true },
  { id: 'history_critical', name: '역사와비판적사고', semester: 1, kind: 'gen', credits: 3, ability: 'cre', tags: [], difficulty: 1 },
  { id: 'gened_1_2', name: '일반교양', semester: 1, kind: 'gen', credits: 3, ability: 'soc', tags: [], difficulty: 1 },
  { id: 'data_structures', name: '자료구조', semester: 2, kind: 'req', credits: 3, ability: 'ps', tags: ['be', 'sys'], difficulty: 4, boss: 'mid' },
  { id: 'computer_arch', name: '컴퓨터구조', semester: 2, kind: 'req', credits: 3, ability: 'log', tags: ['sys', 'emb'], difficulty: 4, boss: 'final' },
  { id: 'creative_design', name: '창의문제해결과 설계', semester: 2, kind: 'elec', credits: 3, ability: 'cre', tags: ['fe'], difficulty: 2, team: true },
  { id: 'oop_cpp', name: '객체지향 프로그래밍(C++)', semester: 2, kind: 'elec', credits: 3, ability: 'log', tags: ['sys', 'emb'], difficulty: 3 },
  { id: 'oop_java', name: '객체지향 프로그래밍(JAVA)', semester: 2, kind: 'elec', credits: 3, ability: 'log', tags: ['be'], difficulty: 3 },
  { id: 'linear_algebra', name: '선형대수학', semester: 2, kind: 'elec', credits: 3, ability: 'log', tags: ['ai'], difficulty: 3 },
  { id: 'gened_2_1', name: '일반교양', semester: 2, kind: 'gen', credits: 3, ability: 'soc', tags: [], difficulty: 1 },
  { id: 'algorithms', name: '알고리즘', semester: 3, kind: 'req', credits: 3, ability: 'ps', tags: ['be', 'ai'], difficulty: 5, boss: 'both' },
  { id: 'pl_theory', name: '프로그래밍언어론', semester: 3, kind: 'elec', credits: 3, ability: 'log', tags: ['be', 'sys'], difficulty: 4 },
  { id: 'system_software', name: '시스템소프트웨어', semester: 3, kind: 'elec', credits: 3, ability: 'foc', tags: ['sys', 'emb'], difficulty: 4 },
  { id: 'prob_stats', name: '확률및통계', semester: 3, kind: 'elec', credits: 3, ability: 'log', tags: ['ai'], difficulty: 3 },
  { id: 'graphics', name: '컴퓨터그래픽스', semester: 3, kind: 'elec', credits: 3, ability: 'cre', tags: ['fe'], difficulty: 4 },
  { id: 'ai_programming', name: '인공지능 프로그래밍', semester: 3, kind: 'elec', credits: 3, ability: 'lrn', tags: ['ai'], difficulty: 3 },
  { id: 'broad_gened_2_2', name: '확대교양', semester: 3, kind: 'gen', credits: 3, ability: 'soc', tags: [], difficulty: 1 },
  { id: 'operating_systems', name: '운영체제', semester: 4, kind: 'req', credits: 3, ability: 'foc', tags: ['sys', 'be', 'devops'], difficulty: 5, boss: 'mid' },
  { id: 'artificial_intelligence', name: '인공지능', semester: 4, kind: 'elec', credits: 3, ability: 'lrn', tags: ['ai'], difficulty: 4, reqFor: 'ai', boss: 'final' },
  { id: 'system_analysis', name: '시스템분석및설계', semester: 4, kind: 'elec', credits: 3, ability: 'com', tags: ['be', 'fe'], difficulty: 3, reqFor: 'sw', boss: 'final', team: true },
  { id: 'computer_networks', name: '컴퓨터네트워크', semester: 4, kind: 'elec', credits: 3, ability: 'log', tags: ['be', 'devops', 'sys', 'cloud'], difficulty: 4 },
  { id: 'oss_web', name: '오픈소스 웹소프트웨어', semester: 4, kind: 'elec', credits: 3, ability: 'cre', tags: ['fe', 'be'], difficulty: 3, team: true },
  { id: 'ai_math', name: '인공지능수학', semester: 4, kind: 'elec', credits: 3, ability: 'log', tags: ['ai'], difficulty: 4, track: 'ai' },
  { id: 'compiler', name: '컴파일러', semester: 4, kind: 'elec', credits: 3, ability: 'ps', tags: ['sys'], difficulty: 5, track: 'sw' },
  { id: 'machine_learning', name: '머신러닝', semester: 5, kind: 'elec', credits: 3, ability: 'lrn', tags: ['ai'], difficulty: 4, reqFor: 'ai', boss: 'both' },
  { id: 'software_engineering', name: '소프트웨어공학', semester: 5, kind: 'elec', credits: 3, ability: 'com', tags: ['be', 'fe', 'devops'], difficulty: 3, reqFor: 'sw', boss: 'both', team: true },
  { id: 'cloud_computing', name: '클라우드컴퓨팅', semester: 5, kind: 'elec', credits: 3, ability: 'lrn', tags: ['devops', 'be', 'cloud'], difficulty: 3 },
  { id: 'database', name: '데이터베이스시스템', semester: 5, kind: 'elec', credits: 3, ability: 'log', tags: ['be'], difficulty: 4 },
  { id: 'information_retrieval', name: '정보검색', semester: 5, kind: 'elec', credits: 3, ability: 'ps', tags: ['ai', 'be'], difficulty: 3, track: 'ai' },
  { id: 'game_dev', name: 'GAME 개발 이론및실제', semester: 5, kind: 'elec', credits: 3, ability: 'cre', tags: ['fe'], difficulty: 3, track: 'ai', team: true },
  { id: 'info_security', name: '정보보안', semester: 5, kind: 'elec', credits: 3, ability: 'foc', tags: ['sys', 'devops'], difficulty: 4, track: 'sw' },
  { id: 'server_programming', name: '서버프로그래밍', semester: 5, kind: 'elec', credits: 3, ability: 'ps', tags: ['be', 'devops', 'cloud'], difficulty: 3, track: 'sw' },
  { id: 'capstone_1', name: '캡스톤디자인Ⅰ', semester: 6, kind: 'req', credits: 2, ability: 'com', tags: ['fe', 'be'], difficulty: 4, boss: 'both', team: true },
  { id: 'computer_vision', name: '컴퓨터비전', semester: 6, kind: 'elec', credits: 3, ability: 'foc', tags: ['ai', 'emb'], difficulty: 4, track: 'ai' },
  { id: 'data_science', name: '데이터사이언스', semester: 6, kind: 'elec', credits: 3, ability: 'ps', tags: ['ai', 'be'], difficulty: 3, track: 'ai' },
  { id: 'nlp_llm', name: '자연어처리와 거대언어모델', semester: 6, kind: 'elec', credits: 3, ability: 'lrn', tags: ['ai'], difficulty: 4, track: 'ai' },
  { id: 'embedded', name: '임베디드시스템', semester: 6, kind: 'elec', credits: 3, ability: 'foc', tags: ['emb', 'sys'], difficulty: 4 },
  { id: 'algo_solving_1', name: '알고리즘과 문제해결기법 Ⅰ', semester: 6, kind: 'elec', credits: 3, ability: 'ps', tags: ['be'], difficulty: 4 },
  { id: 'seminar_1', name: '창업산학초청세미나Ⅰ', semester: 6, kind: 'elec', credits: 1, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'parallel_computing', name: '병렬컴퓨팅', semester: 6, kind: 'elec', credits: 3, ability: 'log', tags: ['sys'], difficulty: 5, track: 'sw' },
  { id: 'bigdata_system', name: '빅데이터시스템설계', semester: 6, kind: 'elec', credits: 3, ability: 'ps', tags: ['be', 'devops', 'ai', 'cloud'], difficulty: 4, track: 'sw' },
  { id: 'sw_testing', name: '소프트웨어 테스팅', semester: 6, kind: 'elec', credits: 3, ability: 'foc', tags: ['be', 'devops', 'fe'], difficulty: 2, track: 'sw' },
  { id: 'teaching_materials', name: '정보·컴퓨터교재연구및지도법', semester: 6, kind: 'elec', credits: 3, ability: 'com', tags: [], difficulty: 2, track: 'sw' },
  { id: 'capstone_2', name: '캡스톤디자인Ⅱ', semester: 7, kind: 'req', credits: 2, ability: 'com', tags: ['fe', 'be'], difficulty: 4, boss: 'both', team: true },
  { id: 'generative_ai', name: '생성형 인공지능', semester: 7, kind: 'elec', credits: 3, ability: 'cre', tags: ['ai'], difficulty: 4, track: 'ai' },
  { id: 'deep_learning', name: '딥러닝이론및실습', semester: 7, kind: 'elec', credits: 3, ability: 'lrn', tags: ['ai'], difficulty: 5, track: 'ai' },
  { id: 'ai_system_app', name: '인공지능시스템응용', semester: 7, kind: 'elec', credits: 3, ability: 'ps', tags: ['ai', 'devops', 'emb'], difficulty: 3, track: 'ai' },
  { id: 'algo_solving_2', name: '알고리즘과 문제해결기법 Ⅱ', semester: 7, kind: 'elec', credits: 3, ability: 'ps', tags: ['be'], difficulty: 4 },
  { id: 'seminar_2', name: '창업산학초청세미나Ⅱ', semester: 7, kind: 'elec', credits: 1, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'bigdata_viz', name: '빅데이터분석시각화', semester: 7, kind: 'elec', credits: 3, ability: 'cre', tags: ['fe', 'ai'], difficulty: 3, track: 'sw' },
  { id: 'sw_system_app', name: '소프트웨어시스템응용', semester: 7, kind: 'elec', credits: 3, ability: 'ps', tags: ['be', 'devops'], difficulty: 3, track: 'sw' },
  { id: 'modeling_sim', name: '모델링과 시뮬레이션', semester: 7, kind: 'elec', credits: 3, ability: 'log', tags: ['emb'], difficulty: 3, track: 'sw' },
  { id: 'quantum', name: '양자컴퓨팅', semester: 7, kind: 'elec', credits: 3, ability: 'log', tags: [], difficulty: 5, track: 'sw' },
  { id: 'info_logic', name: '정보·컴퓨터논리및논술', semester: 7, kind: 'elec', credits: 3, ability: 'com', tags: [], difficulty: 2, track: 'sw' },
  { id: 'info_education', name: '정보·컴퓨터교육론', semester: 7, kind: 'elec', credits: 3, ability: 'com', tags: [], difficulty: 2, track: 'sw' },
  // 게임용 과목(D145): 실제 개설 과목이 아니다. 공부 대상이 아니라 선택 기록의 과목 글자(64개)를 쓰지 않는다
  { id: 'major_seminar_1', name: '전공 세미나Ⅰ', semester: 2, kind: 'elec', credits: 1, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'major_seminar_2', name: '전공 세미나Ⅱ', semester: 3, kind: 'elec', credits: 1, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'major_seminar_3', name: '전공 세미나Ⅲ', semester: 4, kind: 'elec', credits: 1, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'major_seminar_4', name: '전공 세미나Ⅳ', semester: 5, kind: 'elec', credits: 1, ability: 'soc', tags: [], difficulty: 1, pass: true },
  // 게임용 과목(D156): 준비 부담 없이 졸업 학점을 채우는 온라인 교양
  { id: 'online_1', name: '온라인 교양Ⅰ', semester: 2, kind: 'elec', credits: 3, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'online_2', name: '온라인 교양Ⅱ', semester: 3, kind: 'elec', credits: 3, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'online_3', name: '온라인 교양Ⅲ', semester: 4, kind: 'elec', credits: 3, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'online_4', name: '온라인 교양Ⅳ', semester: 5, kind: 'elec', credits: 3, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'online_5', name: '온라인 교양Ⅴ', semester: 6, kind: 'elec', credits: 3, ability: 'soc', tags: [], difficulty: 1, pass: true },
  { id: 'online_6', name: '온라인 교양Ⅵ', semester: 7, kind: 'elec', credits: 3, ability: 'soc', tags: [], difficulty: 1, pass: true },
];

/** 준비도와 평점이 있는 과목(D43) */
export const isMajor = (c: Course): boolean => !c.pass && (c.kind !== 'gen' || c.graded === true);
