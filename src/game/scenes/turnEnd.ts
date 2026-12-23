import Phaser from 'phaser';
import { examMode } from '../../core';
import type { GameState } from '../../core/types';
import { TURN } from '../../data/balance';
import { BOSSES, PRACTICE } from '../../data/bosses';
import { MODE_NAME } from '../battle/guide';
import { addCampus } from '../campus';
import { label, menu, panel } from '../menu';
import { semesterName } from '../names';
import { show } from '../play';

export interface TurnEndData {
  state: GameState; // 턴이 끝난 뒤. 보스전이 이미 열려 있을 수 있다
  before: { mental: number; fatigue: number };
  notes: string[]; // 대외활동 결과, 내지 않은 과제 등. 앞 글자(◆ ★)로 색을 정한다
}

const color = (note: string): string => (note.includes('성공') || note.startsWith('★') ? '#8fe0a0' : '#ffb3b3');

/** 시험 직전의 턴 정리. 결과를 보스전 위가 아니라 여기서 다 보고 시험으로 간다(D148). */
export class TurnEnd extends Phaser.Scene {
  constructor() {
    super('turnEnd');
  }

  create({ state, before, notes }: TurnEndData): void {
    addCampus(this, state.menhera, 60, 250);
    const b = state.battle;
    const boss = b && BOSSES[b.boss];
    const exam = state.phase === 'midterm' ? '중간고사' : '기말고사';
    panel(this, 90, 24, 460, 262).setFillStyle(0x2c0a16, 1);
    label(this, 320, 48, `${semesterName(state.semester)} ${exam} 전 정리`, '#ffd94f', 24).setOrigin(0.5);
    let y = 82;
    const line = (text: string, tone = '#fff0f2') => {
      y += label(this, 320, y, text, tone, 12, 428).setOrigin(0.5, 0).setAlign('center').height + 7;
    };
    const change = (name: string, from: number, to: number) => `${name} ${Math.round(from)} → ${Math.round(to)}`;
    line(`턴이 끝나 조금 쉬었습니다(피로-${TURN.fatigueRecovery} 멘탈+${TURN.mentalRecovery}).`);
    line(`${change('피로', before.fatigue, state.fatigue)}   ${change('멘탈', before.mental, state.mental)}`, '#8fd0ff');
    notes.forEach((note) => line(note, color(note)));
    if (boss) {
      label(this, 320, 236, `다음: ${b.practice ? PRACTICE.name : boss.name}`, '#ffd94f', 16).setOrigin(0.5);
      label(this, 320, 260, `${MODE_NAME[examMode(b)]}${boss.event || b.practice ? '' : ' · 나머지 과목은 준비도로 채점합니다'}`, '#ffc4cf').setOrigin(0.5);
    }
    menu(this, [{
      text: !boss ? '시험 결과 보기' : boss.event ? '심사 보러 가기' : b.practice ? '모의시험 보러 가기' : '시험 보러 가기',
      help: '다음으로 갑니다. (Enter)',
      run: () => show(this, state),
    }], 240, 304, 160, 32, 1, false, 300);
  }
}
