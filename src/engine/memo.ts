/** 手書きメモの規則。紙は幅1000×高さ1500の座標で持ち、画面の大きさが変わっても同じ形で見える */
export type Ink = 0 | 1 | 2;
/** 1本の線。p は x,y を交互に並べた整数 */
export interface Stroke { c: Ink; p: number[] }
export interface MemoPage { id: number; s: Stroke[]; t: string }
export const PAPER = { w: 1000, h: 1500 };
/** セーブが重くならないための上限 */
export const MEMO_MAX = { pages: 20, points: 6000, text: 1000 };

export const newPage = (id: number): MemoPage => ({ id, s: [], t: '' });
export const isBlank = (m: MemoPage) => !m.s.length && !m.t;
export const pointCount = (s: Stroke[]) => s.reduce((n, x) => n + x.p.length / 2, 0);
const seg = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
/** 消しゴム。触れた線を1本ごと消す。何も消えないときは同じ配列を返す */
export function eraseAt(s: Stroke[], x: number, y: number, r: number): Stroke[] {
  const n = s.filter(({ p }) => { for (let i = 0; i < p.length; i += 2) if (seg(x, y, p[i], p[i + 1], p[i + 2] ?? p[i], p[i + 3] ?? p[i + 1]) <= r) return false; return true; });
  return n.length === s.length ? s : n;
}
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
/** 読み込んだデータから、描ける線だけを残す */
export function cleanMemos(v: unknown): MemoPage[] {
  if (!Array.isArray(v)) return [];
  return v.filter(isObj).slice(0, MEMO_MAX.pages).map((m, i) => {
    let left = MEMO_MAX.points;
    const s = (Array.isArray(m.s) ? m.s : []).filter(isObj).flatMap((x): Stroke[] => {
      if (!Array.isArray(x.p) || x.p.length < 2 || x.p.length % 2 || !x.p.every((n) => typeof n === 'number' && Number.isFinite(n))) return [];
      left -= x.p.length / 2; if (left < 0) return [];
      return [{ c: x.c === 1 || x.c === 2 ? x.c : 0, p: x.p.map((n: number, k) => Math.round(Math.min(k % 2 ? PAPER.h : PAPER.w, Math.max(0, n)))) }];
    });
    return { id: i + 1, s, t: typeof m.t === 'string' ? m.t.slice(0, MEMO_MAX.text) : '' };
  });
}
