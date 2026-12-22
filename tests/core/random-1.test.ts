import { test } from 'vitest';
import { checkRandom } from './random';

test('시드 0~249가 졸업 판정·유예·휴학까지 간다', () => checkRandom(0, 250), 60_000);
