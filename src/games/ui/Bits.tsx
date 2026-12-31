import { useMemo, useState } from 'react';
import { BIT_LEVELS, applyTool, signed8, valueOf, weights, type BitGoal } from '../logic/bits';
import { int, rng } from '../../engine/util';
import { se } from '../../audio/audio';
import { Btn } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

const TOOL = { shl: '左へシフト', shr: '右へシフト', not: '反転', inc: '＋1', add: '＋50' } as Record<string, string>;
const hex = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');
/** 毎回ちがう早打ち問題 */
function random(seed: number): { title: string; goals: BitGoal[] } {
  const r = rng(seed); const u = int(r, 20, 250), h = int(r, 17, 254), n = int(r, 2, 100);
  const top = 2 ** Math.floor(Math.log2(u));
  return { title: '早打ち', goals: [
    { text: `${u} を作る`, target: u, mode: 'unsigned', start: 0, hint: [`${u}に入る、いちばん大きい重みは${top}です。残りは${u - top}です。`] },
    { text: `16進数 ${hex(h)} を作る`, target: h, mode: 'hex', start: 0, hint: [`左の4つで${h >> 4}、右の4つで${h & 15}を作ります。`] },
    { text: `−${n} を作る（2の補数）`, target: 256 - n, mode: 'signed', start: n, tools: ['not', 'inc'], hint: [`今の${n}を反転して、1を足します。`] },
  ] };
}
const fracText = (w: number) => (w >= 1 ? String(w) : `1/${1 / w}`);
export default function Bits({ level, seed, onSolve }: MiniProps) {
  const L = useMemo(() => (level === 0 ? random(seed) : BIT_LEVELS[level]), [level, seed]), m = useMini();
  const [i, setI] = useState(0), g = L.goals[i], [v, setV] = useState(g.start), [log, setLog] = useState<string[]>([]);
  const W = weights(g.mode), ok = v === g.target, last = i === L.goals.length - 1;
  const tool = (t: string) => {
    const n = applyTool(v, t, g.addend); se('toggle');
    if (t === 'add' || t === 'inc') { const a = signed8(v), s = a + (t === 'inc' ? 1 : g.addend!); if (s > 127) m.info(`${a}＋${t === 'inc' ? 1 : g.addend}＝${s} ですが、8ビットで表せるのは127までです。符号ビットが1になり、${signed8(n)}に化けました。これがオーバーフローです。`); }
    if (t === 'shl' && v & 128) m.info('左端の1が、枠の外へこぼれました。');
    setV(n); setLog((x) => [...x, TOOL[t]].slice(-6));
  };
  const next = () => { if (last) m.win(level === 7 ? '小数点の右は、1/2・1/4・1/8…と半分になっていきます。0.1のように、2進数では割り切れない小数もあります。' : g.mode === 'signed' ? '負の数は「反転して1を足す」。左端の重みが−128だと考えれば、足し算だけで値が読めます。' : g.mode === 'hex' ? '16進数の1文字は、2進数の4桁。4桁ずつ区切れば、計算なしで変換できます。' : '大きい重みから順に、入るかどうかを決めていく。これが10進数から2進数への変換です。'); else { const n = L.goals[i + 1]; setI(i + 1); setV(n.start); setLog([]); m.clear(); m.resetHints(); } };
  const sum = W.map((w, k) => (v & (128 >> k) ? w : null)).filter((x): x is number => x !== null);
  return <MiniFrame m={m} story={`${i + 1}つ目の扉（全${L.goals.length}）：${g.text}`} hint={g.hint} onSolve={onSolve}>
    <div className="bits" role="group" aria-label="ビットスイッチ">{W.map((w, k) => {
      const bit = 128 >> k, on = !!(v & bit), dis = !!m.won || ok || g.only === 'tools' || !!((g.locked ?? 0) & bit);
      return <button key={k} type="button" className="bit" aria-pressed={on} disabled={dis} aria-label={`重み${g.mode === 'frac' ? fracText(w) : w}のスイッチ`} onClick={() => { se('toggle'); setV(v ^ bit); m.clear(); }} style={{ marginRight: k === 3 && g.mode !== 'unsigned' && g.mode !== 'signed' ? 6 : 0 }}><span className="w num">{g.mode === 'hex' ? w / (k < 4 ? 16 : 1) : g.mode === 'frac' ? fracText(w) : w}</span><span className="sw num">{on ? 1 : 0}</span></button>;
    })}</div>
    {g.mode === 'frac' && <p className="small muted center">左4つが整数部、右4つが小数部です。</p>}
    {g.tools && <div className="row wrap">{g.tools.map((t) => <Btn key={t} sm disabled={ok || !!m.won} onClick={() => tool(t)}>{TOOL[t]}</Btn>)}{g.only && <Btn sm kind="ghost" disabled={ok} onClick={() => { setV(g.start); setLog([]); m.clear(); }}>最初の値に戻す</Btn>}</div>}
    <div className="panel stack tight">
      <p className="small muted">{sum.length ? sum.map((x, n) => (n ? (x < 0 ? ` − ${-x}` : ` ＋ ${x}`) : String(x).replace('-', '−'))).join('') : 'すべて0'}</p>
      <p className="readout num">{g.mode === 'hex' ? <>{hex(v)}<span className="small muted">（16進数）＝ {v}</span></> : <>{String(valueOf(v, g.mode)).replace('-', '−')}{g.mode === 'signed' && <span className="small muted">　符号なしなら {v}</span>}{g.mode === 'unsigned' && <span className="small muted">　16進数なら {hex(v)}</span>}</>}</p>
      {log.length > 0 && <p className="small muted">操作：{log.join(' → ')}</p>}
    </div>
    {ok && !m.won && <div className="row wrap" role="status"><p className="verdict ok grow">ぴったり！</p><Btn kind="main" onClick={next}>{last ? '扉を開ける' : '次の扉へ'}</Btn></div>}
  </MiniFrame>;
}
