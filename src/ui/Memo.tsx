import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MEMO_MAX, PAPER, eraseAt, isBlank, newPage, pointCount, type Ink, type MemoPage, type Stroke } from '../engine/memo';
import { act, useGame, useHold } from '../store/store';
import { se } from '../audio/audio';
import { Confirm, Icon } from './bits';

const INK = ['#17213f', '#b3263a', '#1f5fbf'], INK_NAME = ['黒', '赤', '青'], WIDTH = 5, ERASER = 22;
/** メモを開くボタン。どの画面にも1つ置く */
export function MemoButton({ className = 'iconbtn', style }: { className?: string; style?: React.CSSProperties }) {
  const open = useGame((s) => s.memoOpen);
  return <button type="button" className={`memobtn ${className}`} style={style} aria-label="手書きメモ" title="手書きメモ" aria-expanded={open} onClick={(e) => { e.stopPropagation(); se('tap'); useGame.setState({ memoOpen: !open }); }}><Icon n="memo" /></button>;
}
export function MemoLayer() { return <><MemoButton className="iconbtn memofab" />{useGame((s) => s.memoOpen) && <Panel />}</>; }

function draw(g: CanvasRenderingContext2D, s: Stroke, k: number, top: number) {
  const p = s.p; g.strokeStyle = g.fillStyle = INK[s.c]; g.lineWidth = Math.max(1.6, WIDTH * k); g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (p.length === 2) { g.arc(p[0] * k, (p[1] - top) * k, g.lineWidth * 0.7, 0, 7); g.fill(); return; }
  g.moveTo(p[0] * k, (p[1] - top) * k);
  for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i] * k, (p[i + 1] - top) * k, ((p[i] + p[i + 2]) / 2) * k, ((p[i + 1] + p[i + 3]) / 2 - top) * k);
  g.lineTo(p[p.length - 2] * k, (p[p.length - 1] - top) * k); g.stroke();
}
function Panel() {
  useHold();
  const memos = useGame((s) => s.save.memos), [i, setI] = useState(Math.max(0, memos.length - 1)), page = memos[i] ?? newPage(1), total = Math.max(1, memos.length);
  const [tool, setTool] = useState<Ink | 'erase'>(0), [big, setBig] = useState(false), [typing, setTyping] = useState(false), [drop, setDrop] = useState(false), [size, setSize] = useState({ w: 0, h: 0 }), [top, setTop] = useState(0);
  const [undo, setUndo] = useState<Stroke[][]>([]), [redo, setRedo] = useState<Stroke[][]>([]);
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), live = useRef<{ id: number; s: Stroke | null; from: Stroke[]; now: Stroke[] } | null>(null), pen = useRef(false);
  const k = size.w / PAPER.w, view = k ? size.h / k : PAPER.h, maxTop = Math.max(0, PAPER.h - view), y0 = Math.min(top, maxTop);
  const close = () => useGame.setState({ memoOpen: false });

  useLayoutEffect(() => { const e = box.current; if (!e) return; const f = () => setSize({ w: e.clientWidth, h: e.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, [typing]);
  const paint = (list: Stroke[]) => {
    const c = cv.current, g = c?.getContext('2d'); if (!c || !g || !k) return;
    const d = devicePixelRatio || 1, W = Math.round(size.w * d), H = Math.round(size.h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#f2f5fc'; g.fillRect(0, 0, size.w, size.h); g.strokeStyle = '#d3dcef'; g.lineWidth = 1; g.beginPath();
    for (let x = 50; x < PAPER.w; x += 50) { g.moveTo(x * k, 0); g.lineTo(x * k, size.h); }
    for (let y = 50; y < PAPER.h; y += 50) { g.moveTo(0, (y - y0) * k); g.lineTo(size.w, (y - y0) * k); }
    g.stroke(); list.forEach((s) => draw(g, s, k, y0));
  };
  useLayoutEffect(() => { paint(live.current?.now ?? page.s); });

  const edit = (f: (m: MemoPage) => MemoPage) => act().set((s) => { const l = s.memos.length ? s.memos : [newPage(1)]; return { ...s, memos: l.map((m, j) => (j === Math.min(i, l.length - 1) ? f(m) : m)) }; });
  const commit = (s: Stroke[], from = page.s) => { if (s === from) return; setUndo([...undo.slice(-49), from]); setRedo([]); edit((m) => ({ ...m, s })); };
  const step = (a: Stroke[][], setA: (x: Stroke[][]) => void, b: Stroke[][], setB: (x: Stroke[][]) => void) => { if (!a.length) return; se('tap'); setB([...b, page.s]); setA(a.slice(0, -1)); edit((m) => ({ ...m, s: a[a.length - 1] })); };
  const go = (n: number) => { se('tap'); setI(n); setTop(0); setUndo([]); setRedo([]); };
  const add = () => { act().set((s) => ({ ...s, memos: [...(s.memos.length ? s.memos : [newPage(1)]), newPage(Math.max(0, ...s.memos.map((m) => m.id)) + 1)] })); go(total); };
  const remove = () => { act().set((s) => ({ ...s, memos: s.memos.filter((_, j) => j !== i) })); go(Math.max(0, i - 1)); setDrop(false); act().say('このページを捨てました。'); };

  const at = (e: { clientX: number; clientY: number }): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [Math.round(Math.min(PAPER.w, Math.max(0, (e.clientX - r.left) / k))), Math.round(Math.min(PAPER.h, Math.max(0, (e.clientY - r.top) / k + y0)))]; };
  const down = (e: React.PointerEvent) => {
    if (live.current || e.button !== 0) return;
    // ペンを使っている人の手のひらで、線が入らないようにする
    if (e.pointerType === 'pen') pen.current = true; else if (e.pointerType === 'touch' && pen.current) return;
    if (tool !== 'erase' && pointCount(page.s) >= MEMO_MAX.points) { act().say('このページはいっぱいです。新しいページに書いてください。'); return; }
    e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = at(e);
    live.current = tool === 'erase' ? { id: e.pointerId, s: null, from: page.s, now: eraseAt(page.s, x, y, ERASER) } : (() => { const s: Stroke = { c: tool, p: [x, y] }; return { id: e.pointerId, s, from: page.s, now: [...page.s, s] }; })();
    paint(live.current.now);
  };
  const move = (e: React.PointerEvent) => {
    const l = live.current; if (!l || l.id !== e.pointerId) return; const ev = e.nativeEvent, pts = ev.getCoalescedEvents?.() ?? [];
    for (const q of pts.length ? pts : [ev]) { const [x, y] = at(q); if (!l.s) { l.now = eraseAt(l.now, x, y, ERASER); continue; } const p = l.s.p, n = p.length; if (n / 2 < MEMO_MAX.points && Math.hypot(x - p[n - 2], y - p[n - 1]) >= 4) p.push(x, y); }
    paint(l.now);
  };
  const up = (e: React.PointerEvent) => { const l = live.current; if (!l || l.id !== e.pointerId) return; live.current = null; commit(l.now, l.from); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.veil,.fx')) close(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  const B = (p: { n: string; label?: string; on?: boolean; off?: boolean; f: () => void }) => <button type="button" className="chip" aria-label={p.label} aria-pressed={p.on} disabled={p.off} onClick={p.f}>{p.n}</button>;
  return <><section className={`memo ${big ? 'big' : ''}`} aria-label="手書きメモ" onClick={(e) => e.stopPropagation()}>
    <div className="bar"><B n="前" label="前のページ" off={i === 0} f={() => go(i - 1)} /><span className="num" role="status" aria-label={`${total}ページ中${i + 1}ページ目`}>{i + 1}/{total}</span><B n="次" label="次のページ" off={i >= total - 1} f={() => go(i + 1)} /><B n="＋新規" label="新しいページ" off={total >= MEMO_MAX.pages} f={add} /><span className="grow" /><B n={big ? '縮める' : '広げる'} f={() => { se('tap'); setBig(!big); }} /><button type="button" className="iconbtn" aria-label="メモを閉じる" onClick={() => { se('tap'); close(); }}><Icon n="cross" /></button></div>
    <div className="bar" role="toolbar" aria-label="書く道具">{!typing && <>{INK_NAME.map((n, c) => <B key={n} n={n} label={`${n}のペン`} on={tool === c} f={() => { se('tap'); setTool(c as Ink); }} />)}<B n="消" label="消しゴム（触れた線を消す）" on={tool === 'erase'} f={() => { se('tap'); setTool('erase'); }} /><B n="戻す" label="1つ前に戻す" off={!undo.length} f={() => step(undo, setUndo, redo, setRedo)} /><B n="進む" label="戻した操作をやり直す" off={!redo.length} f={() => step(redo, setRedo, undo, setUndo)} /></>}<span className="grow" /><B n={typing ? '手書き' : '文字'} label={typing ? '手書きに戻る' : 'キーボードで文字を書く'} f={() => { se('tap'); setTyping(!typing); }} /><B n="捨てる" label="このページを捨てる" off={isBlank(page) && total === 1} f={() => { if (isBlank(page)) remove(); else setDrop(true); }} /></div>
    {typing ? <textarea className="paper" aria-label="文字のメモ" placeholder="ここに文字で書けます" maxLength={MEMO_MAX.text} value={page.t} onChange={(e) => { const t = e.target.value; edit((m) => ({ ...m, t })); }} />
      : <div className="paper" ref={box}><canvas ref={cv} role="img" aria-label={page.s.length ? `手書き ${page.s.length}本の線` : '何も書かれていない紙'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {!page.s.length && <p className="ghost">指・ペン・マウスで書けます。自動で保存されます。{page.t && '「文字」にも書き込みがあります。'}</p>}
        {maxTop > 1 && <div className="slide"><B n="上へ" label="紙の上のほうを見る" off={y0 <= 0} f={() => setTop(Math.max(0, y0 - view * 0.6))} /><B n="下へ" label="紙の下のほうを見る" off={y0 >= maxTop - 1} f={() => setTop(Math.min(maxTop, y0 + view * 0.6))} /></div>}</div>}
  </section>{drop && <div className="memo-ask"><Confirm title="このページを捨てますか？" body="書いた内容は元に戻せません。" yes="捨てる" onNo={() => setDrop(false)} onYes={remove} /></div>}</>;
}
