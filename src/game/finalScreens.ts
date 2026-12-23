// 최종 전형의 화면(D21, D22, D118, D119). 무엇을 고를 수 있는지는 코어의 availableActions를 따른다.
import type Phaser from 'phaser';
import {
  availableActions, canJoinEarly, finalRounds, gpa, gradDocument, gradOutlook, jobDocument, jobOutlook, percentile, reduce, roundReadiness,
} from '../core';
import type { Action, CompanySize, JobId, LabId, Outlook, RoundId } from '../core/types';
import { EARLY_JOB } from '../data/balance';
import { ENDINGS } from '../data/endings';
import { GRAD, LABS, ROUND_NAMES, SIZES } from '../data/final';
import { label, menu, panel, type MenuItem } from './menu';
import { JOB } from './names';
import { act, type SceneData } from './play';

const OUTLOOK: Record<Outlook, string> = { easy: '여유', fair: '해볼 만함', hard: '어려움' };
const PART = { tag: '직군 태그', project: '프로젝트', coding: '코딩', gpa: '성적', teamwork: '협업', ai: 'AI 활용', percent: '전공 성적', research: '연구' };
const SPECIAL_HELP = {
  founder: '해커톤의 아이디어로 창업합니다. 전형 없이 바로 엔딩입니다.',
  professor: '교수님 연구실로 갑니다. 전형 없이 바로 엔딩입니다.',
  clubLegend: '선배의 추천으로 취업합니다. 전형 없이 바로 엔딩입니다.',
};

/** 화면 위의 제목과 안내. 아랫변을 돌려준다. */
function header(scene: Phaser.Scene, data: SceneData, title: string, lines: string[]): number {
  const back = panel(scene, 40, 8, 560, 40).setFillStyle(0x2c0a16, 1);
  label(scene, 320, 26, title, '#ffd94f', 24).setOrigin(0.5);
  let bottom = 46;
  for (const [text, color] of [...lines.map((l) => [l, '#fff0f2']), [data.banner ?? '', '#ffd94f']]) {
    if (!text) continue;
    const words = label(scene, 320, bottom, text, color, 12, 544).setOrigin(0.5, 0).setAlign('center');
    bottom += words.height + 3;
  }
  back.setSize(560, bottom + 3 - 8);
  return bottom + 3;
}

