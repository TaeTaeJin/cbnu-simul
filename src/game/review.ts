// 학기 돌아보기. 성적과 선택 기록(D91)으로 잘한 점, 모자란 점, 다음 할 일을 한 문장씩 적는다.
import { choiceLog, creditPlan, gpa } from '../core';
import type { Choice, GameState } from '../core/types';
import { EARLY_JOB, ELECTIVES, FATIGUE_STAGES } from '../data/balance';
import { ACTIVITIES } from '../data/activities';
import { COURSES } from '../data/courses';
import { josa, shortName } from './names';

const STUDY: Choice['type'][] = ['focusStudy', 'studyAll', 'review'];
const DEV: Choice['type'][] = ['devStudy', 'project', 'teamProject'];

/** 앞에 있는 것부터 맞는 문장 하나 */
const first = (rules: [boolean, string][]): string => rules.find(([when]) => when)?.[1] ?? '';

export function semesterReview(s: GameState): string[] {
  const choices = choiceLog(s).filter((e) => e.semester === s.semester && e.slot !== 'vacation').flatMap((e) => e.choices);
  const count = (types: Choice['type'][]) => choices.filter((c) => types.includes(c.type)).length;
  const study = count(STUDY) + choices.filter((c) => (c.type === 'acceptOffer' || c.type === 'boldOffer') && 'course' in c).length;
  const dev = count(DEV) + choices.filter((c) => (c.type === 'acceptOffer' || c.type === 'boldOffer') && 'job' in c).length;
  const club = count(['clubActivity']);

  const records = s.history.filter((h) => h.score !== null && s.courses.some((p) => p.course === h.course));
  const average = gpa(records);
  const failed = records.filter((h) => h.score! < 50).map((h) => shortName(COURSES[h.course].name));
  const missed = s.courses.filter((p) => p.assignment === 0).length;
  const weak = [...records].sort((a, b) => a.score! - b.score!)[0];

  const joined = s.clubs.dept !== null || s.clubs.central !== null;
  const ended = s.done.filter((d) => d.semester === s.semester);
  const won = ended.find((d) => d.success);

  const good = first([
    [average >= 3.5 && study >= 4, '공부를 열심히 해서 시험을 잘 봤어요.'],
    [average >= 3.5, '공부 시간은 짧았지만 시험을 잘 봤어요.'],
    [won !== undefined, `${won ? josa(ACTIVITIES[won.activity].name, '을', '를') : ''} 해낸 학기였어요.`],
    [dev >= 4 && average >= 2.5, '개발을 꾸준히 해서 실력이 쌓였어요.'],
    [club >= 2, '동아리 사람들과 부쩍 가까워졌어요.'],
    [average >= 2.7, '성적을 무난하게 지켰어요.'],
    [study >= 4, '점수는 아쉽지만 공부에 쓴 시간은 남아요.'],
    [true, '쉽지 않은 학기를 끝까지 버텼어요.'],
  ]);
  const lack = first([
    [failed.length > 0, `하지만 ${failed[0]}${failed.length > 1 ? ` 외 ${failed.length - 1}과목` : ''}이 F예요. 방학의 계절학기로 다시 들으세요.`],
    [missed > 0, `하지만 과제를 ${missed}번 안 냈어요. 바쁘면 AI 보조로라도 내세요.`],
    [s.menhera || s.fatigue >= FATIGUE_STAGES[1].at, '다만 많이 지쳤어요. 방학에는 푹 쉬는 것도 좋아요.'],
    [average < 2.5 && weak !== undefined, `하지만 ${weak && shortName(COURSES[weak.course].name)} 점수가 낮아요. 시험 전 턴에 낮은 과목부터 집중 공부하세요.`],
    [dev === 0 && s.semester > 0, '다만 개발은 거의 못 했어요. 개인 프로젝트를 하나 시작해 보세요.'],
    [joined && club === 0, '가입한 동아리에는 한 번도 못 갔어요. 다음 학기엔 얼굴을 비춰 보세요.'],
    [!joined && s.semester > 0 && s.activities.length === 0 && !ended.length, '여유가 있으면 대외활동이나 동아리도 하나 해 보세요.'],
    [study < 3, '공부는 적은 편이었어요. 다음 학기엔 턴마다 한 번은 공부하세요.'],
  ]);
  const plan = creditPlan(s);
  const ahead = s.semester >= 7 ? '' : first([
    [plan.semestersLeft > 0 && !plan.reachable, `졸업까지 ${plan.remaining}학점이라 제때 졸업하기 어려워요. 방학마다 계절학기를 들으세요.`],
    [plan.perSemester > ELECTIVES.maxCredits - 3, `졸업까지 ${plan.remaining}학점 남았어요. 다음 학기부터 ${plan.perSemester}학점 넘게 들으세요.`],
    [s.semester === EARLY_JOB.prep - 1, '다음 학기 시작에 취업 준비를 시작하면 4-1 뒤 상반기 공채를 볼 수 있어요.'],
    [s.semester === EARLY_JOB.prep && s.jobPrep, '4-1이 끝나면 상반기 공채가 열려요. 직군 태그와 프로젝트를 챙기세요.'],
    [s.semester === EARLY_JOB.recruit && s.jobPrep && s.career === 'job', '이제 상반기 공채예요. 떨어져도 하반기가 있어요.'],
  ]);
  return [good, lack, ahead].filter(Boolean);
}
