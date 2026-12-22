import { test } from 'vitest';
import { checkRandom } from './random';

test('시드 500~749가 졸업 판정·유예·휴학까지 간다', () => checkRandom(500, 250), 60_000);
