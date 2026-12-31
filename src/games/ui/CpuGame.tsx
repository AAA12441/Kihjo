import { useState } from 'react';
import { CPU_LEVELS, cpuOk, execute, insText, type CpuState, type Ins } from '../logic/cpu';
import { se } from '../../audio/audio';
import { Btn, motionOff } from '../../ui/bits';
import { MiniFrame, useMini, useTicker, type MiniProps } from './mini';

const JP: Record<Ins['op'], string> = { LD: '運び込む', ADD: '足す', SUB: '引く', ST: '書き出す', SHL: '左シフト（2倍）', SHR: '右シフト（半分）' };
const PH = ['命令の取出し', '命令の解読', '実行'];
export default function CpuGame({ level, onSolve }: MiniProps) {
  const L = CPU_LEVELS[level], m = useMini(), [prog, setProg] = useState<Ins[]>([]), [r, setR] = useState(0), [run, setRun] = useState<{ st: CpuState[]; k: number } | null>(null), [play, setPlay] = useState(false);
  const total = run ? (run.st.length - 1) * 3 : 0, idx = run ? Math.min(run.st.length - 1, Math.floor(run.k / 3)) : 0, s = run ? run.st[idx] : { pc: 0, gr: [null, null], mem: L.mem, phase: '' } as CpuState, end = run && run.k >= total;
  const cells = Object.keys(L.mem), names = L.regs === 1 ? [0] : [0, 1];
  const finish = (x: CpuState[]) => { setPlay(false); const e = x.at(-1)!; if (e.err) m.fail(e.err); else if (cpuOk(L, prog)) m.win(level === 6 ? '先に両方をレジスタへ運んだので、どちらの値も消えませんでした。プログラムで値を入れ替えるときに、一時的な変数を使うのと同じ考え方です。' : level === 4 ? '左シフト2回で4倍、もう1回足して5倍。掛け算は、シフトと足し算の組み合わせで作れます。' : '主記憶からレジスタへ運び、演算して、書き戻す。CPUはこの繰り返しで動いています。'); else m.fail('最後まで動きましたが、棚の値が目標とちがいます。1つずつ進めて、どこでずれたかを見ましょう。'); };
  const step = () => { if (!run) return; const k = run.k + 1; setRun({ ...run, k }); if (k >= total) finish(run.st); };
  useTicker(play, motionOff() ? 120 : 330, step);
  const start = (auto: boolean) => { if (!prog.length) { m.fail('まだ命令がありません。下の命令カードを押して並べましょう。'); return; } m.clear(); const x = { st: execute(prog, L.mem), k: 0 }; setRun(x); setPlay(auto); };
  const add = (i: Ins) => { if (prog.length >= L.max) { m.info(`命令は${L.max}個までです。いらない命令を押して消しましょう。`); return; } se('tap'); setProg([...prog, i]); setRun(null); setPlay(false); m.clear(); };
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="panel stack"><div className="row wrap between"><div><p className="small muted">レジスタ（CPUの中の手もと）</p><div className="row">{names.map((i) => <div key={i} className="var">GR{i}　<b className="num">{s.gr[i] ?? '空'}</b></div>)}</div></div>
      <div><p className="small muted">主記憶（棚）</p><div className="row">{cells.map((c) => <div key={c} className="var" style={{ borderColor: run && s.mem[c] !== L.mem[c] ? 'var(--emerald)' : 'var(--line)' }}>{c}　<b className="num">{s.mem[c]}</b></div>)}</div></div></div>
      <p className="small">目標：{level === 6 ? '棚Aと棚Bの中身を入れ替える' : <>棚{L.goal.cell} ＝ {L.goal.expr}（この棚の値なら {L.goal.f(L.mem)}）</>}</p>
      {run && <p className="dot" role="status">{end ? '停止' : `プログラムカウンタ ${idx + 1}：${PH[run.k % 3]}`}</p>}</div>
    <ol className="prog" aria-label="プログラム">{prog.map((p, i) => <li key={i}><button type="button" className={`blk ${run && !end && idx === i ? 'run' : ''}`} style={{ ['--d' as string]: 0 }} aria-label={`${i + 1}番 ${insText(p)}。押すと消えます`} onClick={() => { setProg(prog.filter((_, k) => k !== i)); setRun(null); setPlay(false); }}><span className="muted num">{i + 1}</span>{insText(p)}<span className="small muted" style={{ marginLeft: 'auto' }}>{JP[p.op]}　消す</span></button></li>)}{prog.length < L.max && <li className="blk ins" style={{ ['--d' as string]: 0 }}>あと{L.max - prog.length}個入ります</li>}</ol>
    {L.regs === 2 && <div className="row"><span className="small">使うレジスタ</span>{names.map((i) => <button key={i} type="button" className="chip" aria-pressed={r === i} onClick={() => setR(i)}>GR{i}</button>)}</div>}
    <div className="palette">{L.ops.flatMap((op) => (op === 'SHL' || op === 'SHR' ? [{ op, r } as Ins] : cells.map((c) => ({ op, r, m: c }) as Ins))).map((i) => <button key={insText(i)} type="button" className="chip" disabled={!!m.won} onClick={() => add(i)}>{insText(i)}</button>)}</div>
    {!m.won && <div className="row wrap"><Btn kind="main" icon="play" className="grow" onClick={() => start(true)}>動かす</Btn><Btn onClick={() => { if (!run || end) start(false); else { setPlay(false); step(); } }}>1段階ずつ</Btn></div>}
  </MiniFrame>;
}
