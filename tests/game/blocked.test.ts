import { describe, expect, it } from 'vitest';
import { newGame } from '../../src/core';
import { blocked } from '../../src/game/blocked';

const state = (patch: object) => ({ ...newGame(1), semester: 1, phase: 'turn1' as const, ...patch });

describe('꺼진 버튼의 이유', () => {
  it('AP, 머니, 이미 한 일을 말한다', () => {
    expect(blocked(state({ ap: 1 }), { type: 'rest' })).toBe('AP가 모자랍니다 (필요 2, 남음 1)');
    expect(blocked(state({ ap: 5, money: 0 }), { type: 'leisure' })).toContain('머니');
    expect(blocked(state({ usedCaffeine: true }), { type: 'caffeine' })).toContain('이미');
    expect(blocked(state({ ap: 5 }), { type: 'clubActivity', slot: 'dept' })).toContain('가입하지');
  });
});
