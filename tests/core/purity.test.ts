import { expect, test } from 'vitest';

const sources = import.meta.glob<string>('../../src/{core,data}/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

test('src/core와 src/data는 Phaser, DOM, Math.random, Date.now를 쓰지 않는다', () => {
  const banned = /from\s+['"]phaser|\bwindow\b|\bdocument\b|\blocalStorage\b|Math\.random|Date\.now|new Date\(/;
  for (const [path, code] of Object.entries(sources)) expect(code, path).not.toMatch(banned);
});
