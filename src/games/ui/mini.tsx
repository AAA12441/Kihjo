import { useEffect, useRef, useState, type ReactNode } from 'react';
import { se } from '../../audio/audio';
import { Btn, Icon, T } from '../../ui/bits';

export interface MiniResult { mistakes: number; hints: number }
export interface MiniProps { level: number; seed: number; onSolve: (r: MiniResult) => void }
export interface Mini { mistakes: number; hints: number; msg: { t: string; ok: boolean } | null; won: string | null; fail: (t: string) => void; info: (t: string) => void; clear: () => void; win: (t: string) => void; addHint: () => void; resetHints: () => void; shown: number }
/** 全ミニゲーム共通の状態：失敗の数、ヒントの数、いまのメッセージ、クリア */
export function useMini(): Mini {
  const [mistakes, setM] = useState(0), [hints, setH] = useState(0), [shown, setShown] = useState(0), [msg, setMsg] = useState<Mini['msg']>(null), [won, setWon] = useState<string | null>(null);
  return { mistakes, hints, msg, won, shown, fail: (t) => { setM((x) => x + 1); setMsg({ t, ok: false }); se('ng'); }, info: (t) => { setMsg({ t, ok: true }); }, clear: () => setMsg(null), win: (t) => { setMsg(null); setWon(t); se('clear'); }, addHint: () => { setH((x) => x + 1); setShown((x) => x + 1); se('hint'); }, resetHints: () => setShown(0) };
}
export function MiniFrame({ m, story, hint, onSolve, children }: { m: Mini; story: string; hint: string[]; onSolve: MiniProps['onSolve']; children: ReactNode }) {
  const end = useRef<HTMLDivElement>(null); const sent = useRef(false);
  useEffect(() => { if (m.won) { end.current?.scrollIntoView({ block: 'center' }); end.current?.querySelector('button')?.focus({ preventScroll: true }); } }, [m.won]);
  return <div className="game">
    <p className="mission"><T>{story}</T></p>
    {children}
    <div aria-live="polite">{m.msg && <p className="hint" style={m.msg.ok ? { borderColor: 'var(--emerald)', background: '#143a35' } : { borderColor: 'var(--danger)', background: '#3d1e34' }}>{m.msg.t}</p>}</div>
    {!m.won && hint.slice(0, m.shown).map((h, i) => <p key={i} className="hint">{h}</p>)}
    {!m.won && m.shown < hint.length && <div><Btn sm icon="hint" onClick={m.addHint}>ヒントを見る（あと{hint.length - m.shown}）</Btn></div>}
    {m.won && <div ref={end} className="panel stack" style={{ ['--bd' as string]: 'var(--emerald)' }}><p className="verdict ok"><Icon n="check" />できた！</p><p><T>{m.won}</T></p><Btn kind="main" wide onClick={() => { if (sent.current) return; sent.current = true; onSolve({ mistakes: m.mistakes, hints: m.hints }); }}>続ける</Btn></div>}
  </div>;
}
export const isArr = (v: string) => v.startsWith('{');
export function Val({ v }: { v: string }) { return isArr(v) ? <span className="arr">{v.slice(1, -1).split(', ').map((x, i) => <i key={i}>{x}</i>)}</span> : <b className="num">{v}</b>; }
/** 途中で画面を離れたら止まるタイマー */
export function useTicker(on: boolean, ms: number, f: () => void) { const r = useRef(f); r.current = f; useEffect(() => { if (!on) return; const t = setInterval(() => r.current(), ms); return () => clearInterval(t); }, [on, ms]); }
