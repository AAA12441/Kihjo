import { spriteFor, type Sprite } from './sprites';

const cache = new Map<string, string>();
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

export function grid(s: Sprite) { return s.full ? s.rows : s.rows.map((r) => r + [...r].reverse().join('')); }
/** 輪郭・ハイライト・影を付けて描く */
export function paint(ctx: CanvasRenderingContext2D, s: Sprite, ox = 1, oy = 1, flash = false) {
  const g = grid(s), at = (x: number, y: number) => { const c = g[y]?.[x]; return c && c !== '.' ? c : null; };
  const W = Math.max(...g.map((r) => r.length));
  for (let y = -1; y <= g.length; y++) for (let x = -1; x <= W; x++) {
    const c = at(x, y);
    if (!c) { if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) { ctx.fillStyle = '#0a1024'; ctx.fillRect(ox + x, oy + y, 1, 1); } continue; }
    let col = s.pal[c] ?? '#ff00ff';
    if (flash) col = '#ffffff';
    else if (c !== 'k') { if (!at(x, y - 1)) col = mix(col, '#ffffff', 0.32); else if (!at(x, y + 1) || !at(x + 1, y)) col = mix(col, '#0a1024', 0.3); }
    ctx.fillStyle = col; ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return { w: W + 2, h: g.length + 2 };
}
export const sizeOf = (id: string) => { const g = grid(spriteFor(id)); return { w: Math.max(...g.map((r) => r.length)) + 2, h: g.length + 2 }; };
export function spriteUrl(id: string, flash = false): string {
  const key = id + flash; const hit = cache.get(key); if (hit) return hit;
  const { w, h } = sizeOf(id), c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); if (!ctx) return '';
  paint(ctx, spriteFor(id), 1, 1, flash); const u = c.toDataURL(); cache.set(key, u); return u;
}
