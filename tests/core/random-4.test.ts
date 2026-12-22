import { test } from 'vitest';
import { checkRandom } from './random';

test('시드 750~999가 엔딩까지 간다', () => checkRandom(750, 250), 180_000); // 혼자 돌면 40초 안팎. 다른 작업과 겹치면 늘어난다
