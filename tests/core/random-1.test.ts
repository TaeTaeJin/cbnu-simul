import { test } from 'vitest';
import { checkRandom, COUNT } from './random';

// 1000판은 FULL=1 npm test
test('시드 0번째 묶음이 엔딩까지 간다', () => checkRandom(0 * COUNT, COUNT), 600_000);
