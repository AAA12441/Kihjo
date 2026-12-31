/** 自作のSVGグラフ。軸は1本、線は細く、値は表でも確認できる。 */
import { useState } from 'react';
export const C1 = '#2aa6bd', C2 = '#d97a45';
export interface Series { name: string; color: string; pts: [number, number | null][] }
export function LineChart({ series, x, y, title, yMax, yMin = 0, mark, h = 190 }: { series: Series[]; x: (v: number) => string; y: (v: number) => string; title: string; yMax: number; yMin?: number; mark?: { x: number; label: string }; h?: number }) {
  const [hov, setHov] = useState<number | null>(null), W = 360, L = 46, R = 14, T = 12, B = 26, xs = series[0].pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const X = (v: number) => (x1 === x0 ? (L + W - R) / 2 : L + ((v - x0) / (x1 - x0)) * (W - L - R)), Y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin)) * (h - T - B);
  const ticks = [0, 1, 2, 3, 4].map((i) => yMin + ((yMax - yMin) * i) / 4), at = hov === null ? null : xs[hov];
  const path = (s: Series) => { let d = '', pen = false; for (const [a, b] of s.pts) { if (b === null) continue; d += `${pen ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`; pen = true; } return d; };
  const move = (cx: number, el: SVGSVGElement) => { const r = el.getBoundingClientRect(), px = ((cx - r.left) / r.width) * W; let best = 0; xs.forEach((v, i) => { if (Math.abs(X(v) - px) < Math.abs(X(xs[best]) - px)) best = i; }); setHov(best); };
  return <figure className="stack tight">
    <figcaption className="row wrap between"><span className="dot">{title}</span>{series.length > 1 && <span className="row wrap small" style={{ gap: 12 }}>{series.map((s) => <span key={s.name} className="row" style={{ gap: 6 }}><i style={{ width: 16, height: 3, background: s.color }} />{s.name}</span>)}</span>}</figcaption>
    <svg viewBox={`0 0 ${W} ${h}`} style={{ width: '100%', touchAction: 'pan-y' }} role="img" aria-label={`${title}の折れ線グラフ`} onPointerMove={(e) => move(e.clientX, e.currentTarget)} onPointerDown={(e) => move(e.clientX, e.currentTarget)} onPointerLeave={() => setHov(null)}>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="#2c417c" /><text x={L - 6} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="#a9bae0">{y(t)}</text></g>)}
      {[...new Set([xs[0], xs[Math.floor(xs.length / 2)], xs.at(-1)!])].map((v, i, a) => <text key={v} x={X(v)} y={h - 8} textAnchor={a.length === 1 ? 'middle' : i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle'} fontSize="11" fill="#a9bae0">{x(v)}</text>)}
      {mark && <g><line x1={X(mark.x)} x2={X(mark.x)} y1={T} y2={h - B} stroke="#a9bae0" strokeWidth="1.5" strokeDasharray="6 4" /><text x={Math.min(X(mark.x) + 5, W - R)} y={T + 9} textAnchor={X(mark.x) > W * 0.65 ? 'end' : 'start'} dx={X(mark.x) > W * 0.65 ? -10 : 0} fontSize="11" fill="#e8eefc">{mark.label}</text></g>}
      {series.map((s) => <g key={s.name}><path d={path(s)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />{s.pts.filter((p, i) => p[1] !== null && (hov === i || s.pts.filter((q) => q[1] !== null).length < 2 || i === s.pts.length - 1)).map((p) => <circle key={p[0]} cx={X(p[0])} cy={Y(p[1]!)} r="4.5" fill={s.color} stroke="#16244d" strokeWidth="2" />)}</g>)}
      {hov !== null && <line x1={X(at!)} x2={X(at!)} y1={T} y2={h - B} stroke="#e8eefc" strokeOpacity=".5" />}
    </svg>
    <p className="small muted num" style={{ minHeight: '1.6em' }}>{hov === null ? 'グラフに触れると、値を読めます。' : `${x(at!)}：${series.map((s) => `${s.name} ${s.pts[hov][1] === null ? '記録なし' : y(s.pts[hov][1]!)}`).join('／')}`}</p>
  </figure>;
}
export function Radar({ axes, title }: { axes: { n: string; v: number }[]; title: string }) {
  const c = 150, r = 98, p = (i: number, k: number) => { const a = (i / axes.length) * 2 * Math.PI - Math.PI / 2; return [c + Math.cos(a) * r * k, c - 4 + Math.sin(a) * r * k]; };
  const poly = (f: (i: number) => number) => axes.map((_, i) => p(i, f(i)).map((v) => v.toFixed(1)).join(',')).join(' ');
  return <svg viewBox="-22 0 344 292" style={{ width: '100%', maxWidth: 400, margin: '0 auto', display: 'block' }} role="img" aria-label={`${title}。${axes.map((a) => `${a.n}${a.v}%`).join('、')}`}>
    {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={poly(() => k)} fill="none" stroke="#2c417c" />)}{axes.map((_, i) => { const [x, y] = p(i, 1); return <line key={i} x1={c} y1={c - 4} x2={x} y2={y} stroke="#2c417c" />; })}
    <polygon points={poly((i) => Math.max(0.02, axes[i].v / 100))} fill={C1} fillOpacity=".22" stroke={C1} strokeWidth="2" strokeLinejoin="round" />
    {axes.map((a, i) => { const [x, y] = p(i, 1.15); return <text key={a.n} x={x} y={y + 4} fontSize="12" fill="#e8eefc" textAnchor={Math.abs(x - c) < 12 ? 'middle' : x > c ? 'start' : 'end'}>{a.n}</text>; })}
  </svg>;
}
