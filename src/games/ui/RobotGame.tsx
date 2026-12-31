import { useState } from 'react';
import { ROBOT_LEVELS, cost, depthOf, mk, simulate, type Block, type Op, type RResult } from '../logic/robot';
import { se } from '../../audio/audio';
import { Btn, Icon, Sprite, motionOff } from '../../ui/bits';
import { MiniFrame, useMini, useTicker, type MiniProps } from './mini';

const NAME: Record<Op, string> = { fwd: '前へ進む', left: '左を向く', right: '右を向く', loop: 'くり返す', while: '前が空いている間くり返す', if: 'もし前が空いていれば', else: 'そうでなければ', end: 'ここまで', call: '関数Fを呼ぶ', pick: '拾う' };
const box = (o: Op) => o === 'loop' || o === 'while' || o === 'if';
export default function RobotGame({ level, onSolve }: MiniProps) {
  const L = ROBOT_LEVELS[level], m = useMini(), [main, setMain] = useState<Block[]>([]), [fn, setFn] = useState<Block[]>([]), [tab, setTab] = useState<'main' | 'fn'>('main'), [cur, setCur] = useState(-1), [res, setRes] = useState<RResult | null>(null), [k, setK] = useState(0), [play, setPlay] = useState(false);
  const p = tab === 'main' ? main : fn, setP = tab === 'main' ? setMain : setFn, lim = tab === 'main' ? L.max : L.fn!, dep = depthOf(p), st = res?.steps[k] ?? simulate(L, []).steps[0];
  const edit = (n: Block[], c: number) => { setP(n); setCur(c); setRes(null); setPlay(false); m.clear(); };
  const add = (op: Op) => { if (cost(p) >= lim) { m.info(`使える命令は${lim}個までです。くり返しで、まとめられないか考えてみましょう。`); return; } se('tap'); const ins = op === 'if' ? [mk('if'), mk('else'), mk('end')] : box(op) ? [mk(op, op === 'loop' ? 3 : undefined), mk('end')] : [mk(op)]; edit([...p.slice(0, cur + 1), ...ins, ...p.slice(cur + 1)], cur + 1); };
  const del = (i: number) => { const b = p[i], kill = new Set([i]); if (box(b.op)) { let d = 0; for (let j = i + 1; j < p.length; j++) { if (box(p[j].op)) d++; else if (p[j].op === 'end') { if (!d) { kill.add(j); break; } d--; } else if (p[j].op === 'else' && !d) kill.add(j); } } edit(p.filter((_, j) => !kill.has(j)), i - 1); };
  const fin = (r: RResult) => { setPlay(false); if (r.ok) m.win(level === 8 ? '自分自身を呼び出すことで、廊下の長さが分からなくても進めました。「続ける条件」と「終わる条件」の両方があるのが、正しい再帰です。' : level === 1 ? '命令は、書いた順に1つずつ実行されます。これが「順次」です。' : level === 5 ? '条件によって動きを変える「選択」と、「反復」の組み合わせです。' : '同じ動きのかたまりを見つけて、「反復」でまとめました。短いだけでなく、直しやすくなります。'); else m.fail(r.msg); };
  const step = () => { if (!res) return; const n = k + 1; if (n >= res.steps.length) { fin(res); return; } setK(n); if (n === res.steps.length - 1) fin(res); };
  useTicker(play, motionOff() ? 90 : Math.max(120, 330 - (res?.steps.length ?? 0) * 3), step);
  const start = (auto: boolean) => { if (!main.length) { m.fail('まだ命令がありません。下の命令を押して並べましょう。'); return; } const r = simulate(L, main, fn); m.clear(); setRes(r); setK(0); setPlay(auto); if (r.steps.length < 2) fin(r); };
  const sel = p[cur], cols = L.map[0].length, rowsN = L.map.length, size = Math.min(56, Math.floor(330 / cols));
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="board" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, ${size}px))` }} role="img" aria-label={`盤面。ロボットは左から${st.x + 1}、上から${st.y + 1}のマス。向きは${'上右下左'[st.dir]}`}>
      {Array.from({ length: rowsN * cols }, (_, i) => { const x = i % cols, y = Math.floor(i / cols), c = L.map[y][x], here = st.x === x && st.y === y; return <div key={i} className={`cell ${c === '#' ? 'wall' : ''}`}>{here ? <><Sprite id="bot_pico" /><svg viewBox="0 0 10 10" style={{ position: 'absolute', width: '100%', height: '100%', transform: `rotate(${st.dir * 90}deg)` }} aria-hidden="true"><path d="M5 0L7.4 2.6H2.6z" fill="#ffe27a" /></svg></> : c === 'G' ? <span style={{ color: 'var(--gold)', display: 'contents' }}><Icon n="flag" /></span> : null}</div>; })}
    </div>
    {res && <div className="vars" role="status"><span className="var">手順 {k}/{res.steps.length - 1}</span>{st.vars.map((v, i) => <span key={i} className="var">{v.k} {v.v}</span>)}{st.stack > 0 && <span className="var">呼び出しの深さ {st.stack}</span>}{st.msg && <span className="var">{st.msg}</span>}</div>}
    {L.fn && <div className="tabs" role="tablist" aria-label="プログラム">{(['main', 'fn'] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setCur((t === 'main' ? main : fn).length - 1); }}>{t === 'main' ? 'メイン' : '関数F'}</button>)}</div>}
    <div><p className="small muted" style={{ marginBottom: 6 }}>{L.fn && tab === 'fn' ? '関数Fの中身' : 'プログラム'}　{cost(p)}/{lim}個</p>
      <div className="prog">{cur === -1 && <div className="blk ins on" style={{ ['--d' as string]: 0 }}>ここに入る</div>}{p.map((b, i) => <div key={b.id} style={{ display: 'contents' }}><button type="button" className={`blk ${box(b.op) || b.op === 'end' || b.op === 'else' ? 'ctl' : ''} ${res && st.pc === b.id ? 'run' : ''}`} style={{ ['--d' as string]: dep[i], opacity: b.op === 'end' ? 0.7 : 1 }} aria-pressed={cur === i} onClick={() => setCur(i)}>{NAME[b.op]}{b.op === 'loop' && `：${b.n}回`}</button>{cur === i && <div className="blk ins on" style={{ ['--d' as string]: dep[i] + (box(b.op) || b.op === 'else' ? 1 : 0) }}>ここに入る</div>}</div>)}{cur !== -1 && <button type="button" className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => setCur(-1)}>先頭に入れる</button>}</div></div>
    {!m.won && <div className="row wrap" style={{ gap: 6 }}>{sel?.op === 'loop' && <><Btn sm aria-label="回数を減らす" disabled={sel.n! <= 2} onClick={() => edit(p.map((b, i) => (i === cur ? { ...b, n: b.n! - 1 } : b)), cur)}>−</Btn><span className="dot">{sel.n}回</span><Btn sm aria-label="回数を増やす" disabled={sel.n! >= 9} onClick={() => edit(p.map((b, i) => (i === cur ? { ...b, n: b.n! + 1 } : b)), cur)}>＋</Btn></>}{sel && sel.op !== 'end' && sel.op !== 'else' && <Btn sm onClick={() => del(cur)}>「{NAME[sel.op]}」を消す</Btn>}{p.length > 0 && <Btn sm kind="ghost" onClick={() => edit([], -1)}>全部消す</Btn>}</div>}
    <div className="palette" role="group" aria-label="命令">{L.ops.map((o) => <button key={o} type="button" className="chip" disabled={!!m.won} onClick={() => add(o)}>{NAME[o]}</button>)}</div>
    {!m.won && <div className="row wrap"><Btn kind="main" icon="play" className="grow" onClick={() => start(true)}>動かす</Btn><Btn onClick={() => { if (!res || k >= res.steps.length - 1) start(false); else { setPlay(false); step(); } }}>1歩ずつ</Btn></div>}
  </MiniFrame>;
}
