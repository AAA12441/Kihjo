import type { Save } from '../store/schema';
import { hash, rng, shuffle } from './util';
import { dueIds } from './learning';

export interface Quest { id: string; text: string; key: string; goal: number; to: string }
/** クエストの進みは「累計 − 期間の初めの累計」で数える */
export const counters = (s: Save, day: string): Record<string, number> => ({ correct: s.stats.correct, reviewCorrect: s.stats.reviewCorrect, miniClears: s.stats.miniClears, stageClears: s.stats.stageClears, diveClears: s.stats.diveClears, minutes: Math.floor((s.days[day]?.[2] ?? 0) / 60000) });
const DAILY: Quest[] = [
  { id: 'd1', text: '問題に8問正解する', key: 'correct', goal: 8, to: '/map' }, { id: 'd2', text: 'ミニゲームを1つ解く', key: 'miniClears', goal: 1, to: '/training' },
  { id: 'd3', text: 'ステージを1つクリアする', key: 'stageClears', goal: 1, to: '/map' }, { id: 'd4', text: '復習で3問正解する', key: 'reviewCorrect', goal: 3, to: '/review' }, { id: 'd5', text: '問題に15問正解する', key: 'correct', goal: 15, to: '/map' },
];
export const WEEKLY: Quest[] = [
  { id: 'w1', text: '問題に60問正解する', key: 'correct', goal: 60, to: '/map' }, { id: 'w2', text: '復習で15問正解する', key: 'reviewCorrect', goal: 15, to: '/review' }, { id: 'w3', text: 'ミニゲームを5つ解く', key: 'miniClears', goal: 5, to: '/training' },
];
export function dailyQuests(day: string, s: Save): Quest[] {
  const r = rng(hash('daily' + day)), p = shuffle(r, DAILY.filter((q) => q.id !== 'd4' && q.id !== 'd5'));
  // その日の始めの状態で決まるようにし、日中に入れ替わらないようにする
  const heavy = s.daily.base.correct >= 60, rev = s.daily.base.hadReview > 0 || s.daily.base.reviewCorrect > 0;
  return [heavy ? DAILY[4] : DAILY[0], ...p.filter((q) => q.id !== 'd1').slice(0, rev ? 1 : 2), ...(rev ? [DAILY[3]] : [])];
}
export const startCounters = (s: Save, day: string) => ({ ...counters(s, day), minutes: 0, hadReview: dueIds(s, day).length });
export const progress = (q: Quest, s: Save, base: Record<string, number>, day: string) => Math.max(0, Math.min(q.goal, (counters(s, day)[q.key] ?? 0) - (base[q.key] ?? 0)));
