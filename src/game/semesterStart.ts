// 학기 시작(D4, D25, D77, D111). 고를 것(전공·공부법·진로)을 차례로 묻고, 다 고르면 공고와 동아리를 보여 준다.
import type Phaser from 'phaser';
import { activityBlock, activityNeeds, availableActions, bossOutlook, creditPlan, familyCount } from '../core';
import type { ActivityId, CareerId, GameState, TrackId } from '../core/types';
import { ACTIVITIES, type ActivityDef } from '../data/activities';
import { EARLY_JOB } from '../data/balance';
import { FAMILIES, METHODS } from '../data/methods';
import { GRAD_TIPS, ROUND_TIPS } from './help';
import { label, menu, panel, type MenuItem } from './menu';
import { ABILITY, CAREER, CLUB, EXP, TRACK, semesterName } from './names';
import { act, type SceneData } from './play';
import { values } from './tooltip';

export const TRACK_HELP: Record<TrackId, string> = {
  ai: '전공 필수: 인공지능(3-1), 머신러닝(3-2)',
  sw: '전공 필수: 시스템분석및설계(3-1), 소프트웨어공학(3-2)',
};
const CAREER_HELP: Record<CareerId, string> = {
  job: '회사에 들어갑니다. 코딩·프로젝트 경험을 봅니다.',
  grad: '대학원에 갑니다. 연구 경험과 성적을 봅니다.',
};

const BLOCK = { joined: '이미 참여 중', club: '동아리원만', exp: '경험 부족', gpa: '평점 부족' };

function needsText({ needs }: ActivityDef): string {
  const exps = Object.entries(needs?.exp ?? {}).map(([id, v]) => `${EXP[id as keyof typeof EXP]} ${v}`);
  return [...exps, ...(needs?.gpa ? [`평점 ${needs.gpa}`] : [])].join(', ');
}

function activityHelp(id: ActivityId): string {
  const { ap, turns, fatigue, boss, judge, reward, needs, credits } = ACTIVITIES[id];
  const gets = [
    ...Object.entries(reward?.exp ?? {}).map(([exp, v]) => `${EXP[exp as keyof typeof EXP]}+${v}`),
    ...(reward?.tag ? [`직군 태그+${reward.tag}`] : []),
    ...(reward?.money ? [`머니+${reward.money}`] : []),
  ].join(' ');
  const end = boss ? '마지막 턴 끝에 심사(보스전)'
    : `끝나면 ${EXP[judge!.exp]}·${ABILITY[judge!.ability]}으로 판정 · 성공 ${gets}${credits ? ` · 끝내면 ${credits}학점 인정` : ''}`;
  return `${turns}턴 동안 턴마다 AP-${ap} 피로+${fatigue}${needs ? ` · 조건 ${needsText(ACTIVITIES[id])}` : ''}\n${end}`;
}

/** 화면 위쪽의 제목과 알림. 알림이 길면 상자가 늘어난다. 돌려주는 것은 상자의 아랫변. */
function header(scene: Phaser.Scene, data: SceneData, lines: string[]): number {
  const back = panel(scene, 60, 8, 520, 40).setFillStyle(0x2c0a16, 1);
  label(scene, 320, 26, `${semesterName(data.state.semester)} 학기 시작`, '#ffd94f', 24).setOrigin(0.5);
  let bottom = 46;
  const add = (text: string | undefined, color: string) => {
    if (!text) return;
    const words = label(scene, 320, bottom, text, color, 12, 504).setOrigin(0.5, 0).setAlign('center');
    bottom += words.height + 3;
  };
  lines.forEach((line) => add(line, '#fff0f2'));
  add(data.banner, '#ffd94f');
  add(data.message, '#ffc4cf');
  back.setSize(520, bottom + 3 - 8);
  return bottom + 3;
}

/** brief는 한 줄 자리가 좁은 화면(방학, 수강신청)의 짧은 꼴 */
export function creditLine(state: GameState, brief = false): string {
  const { earned, remaining, perSemester, semestersLeft, reachable } = creditPlan(state);
  if (!remaining) return `이수 ${earned}학점, 졸업 학점을 채웠습니다.`;
  const left = semestersLeft === 1 ? '마지막 한 학기' : `남은 ${semestersLeft}학기, 학기당 ${perSemester}`;
  const note = reachable ? '마지막 계절학기까지 쓰면 졸업할 수 있습니다' : '제때 졸업하려면 방학마다 계절학기가 필요합니다';
  return `졸업까지 ${remaining}학점 (${left})${brief ? (reachable ? '' : ' · 계절학기 필요') : ` · ${note}`}`;
}

/** 하나를 골라야 다음으로 가는 화면 */
function choose(scene: Phaser.Scene, data: SceneData, title: string, items: MenuItem[]): void {
  const top = header(scene, data, [title]);
  menu(scene, items, 60, top + 12, 520, 40, 1, false, 356);
}

