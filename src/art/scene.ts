import type { AreaId } from '../data/types';
import { AREA } from '../data/areas';
import { mix } from './render';
import { rng } from '../engine/util';

type C = CanvasRenderingContext2D;
const R = (c: C, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const gray = (h: string) => { const n = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const g = Math.round(n[0] * 0.3 + n[1] * 0.55 + n[2] * 0.15); return mix('#' + g.toString(16).padStart(2, '0').repeat(3), '#22305c', 0.45); };
/** 壊れている間は色が抜ける。lit 0〜1 */
const tone = (h: string, lit: number) => mix(gray(h), h, lit);

/** 各エリアの目印。24×24 の枠に描く。s は拡大率。 */
export function landmark(c: C, id: AreaId, x: number, y: number, s: number, lit: number, t: number) {
  const a = AREA[id], P = (h: string) => tone(h, lit), q = (h: string, px: number, py: number, w: number, hh: number) => R(c, P(h), x + px * s, y + py * s, w * s, hh * s);
  const on = lit > 0.5, bl = (n: number) => on && Math.floor(t * 2 + n) % 3 !== 0; const L = (px: number, py: number, w: number, h: number, n = 0) => R(c, bl(n) ? '#ffe9a3' : on ? mix(a.color, '#ffffff', 0.2) : '#1b2650', x + px * s, y + py * s, w * s, h * s);
  switch (id) {
    case 'binary': q('#e9e4d4', 9, 8, 6, 15); q('#c9584f', 9, 11, 6, 2); q('#c9584f', 9, 16, 6, 2); q('#4b5a86', 8, 7, 8, 1); q('#2a355f', 9, 3, 6, 4); L(10, 4, 4, 3); q('#c9584f', 10, 1, 4, 2); q('#8a7a5c', 7, 22, 10, 2); if (on) { c.globalAlpha = 0.22; const f = Math.sin(t * 0.8) > 0 ? 1 : -1; for (let i = 0; i < 9; i++) R(c, '#ffe9a3', x + (12 + f * (3 + i * 2) - 1) * s, y + (5 - i * 0.35) * s, 2 * s, (1 + i * 0.7) * s); c.globalAlpha = 1; } break;
    case 'logic': q('#8f84b5', 2, 20, 20, 3); q('#a99fc9', 4, 18, 16, 2); [4, 8.5, 13, 17.5].forEach((i) => q('#c5bbe0', i, 9, 2.5, 9)); q('#a99fc9', 3, 7, 18, 2); q('#8f84b5', 5, 5, 14, 2); q('#8f84b5', 8, 3, 8, 2); L(11, 4, 2, 2); L(11, 12, 2, 6, 1); break;
    case 'cpu': q('#6b4136', 2, 13, 20, 10); q('#8c5546', 2, 11, 6, 2); q('#8c5546', 9, 11, 6, 2); q('#8c5546', 16, 11, 6, 2); q('#4a2f33', 5, 3, 3, 9); q('#4a2f33', 13, 5, 3, 7); L(4, 15, 3, 3); L(10, 15, 3, 3, 1); L(16, 15, 3, 3, 2); q('#d98a3f', 9, 20, 5, 3); if (on) for (let i = 0; i < 3; i++) { const k = (t * 2 + i * 3) % 9; R(c, 'rgba(220,226,240,.55)', x + (5 + k * 0.4) * s, y + (2 - k) * s, (2 + k * 0.3) * s, 2 * s); } break;
    case 'algo': q('#1f6f74', 1, 5, 22, 18); for (const [px, py, w, h] of [[3, 7, 18, 1.5], [3, 7, 1.5, 14], [19.5, 7, 1.5, 14], [6, 10, 11, 1.5], [6, 10, 1.5, 8], [9, 13, 8, 1.5], [15.5, 13, 1.5, 8], [9, 13, 1.5, 5], [6, 19.5, 7, 1.5]]) q('#6ce0d2', px, py, w, h); L(11, 16, 3, 3); break;
    case 'network': q('#3f7f8f', 1, 18, 22, 5); q('#79b58a', 3, 16, 18, 3); q('#d8e4f5', 11, 5, 2, 12); q('#9fb4d8', 8, 10, 8, 1); q('#9fb4d8', 9, 13, 6, 1); L(11, 3, 2, 2); if (on) for (let i = 0; i < 2; i++) { const k = (t * 3 + i * 3) % 6; c.globalAlpha = 1 - k / 6; R(c, a.color, x + (9 - k) * s, y + 2 * s, s, 4 * s); R(c, a.color, x + (14 + k) * s, y + 2 * s, s, 4 * s); c.globalAlpha = 1; } q('#c98a52', 4, 13, 4, 3); break;
    case 'database': q('#6b4a34', 3, 7, 18, 16); q('#8a6446', 2, 5, 20, 2); q('#a87c54', 6, 3, 12, 2); for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) q(['#c65a5a', '#e0b872', '#4f8fb0', '#8fa85a'][(i * 3 + j) % 4], 5 + j * 2, 9 + i * 4, 1.5, 3); L(10, 20, 4, 3); break;
    case 'security': q('#7d6474', 3, 10, 18, 13); q('#8f7686', 1, 6, 5, 17); q('#8f7686', 18, 6, 5, 17); [1, 3.7, 18, 20.7].forEach((i) => q('#8f7686', i, 4, 1.6, 2)); [7, 10, 13, 16].forEach((i) => q('#7d6474', i, 8, 1.6, 2)); q('#3a2433', 9, 15, 6, 8); L(3, 9, 1.5, 3); L(20, 9, 1.5, 3, 1); if (on) { c.globalAlpha = 0.18 + 0.08 * Math.sin(t * 2); R(c, a.color, x, y + 1 * s, 24 * s, 22 * s); c.globalAlpha = 1; } break;
    case 'dev': q('#7a5a38', 3, 12, 18, 11); q('#a5562f', 2, 9, 20, 3); q('#a5562f', 5, 6, 14, 3); q('#a5562f', 8, 4, 8, 2); q('#59627d', 17, 3, 2, 4); q('#4a3522', 10, 16, 4, 7); L(5, 15, 3, 3); L(16, 15, 3, 3, 1); q('#c7ccd8', 19, 18, 4, 2); break;
    case 'project': q('#b8a26a', 5, 10, 14, 13); q('#d2bd84', 2, 7, 4, 16); q('#d2bd84', 18, 7, 4, 16); q('#d2bd84', 10, 4, 4, 8); q('#4f6fae', 2, 4, 4, 3); q('#4f6fae', 18, 4, 4, 3); q('#4f6fae', 10, 1, 4, 3); q('#5a4a28', 10, 17, 4, 6); L(3, 10, 2, 2); L(19, 10, 2, 2, 1); L(11, 7, 2, 2, 2); if (on) q('#e2394f', 14, 0, 4, 2); break;
    case 'service': q('#4f6f8a', 9, 4, 6, 19); q('#6f93b0', 6, 6, 12, 5); q('#3c5670', 4, 17, 16, 6); L(7, 8, 10, 2); L(6, 19, 2, 2, 1); L(10, 19, 2, 2, 2); L(14, 19, 2, 2); q('#c7ccd8', 11.5, 0, 1, 4); R(c, on ? '#58d68d' : '#7a3a48', x + 11 * s, y, 2 * s, s); break;
    case 'strategy': q('#6a4468', 3, 8, 5, 15); q('#86557f', 9, 2, 6, 21); q('#6a4468', 16, 6, 5, 17); for (let i = 0; i < 6; i++) { L(10, 4 + i * 3, 1.5, 1.5, i); L(12.5, 4 + i * 3, 1.5, 1.5, i + 1); if (i < 4) { L(4, 10 + i * 3, 1.5, 1.5, i); L(18, 8 + i * 3, 1.5, 1.5, i + 2); } } break;
    case 'final': q('#39509a', 4, 19, 16, 4); q('#22307a', 7, 16, 10, 3); [[12, 3], [9, 6], [7, 9], [9, 12]].forEach(([px, py], i) => q(i % 2 ? '#5f86f0' : '#8fb4ff', px - (12 - px) * 0 - (i === 0 ? 1 : 0), py, i === 0 ? 2 : (12 - px) * 2, 3)); L(10.5, 8, 3, 4); break;
  }
}

