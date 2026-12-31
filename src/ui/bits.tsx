/** 小さな共通部品 */
import { useEffect, useMemo, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { spriteUrl } from '../art/render';
import { ICONS } from '../art/icons';
import { linkify } from '../data/terms';
import { act, useGame } from '../store/store';
import { se } from '../audio/audio';

export function Sprite({ id, alt = '', flash, className = '', h }: { id: string; alt?: string; flash?: boolean; className?: string; h?: number }) {
  return <img src={spriteUrl(id, flash)} alt={alt} className={`pix ${className}`} style={h ? { height: h } : undefined} draggable={false} />;
}
export function Icon({ n }: { n: string }) {
  const d = useMemo(() => { let s = ''; (ICONS[n] ?? ICONS.star).forEach((r, y) => { for (let x = 0; x < 12; x++) if (r[x] === '#') { let w = 1; while (r[x + w] === '#') w++; s += `M${x} ${y}h${w}v1h-${w}z`; x += w; } }); return s; }, [n]);
  return <svg className="ico" viewBox="0 0 12 12" aria-hidden="true"><path d={d} /></svg>;
}
type B = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'main' | 'warn' | 'ghost' | ''; icon?: string; wide?: boolean; sm?: boolean; on?: boolean };
export function Btn({ kind = '', icon, wide, sm, on, className = '', onClick, children, ...p }: B) {
  return <button type="button" className={`btn ${kind} ${wide ? 'wide' : ''} ${sm ? 'sm' : ''} ${on ? 'on' : ''} ${className}`} onClick={(e) => { se('tap'); onClick?.(e); }} {...p}>{icon && <Icon n={icon} />}{children}</button>;
}
export function Meter({ v, max, color, label, seg }: { v: number; max: number; color?: string; label: string; seg?: boolean }) {
  return <div className={`meter ${seg ? 'seg' : ''}`} role="meter" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={max}><i style={{ width: `${max ? Math.min(100, (v / max) * 100) : 0}%`, ['--c' as string]: color }} /></div>;
}
export function Stars({ n }: { n: number }) { return <span className="stars" role="img" aria-label={`星${n}つ`}>{[1, 2, 3].map((i) => <span key={i} className={i <= n ? '' : 'off'}><Icon n="star" /></span>)}</span>; }
/** 専門用語をタップできる文章 */
export function T({ children }: { children: string }) {
  const parts = useMemo(() => linkify(children), [children]);
  return <>{parts.map((p, i) => p.term ? <button key={i} type="button" className="term" onClick={(e) => { e.stopPropagation(); act().openTerm(p.term!.t); }}>{p.s}</button> : p.s)}</>;
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null; ref.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key === 'Tab') { const f = [...ref.current!.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input,select,textarea')]; if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    document.addEventListener('keydown', k, true); return () => { document.removeEventListener('keydown', k, true); back?.focus?.(); };
  }, []);
  return <div className="veil" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}><div ref={ref} className="sheet stack" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}><div className="row between"><h2>{title}</h2><button type="button" className="iconbtn" aria-label="閉じる" onClick={onClose}><Icon n="cross" /></button></div>{children}</div></div>;
}
export function Confirm({ title, body, yes, onYes, onNo }: { title: string; body: string; yes: string; onYes: () => void; onNo: () => void }) {
  return <Sheet title={title} onClose={onNo}><p>{body}</p><div className="row wrap"><Btn onClick={onNo} className="grow">やめておく</Btn><Btn kind="warn" onClick={onYes} className="grow">{yes}</Btn></div></Sheet>;
}
export const useSave = () => useGame((s) => s.save);
export function motionOff() { const m = useGame.getState().save.settings.motion; return m === 'less' || (m === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches); }
export function Tabs<K extends string>({ tabs, v, on, label }: { tabs: [K, string][]; v: K; on: (k: K) => void; label: string }) {
  return <div className="tabs" role="tablist" aria-label={label}>{tabs.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={k === v} onClick={() => { se('tap'); on(k); }}>{n}</button>)}</div>;
}
