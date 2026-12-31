import { useMemo, useState } from 'react';
import { CACHE_LEVELS, victim, type CacheLevel, type Slot } from '../logic/cache';
import { int, rng } from '../../engine/util';
import { se } from '../../audio/audio';
import { Btn } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

function random(seed: number): CacheLevel { const r = rng(seed), policy = r() < 0.5 ? 'FIFO' : 'LRU', seq = [1, 2, 3]; while (seq.length < 10) { const n = int(r, 1, 5); if (n !== seq.at(-1)) seq.push(n); } return { ...CACHE_LEVELS[policy === 'FIFO' ? 2 : 5], seq, policy }; }
export default function CacheGame({ level, seed, onSolve }: MiniProps) {
  const L = useMemo(() => (level === 0 ? random(seed) : CACHE_LEVELS[level]), [level, seed]), m = useMini(), [t, setT] = useState(0), [s, setS] = useState<Slot[]>([]), [hist, setHist] = useState<('H' | 'F')[]>([]);
  const p = L.seq[t], hit = s.findIndex((x) => x.page === p), full = s.length === L.frames, needPick = t < L.seq.length && hit < 0 && full;
  const advance = (ns: Slot[], h: 'H' | 'F') => { setS(ns); const hh = [...hist, h]; setHist(hh); setT(t + 1); if (t + 1 >= L.seq.length) { const f = hh.filter((x) => x === 'F').length; m.win(`${L.seq.length}回の要求のうち、ページフォールトは${f}回でした。${L.policy === 'FIFO' ? 'FIFOは「入った順」だけを見るので、直前に使ったものでも追い出します。' : 'LRUは「最後に使ってからの長さ」を見ます。最近使ったものはまた使う、という傾向を生かしています。'}`); } };
  const pick = (i: number) => { const v = victim(L.policy, s); if (i !== v) { m.fail(L.policy === 'FIFO' ? `箱${s[i].page}は${s[i].inAt + 1}番目に入りました。もっと先に入った箱があります。` : `箱${s[i].page}は${s[i].usedAt + 1}回目の要求で使いました。もっと長く使っていない箱があります。`); return; } se('hit'); m.info(`箱${s[i].page}を外へ出し、箱${p}を入れました。`); advance(s.map((x, k) => (k === i ? { page: p, inAt: t, usedAt: t } : x)), 'F'); };
  const go = () => { se('tap'); if (hit >= 0) { m.info(`箱${p}は棚にありました。ヒットです。${L.policy === 'LRU' ? '「最後に使った時刻」が新しくなります。' : '入った順は変わりません。'}`); advance(s.map((x, k) => (k === hit ? { ...x, usedAt: t } : x)), 'H'); } else { m.info(`箱${p}は棚にないので、空いた場所に入れました。`); advance([...s, { page: p, inAt: t, usedAt: t }], 'F'); } };
  return <MiniFrame m={m} story={`${L.title}：${L.story}`} hint={L.hint} onSolve={onSolve}>
    <div className="scroll"><div className="row" style={{ gap: 4 }} aria-label="要求の列">{L.seq.map((x, i) => <div key={i} className="center" style={{ minWidth: 34, padding: '4px 0', background: i === t ? 'var(--gold)' : i < t ? '#0a1128' : 'var(--raise)', color: i === t ? '#221700' : undefined }}><b className="dot">{x}</b><br /><span className="small">{hist[i] === 'H' ? '有' : hist[i] === 'F' ? '無' : '・'}</span></div>)}</div></div>
    <p className="dot">{t < L.seq.length ? `${t + 1}回目の要求：箱${p}がほしい` : 'すべての要求が終わりました'}</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>{Array.from({ length: L.frames }, (_, i) => { const x = s[i]; return <button key={i} type="button" className="panel" style={{ border: 0, margin: 3, padding: '12px 6px', minHeight: 124, ['--bd' as string]: needPick ? 'var(--gold)' : 'var(--line)' }} disabled={!needPick || !!m.won} onClick={() => pick(i)} aria-label={x ? `箱${x.page}を追い出す` : '空き'}>{x ? <><b className="readout">{x.page}</b><br /><span className="small muted">入った：{x.inAt + 1}回目<br />使った：{x.usedAt + 1}回目</span></> : <span className="muted">空き</span>}</button>; })}</div>
    {needPick && !m.won && <p className="hint">棚がいっぱいで、箱{p}はありません。どの箱を外へ出しますか？</p>}
    {!needPick && !m.won && <Btn kind="main" wide onClick={go}>{hit >= 0 ? '棚から取り出す' : '棚に入れる'}</Btn>}
  </MiniFrame>;
}