export function finalScreen(scene: Phaser.Scene, data: SceneData): void {
  const { state, sub = '' } = data;
  const run = state.finalRun!;
  const actions = availableActions(state);
  const run_ = (action: Action) => () => act(scene, state, action);
  const open = (next: string) => () => scene.scene.restart({ ...data, sub: next, banner: undefined });

  if (run.step === 'offer') {
    const top = header(scene, data, '특별한 제안', ['4년을 지켜본 사람들이 말을 걸어 왔습니다.']);
    const items = actions.map((a): MenuItem => {
      if (a.type !== 'acceptSpecial') {
        const career = state.career === 'grad' ? '대학원' : '취업';
        return { text: `사양하고 ${career} 준비`, help: '제안을 거절하고 선언한 진로의 전형을 봅니다.', run: run_(a) };
      }
      const { name } = ENDINGS.find((e) => e.id === a.ending)!;
      return { text: `${name}\n제안 받아들이기`, help: SPECIAL_HELP[a.ending], run: run_(a) };
    });
    return menu(scene, items, 140, top + 16, 360, 40, 1, false, 356);
  }

  if (run.step === 'hired') { // 상반기 공채 합격(D152)
    const joinable = canJoinEarly(state);
    const top = header(scene, data, '상반기 공채 합격!', [
      `${SIZES[run.size!].name} · ${JOB[run.job!]}`,
      joinable ? `지금 입사하면 4-2는 취업계로 인정받고(${EARLY_JOB.credits}학점) 졸업합니다.`
        : '학점이 모자라 지금 입사하면 졸업할 수 없습니다. 4-2를 다니고 하반기에 다시 도전합니다.',
      '사양하면 4-2를 마치고 하반기 공채를 새로 봅니다.',
    ]);
    const items = actions.map((a): MenuItem => (a.type === 'acceptHire'
      ? { text: '입사하기\n조기 취업으로 4년을 마칩니다', help: '게임이 끝나고 조기 취업 엔딩을 봅니다.', run: run_(a) }
      : { text: '사양하기\n4-2를 다니고 하반기에 도전합니다', help: '이번 합격은 사라집니다.', run: run_(a) }));
    return menu(scene, items, 140, top + 16, 360, 40, 1, false, 356);
  }
  if (run.step === 'missed') {
    header(scene, data, '상반기 공채 불합격', ['이번에는 여기까지입니다. 하반기 공채가 남아 있습니다.', '여름방학과 4-2에 모자란 것을 채우세요.']);
    return menu(scene, [{ text: '계속', help: '여름방학으로 갑니다.', run: run_({ type: 'next' }) }], 250, 320, 140, 28);
  }

  if (run.step === 'apply' && state.career === 'grad') {
    const doc = gradDocument(state);
    const top = header(scene, data, '대학원 지원', [
      `서류 ${doc.score}점 / 40 · 전공 성적 백분율 ${percentile(state)} · 연구 ${Math.round(state.exp.research)}`,
      `서류·전공구술·면접의 합${state.labContact ? `(+학부연구생 컨택 ${GRAD.contact})` : ''}이 ${GRAD.pass}점이면 합격. 연구실을 고르세요.`,
      '면접에서 멘탈이 바닥나면 합계와 상관없이 불합격입니다.',
    ]);
    const items = (Object.keys(LABS) as LabId[]).map((lab): MenuItem => {
      const { name, tags } = LABS[lab];
      return {
        text: `${name}\n${OUTLOOK[gradOutlook(state, lab)]} · 분야 성적 ${percentile(state, tags)}`,
        help: `전공구술은 ${tags.map((t) => JOB[t]).join('·')} 과목의 성적으로 준비합니다.`,
        run: run_({ type: 'applyGrad', lab }),
      };
    });
    return menu(scene, items, 140, top + 12, 360, 40, 1, false, 356);
  }

  if (run.step === 'apply') {
    const summary = `코딩 ${Math.round(state.exp.coding)} · 프로젝트 ${Math.round(state.exp.project)} · 협업 ${Math.round(state.exp.teamwork)} · 평점 ${gpa(state.history).toFixed(2)}`;
    if (sub.startsWith('job:')) {
      const job = sub.slice(4) as JobId;
      const top = header(scene, data, `${JOB[job]} 지원`, [summary, run.spring ? '회사의 규모를 고르세요. 상반기에는 한 곳만 지원합니다.' : '회사의 규모를 고르세요. 떨어지면 한 번만 낮춰 다시 봅니다.']);
      const items = (Object.keys(SIZES) as CompanySize[]).map((size): MenuItem => {
        const doc = jobDocument(state, job, size);
        return {
          text: `${SIZES[size].name} · ${OUTLOOK[jobOutlook(state, job, size)]}\n서류 ${doc.score} / 통과선 ${doc.cut}`,
          help: '어느 정도인지는 지금 능력으로 어림한 것입니다. 보스전의 실력에 따라 달라집니다.',
          run: run_({ type: 'applyJob', job, size }),
        };
      });
      items.push({ text: '돌아가기', help: '직군을 다시 고릅니다. (Esc)', run: open('') });
      scene.input.keyboard!.on('keydown-ESC', open(''));
      return menu(scene, items, 140, top + 12, 360, 40, 1, false, 356);
    }
    const top = header(scene, data, run.spring ? '상반기 공채' : '하반기 공채', [summary,
      run.spring ? '기회는 한 번이고, 떨어져도 하반기가 남습니다. 붙으면 조기 취업할 수 있습니다.' : '어느 직군에 지원할까요?']);
    const items = (Object.keys(JOB) as JobId[]).map((job): MenuItem => ({
      text: `${job === state.jobTrait ? '★' : ''}${JOB[job]}\n태그 ${Math.round(state.jobTags[job])}`,
      help: `${JOB[job]} 태그 ${Math.round(state.jobTags[job])}. 태그가 높을수록 서류 점수가 높습니다.\n★는 타고난 성향 직군.`,
      run: open(`job:${job}`),
    }));
    if (run.spring) items.push({ text: '이번에는 넘기기\n여름방학으로', help: '지원하지 않습니다. 하반기 공채는 그대로 볼 수 있습니다.', run: run_({ type: 'skipRecruit' }) });
    return menu(scene, items, 120, top + 12, 196, 40, 2, false, 356);
  }

  if (run.step === 'papers') {
    const doc = jobDocument(state, run.job!, run.size!);
    const pass = doc.score >= doc.cut!;
    const top = header(scene, data, '서류 결과', [`${SIZES[run.size!].name} · ${JOB[run.job!]}`]);
    panel(scene, 170, top + 8, 300, doc.parts.length * 18 + 62);
    doc.parts.forEach((part, i) => {
      label(scene, 190, top + 16 + i * 18, PART[part.id]);
      label(scene, 450, top + 16 + i * 18, `+${part.value}`).setOrigin(1, 0);
    });
    const y = top + 22 + doc.parts.length * 18;
    label(scene, 190, y, `합계 ${doc.score} / 통과선 ${doc.cut}`, '#ffd94f');
    label(scene, 190, y + 18, pass ? '서류 합격! 전형을 봅니다.' : '이번에는 통과선에 못 미쳤습니다.', pass ? '#8fe0a0' : '#ffb3b3');
    return menu(scene, [{ text: '계속', help: '다음으로 갑니다.', run: run_({ type: 'next' }) }], 250, 320, 140, 28);
  }

  // ready: 다음 전형 앞
  const rounds = finalRounds(state);
  const id: RoundId = rounds[run.round];
  const where = run.lab ? LABS[run.lab].name : `${SIZES[run.size!].name} · ${JOB[run.job!]}`;
  const top = header(scene, data, `다음 전형: ${ROUND_NAMES[id]}`, [where]);
  panel(scene, 140, top + 8, 360, rounds.length * 18 + 80);
  rounds.forEach((round, i) => {
    const done = i < run.round;
    label(scene, 160, top + 16 + i * 18, `${done ? '✓' : i === run.round ? '▶' : '·'} ${ROUND_NAMES[round]}`, i === run.round ? '#ffd94f' : '#fff0f2');
    const need = run.size ? `통과 ${SIZES[run.size].pass[round as 'coding']}` : '';
    label(scene, 480, top + 16 + i * 18, done ? `${run.scores[i]}점` : need, done ? '#8fe0a0' : '#ffc4cf').setOrigin(1, 0);
  });
  const y = top + 24 + rounds.length * 18;
  label(scene, 160, y, `준비도 ${Math.round(roundReadiness(state, id))} · 시작 멘탈 ${Math.round(reduce(state, { type: 'next' }).state.battle!.hp)}`);
  if (run.lab) label(scene, 160, y + 36, '면접에서 멘탈이 바닥나면 합계와 상관없이 불합격', '#ffb3b3');
  label(scene, 160, y + 18, run.lab
    ? `서류 ${gradDocument(state).score} + 두 전형×${GRAD.part}${state.labContact ? ` + 컨택 ${GRAD.contact}` : ''} ≥ ${GRAD.pass} 합격`
    : '전형 사이에 멘탈을 조금 되찾습니다.', '#ffc4cf');
  menu(scene, [{ text: `${ROUND_NAMES[id]} 시작`, help: '보스전이 시작됩니다. 시험처럼 3턴입니다.', run: run_({ type: 'next' }) }], 230, 320, 180, 28);
}