export interface SceneOpt { lit?: number; battle?: boolean; home?: boolean }
/** エリアの風景。W×H は論理ドット数 */
export function drawScene(c: C, id: AreaId, W: number, H: number, t: number, o: SceneOpt = {}) {
  const a = AREA[id], lit = o.lit ?? 1, P = (h: string) => tone(h, 0.25 + lit * 0.75), r = rng(a.order * 977), hz = Math.round(H * (o.battle ? 0.62 : 0.66));
  // 空：段のあるディザで塗り、なめらかなグラデーションにはしない
  const top = '#0b1430', low = P(mix(a.dark, a.color, 0.18)), N = 7;
  for (let i = 0; i < N; i++) { const y0 = Math.floor((hz * i) / N), y1 = Math.floor((hz * (i + 1)) / N); R(c, mix(top, low, i / (N - 1)), 0, y0, W, y1 - y0); if (i) { c.fillStyle = mix(top, low, (i - 1) / (N - 1)); for (let x = i % 2; x < W; x += 2) c.fillRect(x, y0, 1, 1); } }
  for (let i = 0; i < W / 5; i++) { const x = r() * W, y = r() * hz * 0.6, tw = Math.sin(t * 1.5 + i) > -0.6; if (tw) R(c, i % 5 ? '#8fa6dd' : '#ffffff', x, y, 1, 1); }
  // 遠景：エリアごとに稜線の形を変える
  const far = P(mix(a.dark, a.ground, 0.35)), mid = P(mix(a.dark, a.ground, 0.7)), sharp = ['logic', 'security', 'strategy', 'cpu', 'service', 'final'].includes(id);
  let h = H * 0.16; for (let x = 0; x < W; x += sharp ? 7 : 2) { h += (r() - 0.5) * (sharp ? 22 : 3.4); h = Math.max(H * 0.06, Math.min(H * 0.3, h)); R(c, far, x, hz - h, sharp ? 6 + r() * 2 : 2, h); if (sharp && lit > 0.5 && r() < 0.6) R(c, mix(a.color, '#ffe9a3', 0.5), x + 2, hz - h + 4 + r() * 6, 1, 1); }
  if (id === 'network') { R(c, P('#1d4f86'), 0, hz - H * 0.07, W, H * 0.07); for (let i = 0; i < 14; i++) R(c, P('#4f93cf'), (r() * W + t * 3) % W, hz - r() * H * 0.06, 6, 1); }
  // 目印
  const s = Math.max(1.5, H / 56); if (!o.battle) landmark(c, id, W * (o.home ? 0.64 : 0.68), hz - 23 * s, s, lit, t); else landmark(c, id, W * 0.06, hz - 23 * (s * 0.62), s * 0.62, lit * 0.6, t);
  // 地面
  R(c, mid, 0, hz, W, H - hz); R(c, P(mix(a.ground, a.color, 0.35)), 0, hz, W, 2);
  for (let i = 0; i < W / 3; i++) { const x = r() * W, y = hz + 3 + r() * (H - hz - 4); R(c, P(mix(a.ground, r() < 0.5 ? a.color : a.dark, 0.35)), x, y, r() < 0.3 ? 3 : 1, 1); if (id === 'binary' && i % 4 === 0) { R(c, P(a.color), x, y - 2 - Math.round(Math.sin(t + i) * 0.5 + 0.5), 1, 3); } }
  if (id === 'logic' || id === 'cpu' || id === 'security' || id === 'service' || id === 'strategy' || id === 'final') for (let y = hz + 6; y < H; y += 9) R(c, P(mix(a.ground, a.dark, 0.5)), 0, y, W, 1);
  // 地面の回路：直るほど光が走る
  const cy = hz + Math.round((H - hz) * 0.55), col = lit > 0.5 ? a.color : P(mix(a.ground, a.color, 0.4));
  c.globalAlpha = 0.75; let px = 0, py = cy; for (let i = 0; i < 9; i++) { const nx = px + W / 9, ny = cy + Math.round((r() - 0.5) * (H - hz) * 0.5); R(c, col, px, py, nx - px + 1, 1); R(c, col, nx, Math.min(py, ny), 1, Math.abs(ny - py) + 1); px = nx; py = ny; } c.globalAlpha = 1;
  if (lit > 0.5) for (let i = 0; i < 3; i++) R(c, '#ffffff', (t * 22 + i * W * 0.37) % W, cy, 2, 1);
  // 浮かぶ粒子
  for (let i = 0; i < 14; i++) { const x = (r() * W + Math.sin(t * 0.6 + i) * 4 + W) % W, y = (r() * H - t * (2 + r() * 4)) % H; c.globalAlpha = 0.5 * lit + 0.12; R(c, i % 3 ? a.color : '#ffffff', x, (y + H) % H, 1, i % 4 ? 1 : 2); } c.globalAlpha = 1;
  // 壊れている間のノイズ
  if (lit < 0.5) for (let i = 0; i < 5; i++) { const k = Math.floor(t * 3) + i * 31, rr = rng(k); if (rr() < 0.55) { const y = rr() * H; R(c, i % 2 ? 'rgba(240,100,122,.32)' : 'rgba(79,214,232,.28)', rr() * W * 0.7, y, 10 + rr() * W * 0.3, 1 + rr() * 2); } }
}

