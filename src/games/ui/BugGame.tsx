import { useState } from 'react';
import { BUG_LEVELS, found } from '../logic/bughunt';
import { se } from '../../audio/audio';
import { Btn } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

export default function BugGame({ level, onSolve }: MiniProps) {
  const L = BUG_LEVELS[level], m = useMini(), [v, setV] = useState<string[]>(L.inputs.map((x) => String(x.quick[0]))), [log, setLog] = useState<{ a: number[]; f: number[] }[]>([]);
  const all = new Set(log.flatMap((l) => l.f)), left = L.max - log.length;
  const go = () => {
    const a = v.map(Number); if (v.some((x) => x.trim() === '') || a.some((x, i) => !Number.isInteger(x) || x < L.inputs[i].min || x > L.inputs[i].max)) { m.info(`${L.inputs.map((x) => `${x.name}は${x.min}〜${x.max}の整数`).join('、')}で入力してください。`); return; }
    const f = found(L, a), n = [...log, { a, f }]; setLog(n); se(f.some((x) => !all.has(x)) ? 'hit' : 'tap'); const s = new Set(n.flatMap((l) => l.f));
    if (s.size === L.bugs.length) m.win(`${n.length}回の入力で、${L.bugs.length}種類の不良をすべて見つけました。${level === 3 ? 'どちらか一方の条件だけを満たす入力が、判定の誤りをあぶり出します。' : level === 5 ? '規則ごとに、その規則だけが効く値を選ぶ。入力をグループに分けて代表を試す、同値分割の考え方です。' : '誤りは境目に集まります。境目の両側を試すのが、境界値分析です。'}`);
    else if (n.length >= L.max) m.fail('検品の回数を使い切りました。見つかっていない不良があります。最初からやり直しましょう。');
    else if (!f.length) m.info('どの品も、正しい結果と同じでした。この値では不良を見分けられません。'); else m.clear();
  };
  return <MiniFrame m={m} story={`見た目が同じ${L.bugs.length}つの不良品が混ざっている。仕様と結果がちがう入力を探し、${L.max}回以内にすべて見つけよう。`} hint={L.hint} onSolve={onSolve}>
    <div className="panel"><h3>仕様</h3><ul>{L.spec.map((s) => <li key={s}>・{s}</li>)}</ul></div>
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 8 }}>{L.bugs.map((b, i) => <li key={i} className="mission" style={{ borderColor: all.has(i) ? 'var(--emerald)' : 'var(--line)' }}>{all.has(i) ? <><b>{b.name}</b><br /><span className="small">{b.why}</span></> : <><b>品{i + 1}</b><br /><span className="small muted">まだ見分けがつかない</span></>}</li>)}</ul>
    {L.inputs.map((x, i) => <div key={x.name} className="stack tight"><span className="small">{x.name}</span>{x.bool ? <div className="row">{x.bool.map((n, k) => <button key={n} type="button" className="chip" aria-pressed={v[i] === String(k)} onClick={() => setV(v.map((o, j) => (j === i ? String(k) : o)))}>{n}</button>)}</div> : <div className="row"><Btn sm aria-label={`${x.name}を1減らす`} onClick={() => setV(v.map((o, j) => (j === i ? String((Number(o) || 0) - 1) : o)))}>−</Btn><input type="number" inputMode="numeric" aria-label={x.name} value={v[i]} onChange={(e) => setV(v.map((o, j) => (j === i ? e.target.value : o)))} style={{ textAlign: 'center' }} /><Btn sm aria-label={`${x.name}を1増やす`} onClick={() => setV(v.map((o, j) => (j === i ? String((Number(o) || 0) + 1) : o)))}>＋</Btn></div>}</div>)}
    {!m.won && (left > 0 ? <Btn kind="main" wide onClick={go}>検品する（あと{left}回）</Btn> : <Btn wide onClick={() => { setLog([]); m.clear(); }}>最初からやり直す</Btn>)}
    {log.length > 0 && <table className="tbl"><thead><tr><th>入力</th><th>正しい結果</th><th>見つけた不良</th></tr></thead><tbody>{log.map((l, i) => <tr key={i}><td>{l.a.map((x, k) => (L.inputs[k].bool ? L.inputs[k].bool![x] : `${x}${L.inputs[k].unit ?? ''}`)).join('・')}</td><td>{L.ok(...l.a)}</td><td>{l.f.length ? `${l.f.length}種類` : 'なし'}</td></tr>)}</tbody></table>}
  </MiniFrame>;
}
