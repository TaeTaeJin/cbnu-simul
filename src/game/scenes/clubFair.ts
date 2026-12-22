import Phaser from 'phaser';
import { availableActions } from '../../core';
import type { Action, ClubId } from '../../core/types';
import { CLUBS, CLUB_FATIGUE, COST } from '../../data/balance';
import { addCampus } from '../campus';
import { clubEffects } from '../help';
import { label, menu, panel, type MenuItem } from '../menu';
import { CLUB, semesterName } from '../names';
import { act, type SceneData } from '../play';

/** 왼쪽 열은 학부 학술, 오른쪽 열은 중앙 동아리 (D58) */
const ORDER: ClubId[] = ['algo', 'sports', 'webapp', 'reading', 'ai', 'hobby', 'secsys'];

export class ClubFair extends Phaser.Scene {
  constructor() {
    super('clubFair');
  }

  create(data: SceneData): void {
    const { state, message, banner, sub } = data;
    addCampus(this, state.menhera, 60, 250);
    if (state.phase === 'semesterStart' && sub !== 'browse') return this.ask(data);
    const fair = state.phase === 'clubFair';
    panel(this, 8, 8, 624, 82);
    label(this, 320, 24, fair ? '동아리 박람회' : `${semesterName(state.semester)} 학기 시작`, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 46, '학부 학술과 중앙에서 하나씩 가입할 수 있습니다. 가입하지 않아도 됩니다.').setOrigin(0.5);
    label(this, 320, 62, banner ?? '', '#ffd94f').setOrigin(0.5);
    label(this, 320, 78, message ?? '', '#ffc4cf').setOrigin(0.5);
    panel(this, 8, 94, 310, 18);
    label(this, 16, 97, '학부 학술 동아리', '#ffd94f');
    panel(this, 322, 94, 310, 18);
    label(this, 330, 97, '중앙 동아리', '#ffd94f');

    const actions = availableActions(state);
    const items: MenuItem[] = ORDER.map((id) => {
      const { slot } = CLUBS[id];
      const joined = state.clubs[slot] === id;
      const action: Action | undefined = actions.find((a) =>
        joined ? a.type === 'leaveClub' && a.slot === slot : a.type === 'joinClub' && a.club === id);
      return {
        text: `${joined ? '✓ ' : ''}${CLUB[id]}${joined ? (action ? ' (누르면 탈퇴)' : ' (가입함)') : ''}\n${clubEffects(id)}`,
        help: `${joined ? '탈퇴합니다.' : '가입합니다. 같은 갈래는 바뀝니다.'}\n활동 ${COST.clubActivity}AP마다 ${clubEffects(id)} 피로+${CLUB_FATIGUE}`,
        enabled: action !== undefined,
        run: () => act(this, state, action!),
      };
    });
    items.push({ text: fair ? '박람회 나가기' : '수강신청하러 가기', help: fair ? '캠퍼스로 돌아갑니다.' : '수강신청 화면으로 갑니다.', run: () => act(this, state, { type: 'next' }) });
    menu(this, items, 8, 116, 310, 44, 2, true, 356); // 아래 빈 곳에 설명
  }

  /** 학기 시작에는 먼저 유지할지 바꿀지 묻는다(D77) */
  private ask(data: SceneData): void {
    const { state } = data;
    const joined = [state.clubs.dept, state.clubs.central].flatMap((id) => (id ? [CLUB[id]] : []));
    const back = panel(this, 100, 40, 440, 96).setFillStyle(0x2c0a16, 1); // 뒤의 간판이 비치지 않게
    label(this, 320, 62, `${semesterName(state.semester)} 학기 시작`, '#ffd94f', 24).setOrigin(0.5);
    label(this, 320, 94, joined.length ? `가입한 동아리: ${joined.join(', ')}` : '가입한 동아리가 없습니다.').setOrigin(0.5);
    // 방학의 성과 알림(banner) 아래에 결과 글을 둔다. 길면 상자를 늘린다
    let bottom = 110;
    for (const [text, color] of [[data.banner, '#ffd94f'], [data.message, '#ffc4cf']] as const) {
      if (!text) continue;
      const words = label(this, 320, bottom, text, color, 12, 424).setOrigin(0.5, 0).setAlign('center');
      bottom += words.height + 4;
    }
    back.setSize(440, Math.max(96, bottom + 4 - 40));
    menu(this, [
      {
        text: joined.length ? '동아리 유지' : '가입 안 함',
        help: joined.length ? '지금 동아리를 유지하고 수강신청으로 갑니다.' : '동아리 없이 수강신청으로 갑니다.',
        run: () => act(this, state, { type: 'next' }),
      },
      {
        text: joined.length ? '동아리 바꾸기' : '둘러보기',
        help: '동아리 목록을 열어 가입하거나 탈퇴합니다.',
        run: () => this.scene.restart({ ...data, sub: 'browse' }),
      },
    ], 168, 312, 150, 28, 2, false);
  }
}
