import { BALANCE } from '../config/balance';
import type { LogEntry, Save, SrsEntry } from '../store/schema';
import type { Difficulty, QArea, Question } from '../data/types';
import { addDays, clamp, dayKey, shuffle, type Rng } from './util';

export interface Answer { ok: boolean; tries: number; hints: number; ms: number }

/** 間隔反復。ヒントなしの一発正解で次の箱へ、ヒントつきや2回目の正解は据え置き、誤答は2つ戻して当日に再出題する。 */
export function nextSrs(prev: SrsEntry | undefined, a: Answer, today = dayKey()): SrsEntry {
  const iv = BALANCE.srsIntervals, e = prev ?? { box: 0, due: today, last: '', seen: 0, ok: 0, lapses: 0 };
  let box = e.box, due: string;
  if (!a.ok) { box = Math.max(0, box - BALANCE.srsLapse); due = today; }
  else if (a.tries === 1 && a.hints === 0) {
    // 期限前に解き直しても間隔を伸ばさない（同じ日に何度も解いて「定着済み」になるのを防ぐ）
    const early = prev !== undefined && prev.box > 0 && today < prev.due;
    if (!early) box = Math.min(iv.length - 1, box + 1);
    due = early ? prev!.due : addDays(today, iv[box]);
  } else { box = Math.max(1, box); due = addDays(today, 1); }
  return { box, due, last: today, seen: e.seen + 1, ok: e.ok + (a.ok ? 1 : 0), lapses: e.lapses + (a.ok ? 0 : 1) };
}
export const dueIds = (s: Save, today = dayKey()) => Object.entries(s.srs).filter(([, e]) => e.due <= today).sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].box - b[1].box).map(([id]) => id);

/** 分野の習熟度 0〜100。定着した箱の深さ（7割）と直近の正答率（2割）、ミニゲーム（1割）から求める独自の目安。 */
export function mastery(s: Save, area: QArea, bank: Question[]): number {
  const qs = bank.filter((q) => q.area === area);
  if (!qs.length) return 0;
  const top = BALANCE.srsIntervals.length - 1;
  // 1回正解した時点で3割分とし、復習を重ねるほど満点に近づく
  const depth = qs.reduce((n, q) => { const e = s.srs[q.id]; return n + (e && e.box > 0 ? 0.3 + 0.7 * ((e.box - 1) / (top - 1)) : 0); }, 0) / qs.length;
  const recent = s.log.filter((l) => l.a === area).slice(-20);
  const rate = recent.length ? recent.filter((l) => l.ok).length / recent.length : 0;
  const mini = clamp((s.areaStats[area]?.mini ?? 0) / 4, 0, 1);
  return Math.round(100 * (0.7 * depth + 0.2 * rate * Math.min(1, recent.length / 10) + 0.1 * mini));
}

export interface PickOpt { areas?: QArea[]; min?: Difficulty; max?: Difficulty; subject?: 'A' | 'B'; exclude?: Set<string>; r: Rng; today?: string }
/** 出題の優先順位：期限の来た復習 → 苦手な未定着 → 未出題 → その他。同じ優先度の中は混ぜる。 */
export function pickQuestions(bank: Question[], s: Save, n: number, o: PickOpt): Question[] {
  const today = o.today ?? dayKey();
  const pool = (min: number, max: number) => bank.filter((q) => (!o.areas || o.areas.includes(q.area)) && (!o.subject || q.subject === o.subject) && q.diff >= min && q.diff <= max && !o.exclude?.has(q.id));
  let lo: number = o.min ?? 1, hi: number = o.max ?? 6, c = pool(lo, hi);
  while (c.length < n && (lo > 1 || hi < 6)) { lo = Math.max(1, lo - 1); hi = Math.min(6, hi + 1); c = pool(lo, hi); }
  const score = (q: Question) => { const e = s.srs[q.id]; if (!e) return 2; if (e.due <= today) return e.lapses > 0 ? 0 : 1; return 3 + e.box; };
  return shuffle(o.r, c).map((q) => [q, score(q) + o.r() * 1.2] as const).sort((a, b) => a[1] - b[1]).slice(0, n).map(([q]) => q);
}

export const accuracy = (l: LogEntry[]) => (l.length ? l.filter((x) => x.ok).length / l.length : null);
export interface Advice { area: QArea | null; reason: string; action: string; to: string }
export function advise(s: Save, m: Record<QArea, number>, names: Record<string, string>): Advice[] {
  const out: Advice[] = [];
  const due = dueIds(s).length;
  if (due) out.push({ area: null, reason: `忘れかけている問題が${due}問あります。`, action: '再発した障害を修復する', to: '/review' });
  const by = Object.keys(m).map((a) => ({ a: a as QArea, l: s.log.filter((x) => x.a === a).slice(-20) })).filter((x) => x.l.length >= 5).map((x) => ({ a: x.a, r: accuracy(x.l)! })).sort((p, q) => p.r - q.r);
  if (by[0] && by[0].r < 0.75) out.push({ area: by[0].a, reason: `「${names[by[0].a]}」の直近の正答率が${Math.round(by[0].r * 100)}%です。`, action: 'この分野だけを解き直す', to: `/review?area=${by[0].a}` });
  const b = s.log.filter((x) => x.q.startsWith('B-'));
  if (s.stats.answered >= 40 && b.length < 10) out.push({ area: 'algo', reason: `科目Bの問題をまだ${b.length}問しか解いていません。`, action: '擬似言語の問題を解く', to: '/review?subject=B' });
  if (s.stats.answered >= 80 && !s.exams.length) out.push({ area: null, reason: '本番の時間感覚をまだ試していません。', action: '科目Aショート模試を受ける', to: '/exam' });
  if (!out.length) out.push({ area: null, reason: s.stats.answered ? '順調です。新しいエリアに進むと、出題の幅が広がります。' : 'まずは最初のエリアを進めましょう。', action: '冒険を続ける', to: '/map' });
  return out.slice(0, 3);
}
