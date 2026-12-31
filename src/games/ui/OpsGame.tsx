import { useState } from 'react';
import { AV_LEVELS, CATS, TICKETS, avCost, avail, type Cat } from '../logic/ops';
import { se } from '../../audio/audio';
import { Btn } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

export default function OpsGame(p: MiniProps) { return p.level % 2 ? <Desk {...p} /> : <Avail {...p} />; }
function Desk({ level, onSolve }: MiniProps) {
  const L = TICKETS[level], m = useMini(), [i, setI] = useState(0), [ph, setPh] = useState(0), t = L[i], withPr = level === 3;
  const cat = (c: Cat) => { if (c !== t.cat) { m.fail(`${CATS.find((x) => x.id === c)!.name}は「${CATS.find((x) => x.id === c)!.note}」仕事です。この依頼とは、ねらいがちがいます。`); return; } se('ok'); if (withPr) { setPh(1); m.info('正しい担当です。次は、影響と緊急度から優先度を決めましょう。'); } else { setPh(2); m.info(t.why); } };
  const pr = (n: number) => { if (n !== t.pr) { m.fail(n < t.pr ? 'もっと急ぐものが、ほかにあります。影響を受ける人数と、期限を見ましょう。' : '影響を受ける人数と、急ぐ度合いを見直しましょう。後回しにはできません。'); return; } se('ok'); setPh(2); m.info(t.why); };
  const next = () => { if (i === L.length - 1) m.win('インシデント管理は「早く戻す」、問題管理は「原因をなくす」。同じ障害でも、ねらいがちがいます。優先度は、影響の大きさと緊急度で決めます。'); else { setI(i + 1); setPh(0); m.clear(); } };
  return <MiniFrame m={m} story={`市民から届いた依頼を、正しい担当へ渡す（${i + 1}/${L.length}）。`} hint={['「使えない」ならインシデント、「原因を調べて」なら問題です。', '環境を変えるなら変更管理、手順の決まった頼みごとならサービス要求です。']} onSolve={onSolve}>
    <div className="panel area"><p style={{ fontSize: '1.08rem' }}>{t.t}</p><p className="small muted">{t.scale}</p></div>
    {ph === 0 && <div className="stack tight">{CATS.map((c) => <button key={c.id} type="button" className="chip" style={{ textAlign: 'left' }} onClick={() => cat(c.id)}>{c.name}<br /><span className="small" style={{ fontFamily: 'var(--read)' }}>{c.note}</span></button>)}</div>}
    {ph === 1 && <div className="row wrap">{[1, 2, 3].map((n) => <Btn key={n} className="grow" onClick={() => pr(n)}>優先度{'高中低'[n - 1]}</Btn>)}</div>}
    {ph === 2 && !m.won && <Btn kind="main" wide onClick={next}>{i === L.length - 1 ? '当直を終える' : '次の依頼'}</Btn>}
  </MiniFrame>;
}
function Avail({ level, onSolve }: MiniProps) {
  const L = AV_LEVELS[level], m = useMini(), [n, setN] = useState(L.parts.map(() => 1)), a = avail(L, n), c = avCost(L, n), pc = (x: number) => `${(Math.floor(x * 1e6 + 1e-6) / 1e4).toFixed(2)}%`, down = (1 - a) * 8760;
  const go = () => { if (c > L.budget) m.fail(`費用${c}は、予算${L.budget}を超えています。効きめの小さい予備を減らしましょう。`); else if (a < L.goal) m.fail(`稼働率は${pc(a)}。目標まで、あと少しです。いちばん弱い段を見つけましょう。`); else m.win(`稼働率${pc(a)}、費用${c}で達成。直列は掛け算、並列は「全部が止まる確率」を1から引きます。弱い段に予備を置くのが、いちばん効きます。`); };
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="stack">{L.parts.map((p, i) => <div key={p.name} className="panel stack" style={{ gap: 8 }}><div className="row between"><span className="dot">{p.name}</span><span className="row" style={{ gap: 2 }}><Btn sm aria-label={`${p.name}を減らす`} disabled={n[i] <= 1 || !!m.won} onClick={() => { setN(n.map((x, k) => (k === i ? x - 1 : x))); m.clear(); }}>−</Btn><b style={{ minWidth: '2.4em', textAlign: 'center' }}>{n[i]}台</b><Btn sm aria-label={`${p.name}を増やす`} disabled={n[i] >= 3 || !!m.won} onClick={() => { setN(n.map((x, k) => (k === i ? x + 1 : x))); m.clear(); }}>＋</Btn></span></div><div className="row" style={{ gap: 4 }}>{Array.from({ length: n[i] }, (_, k) => <span key={k} className="tag a">{p.a}</span>)}</div><p className="small muted num">1台の稼働率{p.a}・費用{p.cost}　この段：{n[i] === 1 ? p.a : `1−${(1 - p.a).toFixed(2)}${n[i] === 2 ? '²' : '³'}`}＝{pc(1 - (1 - p.a) ** n[i])}</p></div>)}</div>
    <div className="panel area"><p className="readout num">{pc(a)}</p><p className="small num">目標 {pc(L.goal)}　費用 {c}/{L.budget}　1年で止まる時間 約{down < 1 ? `${Math.round(down * 60)}分` : `${down.toFixed(1)}時間`}</p></div>
    {!m.won && <Btn kind="main" wide onClick={go}>この構成で動かす</Btn>}
  </MiniFrame>;
}
