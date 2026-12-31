/** ページ置換え。プレイヤーが「どれを追い出すか」を方式どおりに選ぶ。 */
export interface CacheLevel { title: string; story: string; policy: 'FIFO' | 'LRU' | 'OPT'; frames: number; seq: number[]; hint: string[] }
export const CACHE_LEVELS: Record<number, CacheLevel> = {
  2: { title: '入った順の棚（FIFO）', story: 'いちばん先に入った箱から外へ出す。使ったかどうかは関係ない。', policy: 'FIFO', frames: 3, seq: [1, 2, 3, 1, 4, 2, 5, 1], hint: ['箱についた「入庫順」の番号が、いちばん小さいものを選びます。'] },
  5: { title: '使った順の棚（LRU）', story: 'いちばん長く使っていない箱を外へ出す。使うたびに順番が新しくなる。', policy: 'LRU', frames: 3, seq: [1, 2, 3, 1, 4, 1, 5, 2, 1], hint: ['「最後に使った時刻」が、いちばん古いものを選びます。', '入った順ではなく、使った順で考えます。'] },
};
export interface Slot { page: number; inAt: number; usedAt: number }
export const victim = (p: CacheLevel['policy'], s: Slot[]) => { let b = 0; s.forEach((x, i) => { if (p === 'FIFO' ? x.inAt < s[b].inAt : x.usedAt < s[b].usedAt) b = i; }); return b; };
export function faults(l: CacheLevel) { const s: Slot[] = []; let n = 0; l.seq.forEach((p, t) => { const h = s.find((x) => x.page === p); if (h) { h.usedAt = t; return; } n++; const e = { page: p, inAt: t, usedAt: t }; if (s.length < l.frames) s.push(e); else s[victim(l.policy, s)] = e; }); return n; }
