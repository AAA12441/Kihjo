import { useMemo, useState } from 'react';
import { TRACE_LEVELS, buildTrace } from '../logic/trace';
import { show } from '../../engine/pseudo';
import { se } from '../../audio/audio';
import { Btn, motionOff } from '../../ui/bits';
import { Code } from '../../ui/Question';
import { MiniFrame, Val, useMini, useTicker, type MiniProps } from './mini';

export default function TraceGame({ level, onSolve }: MiniProps) {
  const L = TRACE_LEVELS[level], m = useMini(), { result, asks } = useMemo(() => buildTrace(L), [L]);
  const [k, setK] = useState(0), [a, setA] = useState(0), [play, setPlay] = useState(false), [bad, setBad] = useState<string[]>([]);
  const ask = asks[a], stop = ask ? ask.step - 1 : result.steps.length - 1, waiting = !!ask && k >= stop, s = result.steps[k];
  const step = () => { if (k >= stop) { setPlay(false); return; } setK(k + 1); if (k + 1 >= stop) setPlay(false); };
  useTicker(play, motionOff() ? 60 : 260, step);
  const choose = (o: string) => { if (o !== ask.answer) { setBad([...bad, o]); m.fail(`${o} ではありません。${ask.line + 1}行目の右側に、今の値を入れて計算してみましょう。`); return; } se('ok'); setBad([]); setK(ask.step); setA(a + 1); m.info(`そのとおり。${L.watch} は ${o} になりました。`); };
  const done = !ask && k >= result.steps.length - 1;
  return <MiniFrame m={m} story={`${L.story}（${L.call} を呼び出す）`} hint={L.hint} onSolve={onSolve}>
    <Code src={L.code} cur={waiting ? ask.line : s.line} />
    <div className="panel stack" style={{ gap: 8 }}><p className="small muted">変数のようす（手順 {k + 1}/{result.steps.length}）</p>{s.frames.map((f, i) => <div key={i} style={{ paddingLeft: i * 12, opacity: i === s.frames.length - 1 ? 1 : 0.65 }}>{s.frames.length > 1 && <span className="small muted">{f.fn === '大域' ? '大域' : `${i + (s.frames[0].fn === '大域' ? 0 : 1)}段目`}　</span>}<span className="vars" style={{ display: 'inline-flex' }}>{Object.entries(f.vars).map(([n, v]) => <span key={n} className="var" style={{ borderColor: n === L.watch ? 'var(--gold)' : 'var(--line)' }}>{n}　<Val v={show(v)} /></span>)}</span></div>)}</div>
    {waiting && !m.won && <div className="stack"><p className="dot">{ask.line + 1}行目を実行した直後、{s.frames.filter((f) => f.fn !== '大域').length > 1 ? `その段の ` : ''}{L.watch} はいくつ？（{a + 1}/{asks.length}）</p><div className="palette">{ask.options.map((o) => <button key={o} type="button" className="chip" style={{ minWidth: 64, fontSize: '1.05rem' }} disabled={bad.includes(o)} onClick={() => choose(o)}>{o}</button>)}</div></div>}
    {!waiting && !done && !m.won && <div className="row wrap"><Btn kind="main" icon="play" className="grow" disabled={play} onClick={() => { m.clear(); setPlay(true); }}>{ask ? '次の問いまで動かす' : '最後まで動かす'}</Btn><Btn onClick={() => { setPlay(false); step(); }}>1行進める</Btn></div>}
    {done && !m.won && <Btn kind="main" wide onClick={() => m.win(`戻り値は ${show(result.value)}。${L.win ?? (level === 7 ? '呼び出しを積み重ね、いちばん奥から順に答えが返ってきました。' : level === 5 ? 'となり同士を比べて交換する、バブルソートです。要素数nに対して、比較はおよそnの2乗に比例して増えます。' : '科目Bの問題も、このように表を書いて値を追えば解けます。')}`)}>結果を確かめる</Btn>}
  </MiniFrame>;
}