// ---------- ワールドマップ ----------
/** 縦長・横長それぞれの配置（0〜1）。隣り合う番号どうしが道でつながる。 */
export const MAP_POS: Record<'tall' | 'wide', [number, number][]> = {
  tall: [[0.26, 0.912], [0.73, 0.868], [0.76, 0.758], [0.26, 0.729], [0.25, 0.618], [0.73, 0.579], [0.76, 0.468], [0.27, 0.439], [0.25, 0.328], [0.73, 0.289], [0.75, 0.179], [0.33, 0.111]],
  wide: [[0.09, 0.78], [0.21, 0.52], [0.09, 0.27], [0.27, 0.21], [0.37, 0.73], [0.5, 0.45], [0.47, 0.17], [0.65, 0.2], [0.64, 0.72], [0.79, 0.52], [0.92, 0.75], [0.89, 0.24]],
};
export type AreaState = { open: boolean; lit: number };
export function drawMap(c: C, kind: 'tall' | 'wide', W: number, H: number, t: number, ids: AreaId[], st: Record<string, AreaState>, sel: AreaId) {
  R(c, '#0d1a40', 0, 0, W, H); const r = rng(42);
  // 電子の海
  for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? 3 : 0; x < W; x += 6) if (r() < 0.35) R(c, (Math.sin(x * 0.2 + y * 0.13 + t) + 1) / 2 > 0.6 ? '#1c3574' : '#142453', x, y, 3, 1);
  const pos = MAP_POS[kind].map(([x, y]) => [x * W, y * H]), sz = kind === 'tall' ? W * 0.235 : W * 0.085;
  // 大地
  ids.forEach((id, i) => {
    const a = AREA[id], { lit, open } = st[id], [cx, cy] = pos[i], rr = rng(i * 131 + 5), g = tone(a.ground, open ? 0.2 + lit * 0.8 : 0), e = tone(mix(a.ground, a.color, 0.45), open ? 0.15 + lit * 0.85 : 0), d = tone(a.dark, open ? 0.4 + lit * 0.6 : 0.1);
    const wob = Array.from({ length: 24 }, () => 0.82 + rr() * 0.3), ry = 0.62;
    const row = (y: number, k: number) => { const v = y / (sz * ry * k); if (Math.abs(v) >= 1) return 0; const n = Math.floor(((v + 1) / 2) * 23); return Math.sqrt(1 - v * v) * sz * k * ((wob[n] + wob[(n + 1) % 24]) / 2); };
    for (let y = -sz; y < sz; y++) { const w = row(y, 1); if (w > 0) { R(c, d, cx - w, cy + y + 5, w * 2, 1); } }
    for (let y = -sz; y < sz; y++) { const w = row(y, 1); if (w > 0) R(c, e, cx - w, cy + y, w * 2, 1); }
    for (let y = -sz; y < sz; y++) { const w = row(y, 0.93); if (w > 2) R(c, g, cx - w, cy + y, w * 2, 1); }
    for (let k = 0; k < 26; k++) { const an = rr() * 6.28, q = rr() * 0.75; R(c, mix(g, rr() < 0.5 ? e : d, 0.5), cx + Math.cos(an) * sz * q, cy + Math.sin(an) * sz * ry * q, rr() < 0.4 ? 3 : 1, 1); }
  });
  // 道（回路）
  for (let i = 0; i < ids.length - 1; i++) {
    const [x1, y1] = pos[i], [x2, y2] = pos[i + 1], done = st[ids[i]].lit >= 1, col = done ? '#5fe3d0' : '#33498c', my = Math.round((y1 + y2) / 2);
    const seg: [number, number, number, number][] = [[x1, y1, x1, my], [x1, my, x2, my], [x2, my, x2, y2]];
    for (const [a, b, p, q] of seg) { if (a === p) R(c, col, a - 1, Math.min(b, q), 2, Math.abs(q - b) + 1); else R(c, col, Math.min(a, p) - 1, b - 1, Math.abs(p - a) + 2, 2); }
    if (done) { const len = Math.abs(my - y1) + Math.abs(x2 - x1) + Math.abs(y2 - my); let k = (t * 34) % len; for (const [a, b, p, q] of seg) { const l = Math.abs(p - a) + Math.abs(q - b); if (k <= l) { R(c, '#ffffff', a + Math.sign(p - a) * k - 1, b + Math.sign(q - b) * k - 1, 3, 3); break; } k -= l; } }
  }
  ids.forEach((id, i) => {
    const [cx, cy] = pos[i], s = (sz * 1.5) / 24, { lit, open } = st[id];
    landmark(c, id, cx - 12 * s, cy - 20 * s, s, open ? Math.max(lit, 0.12) : 0, t + i);
    if (!open) { c.globalAlpha = 0.45; R(c, '#0d1a40', cx - 12 * s, cy - 21 * s, 24 * s, 24 * s); c.globalAlpha = 1; }
    else if (lit < 1) { const rr = rng(Math.floor(t * 3) + i * 9); if (rr() < 0.6) R(c, rr() < 0.5 ? 'rgba(240,100,122,.6)' : 'rgba(79,214,232,.6)', cx - 11 * s, cy - rr() * 20 * s, 8 + rr() * 14 * s, 1); }
    if (id === sel) { const b = Math.floor(t * 2) % 2, w = sz * 1.02, h2 = sz * 0.72, y0 = cy - sz * 0.38; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * (w + b) , y = y0 + sy * (h2 + b + 4); R(c, '#ffe9a3', sx < 0 ? x : x - 7, y, 8, 2); R(c, '#ffe9a3', x, sy < 0 ? y : y - 6, 2, 8); } }
  });
}
