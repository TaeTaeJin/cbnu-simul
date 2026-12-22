import { test } from 'vitest';
import { checkRandom, COUNT } from './random';

// 1000판은 FULL=1 npm test
test('시드 250부터 엔딩까지 간다', () => checkRandom(250, COUNT), 600_000);