export function semesterStart(scene: Phaser.Scene, data: SceneData): void {
  const { state } = data;
  const actions = availableActions(state);
  const run = (action: Parameters<typeof act>[2]) => () => act(scene, state, action);

  if (actions[0]?.type === 'chooseTrack') {
    return choose(scene, data, '전공을 고르세요. 3학년 전공 필수가 갈립니다.', (Object.keys(TRACK) as TrackId[]).map((track) => ({
      text: `${TRACK[track]} 전공\n${TRACK_HELP[track]}`, help: TRACK_HELP[track], run: run({ type: 'chooseTrack', track }),
    })));
  }
  if (state.methodCards.length) {
    return choose(scene, data, '공부법을 하나 고르세요. 졸업할 때까지 남습니다.\n같은 계열을 2개, 3개 모으면 보너스가 붙습니다.', state.methodCards.map((method) => {
      const { name, help, boss, family } = METHODS[method];
      const kin = FAMILIES[family];
      const count = familyCount(state, family) + 1; // 고르면 몇 개가 되는가
      return { text: `${name} · ${kin.name} 계열 ${count > 3 ? count : `${count}/3`}${boss ? '  [보스전]' : ''}\n${help}`, help: `${kin.name} 계열  2개: ${kin.two}\n3개: ${kin.three}`, run: run({ type: 'pickMethod', method }) };
    }));
  }
  const careers = (Object.keys(CAREER) as CareerId[]).filter((career) => actions.some((a) => a.type === 'setCareer' && a.career === career));
  if (state.semester === 6 && state.career === null) {
    return choose(scene, data, `진로를 선언하세요. 4-2 첫 턴까지 바꿀 수 있습니다.\n${ROUND_TIPS}\n${GRAD_TIPS}`, careers.map((career) => ({
      text: `${CAREER[career]}\n${CAREER_HELP[career]}`, help: CAREER_HELP[career], run: run({ type: 'setCareer', career }),
    })));
  }

  const clubs = [state.clubs.dept, state.clubs.central].flatMap((id) => (id ? [CLUB[id]] : []));
  const ongoing = state.activities.map((a) => `${ACTIVITIES[a.id].name}(${a.turns}턴 남음)`);
  const top = header(scene, data, [
    creditLine(state),
    clubs.length ? `가입한 동아리: ${clubs.join(', ')}` : '가입한 동아리가 없습니다.',
    [state.career ? `진로: ${CAREER[state.career]}${state.jobPrep && state.career === 'job' && state.semester <= EARLY_JOB.recruit ? ' (4-1 뒤 상반기 공채)' : ''}` : '', ongoing.length ? `참여 중: ${ongoing.join(', ')}` : ''].filter(Boolean).join(' · '),
  ]);

  const items: MenuItem[] = state.postings.map((id) => {
    const block = activityBlock(state, id);
    const { name, ap, turns, boss, credits } = ACTIVITIES[id];
    const outlook = bossOutlook(state, id);
    const lack = activityNeeds(state, id).filter((n) => n.now < n.need)
      .map((n) => `${n.id === 'gpa' ? '평점' : EXP[n.id]} ${n.id === 'gpa' ? n.now.toFixed(2) : Math.floor(n.now)}/${n.need}`).join(' · ');
    const chance = outlook ? `합격 ${outlook.pass} · 예상 준비도 ${Math.round(outlook.readiness)}` : '';
    const note = block === 'joined' ? '참여함' : block ? lack || BLOCK[block]
      : chance ? `AP-${ap} · ${turns}턴 · ${chance}` : `AP-${ap} · ${turns}턴${credits ? ` · ${credits}학점 인정` : ''}`;
    return {
      text: `공고: ${name}\n${note}`,
      help: [activityHelp(id), chance && `심사 ${chance}`].filter(Boolean).join('\n'),
      why: block ? lack || BLOCK[block] : undefined,
      enabled: block === null,
      run: run({ type: 'joinActivity', activity: id }),
    };
  });
  const early = state.semester === EARLY_JOB.prep && !state.jobPrep; // 3-2의 취업 준비(D152)
  careers.forEach((career) => items.push(early ? {
    text: '취업 준비 시작\n4-1 뒤 상반기 공채에 지원 가능',
    help: '4-1이 끝나면 상반기 공채를 한 번 봅니다. 붙으면 조기 취업, 떨어져도 하반기가 남습니다.\n4-1에 진로를 대학원으로 바꾸면 사라집니다.',
    run: run({ type: 'setCareer', career }),
  } : {
    text: `진로를 ${CAREER[career]}(으)로`, help: CAREER_HELP[career], run: run({ type: 'setCareer', career }),
  }));
  items.push(
    {
      text: clubs.length ? '동아리 바꾸기' : '둘러보기',
      help: '동아리 목록을 열어 가입하거나 탈퇴합니다.',
      run: () => scene.scene.restart({ ...data, sub: 'browse' }),
    },
    {
      text: clubs.length ? '동아리 유지' : '가입 안 함',
      help: clubs.length ? '지금 동아리를 유지하고 수강신청으로 갑니다.' : '동아리 없이 수강신청으로 갑니다.',
      run: run({ type: 'next' }),
    },
  );
  // 왼쪽은 고를 것, 오른쪽은 모은 공부법
  menu(scene, items, 60, top + 10, 260, 36, 1, false, 356, { x: 450, width: 240 });
  const methods = state.methods.slice(-12);
  panel(scene, 330, top + 10, 250, 24 + Math.max(1, Math.ceil(methods.length / 2)) * 14);
  label(scene, 338, top + 14, `내 공부법 ${state.methods.length}개`, '#ffd94f');
  if (!methods.length) label(scene, 338, top + 30, '아직 없습니다.', '#ffc4cf');
  values(scene, methods.map((id, i) => {
    const x = 338 + (i % 2) * 118;
    const y = top + 30 + Math.floor(i / 2) * 14;
    label(scene, x, y, METHODS[id].name);
    return { x: x - 2, y, w: 114, h: 14, help: `${METHODS[id].name} (${FAMILIES[METHODS[id].family].name} 계열)\n${METHODS[id].help}` };
  }), 356);
}
