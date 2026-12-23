// 과제 배경의 칠판(rooms.ts). 과목마다 다른 글을 적는다.
import type { JobId } from '../core/types';
import { COURSES } from '../data/courses';
import { shortName } from './names';

type Lines = [string, string];

const BY_COURSE: Record<string, Lines> = {
  basic_prog: ['printf("Hello");', 'if (n % 2 == 0)'],
  applied_prog: ['int *p = arr;', 'p[2] == *(p + 2)'],
  computer_systems: ['1011 = 11', '-5 = 1111 1011'],
  data_structures: ['push(3); pop();', 'enqueue(7);'],
  computer_arch: ['IF ID EX MEM WB', 'lw $t0, 0($s1)'],
  algorithms: ['T(n)=2T(n/2)+n', '= O(n log n)'],
  operating_systems: ['wait(mutex);', 'signal(mutex);'],
  artificial_intelligence: ['f = g + h', 'A* 탐색'],
  machine_learning: ['w -= lr * grad', 'loss: 0.31'],
  system_analysis: ['[회원] - (대출)', '1 : N'],
  software_engineering: ['git commit', 'assert(ok)'],
  database: ['SELECT name', 'FROM student;'],
};
const BY_TAG: Record<JobId, Lines> = {
  fe: ['<h1>안녕</h1>', 'onClick={save}'],
  be: ['GET /users/1', '200 OK'],
  devops: ['docker build .', 'deploy: 완료'],
  sys: ['pid = fork();', 'wait(&status);'],
  emb: ['pinMode(13,OUT);', 'delay(1000);'],
  ai: ['y = w * x + b', 'loss.backward()'],
  cloud: ['replicas: 3', 'region: seoul'],
};

/** [제목, 첫 줄, 둘째 줄] */
export function boardOf(course: number): [string, string, string] {
  const { id, name, tags } = COURSES[course];
  const lines: Lines = BY_COURSE[id] ?? (tags[0] ? BY_TAG[tags[0]] : ['1. 문제 정의', '2. 풀이와 근거']);
  return [`과제: ${shortName(name)}`, ...lines];
}
export const TUTOR_BOARD: [string, string, string] = ['과외: 수학', 'x^2 - 5x + 6 = 0', '(x-2)(x-3) = 0'];
