import { test } from 'vitest';
import { checkRandom } from './random';

test('시드 250~499가 졸업 판정·유예·휴학까지 간다', () => checkRandom(250, 250), 60_000);
