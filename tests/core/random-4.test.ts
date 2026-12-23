import { test } from 'vitest';
import { checkRandom, COUNT } from './random';

// 1000판은 FULL=1 npm test
test('시드 3번째 묶음이 엔딩까지 간다', () => checkRandom(3 * COUNT, COUNT), 600_000);
