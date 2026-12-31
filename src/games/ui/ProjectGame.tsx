import { useState } from 'react';
import { CP_LEVELS, PJ_LEVELS, cpm, pjAuto, pjDone, pjStart, pjStep, ready, type PjState } from '../logic/project';
import { se } from '../../audio/audio';
import { Btn, Meter } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

export default function ProjectGame(p: MiniProps) { return p.level % 2 ? <Path {...p} /> : <Run {...p} />; }
function Path({ level, onSolve }: MiniProps) {
  const L = CP_LEVELS[level], c = cpm(L.tasks), m = useMini(), [on, setOn] = useState<string[]>([]);
  const cols: string[][] = []; const depth = (id: string): number => { const t = L.tasks.find((x) => x.id === id)!; return t.pre.length ? 1 + Math.max(...t.pre.map(depth)) : 0; }; L.tasks.forEach((t) => (cols[depth(t.id)] ??= []).push(t.id));
  const nx = Math.max(...cols.map((x) => x.length)), W = Math.max(330, cols.length * 86), H = nx * 78 + 20, cw = W / cols.length, at = (id: string) => { const k = depth(id), l = cols[k], j = l.indexOf(id); return [k * cw + cw / 2, ((j + 0.5) / l.length) * H]; };
  const sum = L.tasks.filter((t) => on.includes(t.id)).reduce((n, t) => n + t.days, 0);
  const check = () => { if (on.length === c.critical.length && c.critical.every((x) => on.includes(x))) m.win(`クリティカルパスは ${c.critical.join('→')}、全体で${c.total}日。この道の作業が1日遅れると、完成も1日遅れます。ほかの作業には余裕があります。`); else { const extra = on.find((x) => !c.critical.includes(x)); m.fail(extra ? `作業${extra}には、${c.slack[extra]}日の余裕があります。遅れても、すぐには全体に響きません。` : '選び足りません。始めから終わりまで、とぎれずにつながる道を選びましょう。'); } };
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="scroll" style={{ background: '#0a1128' }}><svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: Math.min(W, 460), maxHeight: 340 }} role="group" aria-label="工程図">
      <defs><marker id="ah" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6z" fill="#8fa6dd" /></marker></defs>
      {L.tasks.flatMap((t) => t.pre.map((p) => { const [x1, y1] = at(p), [x2, y2] = at(t.id), cr = on.includes(p) && on.includes(t.id); return <line key={p + t.id} x1={x1 + 33} y1={y1} x2={x2 - 34} y2={y2} stroke={cr ? '#ffe27a' : '#6f8ccf'} strokeWidth={cr ? 4 : 2} markerEnd="url(#ah)" />; }))}
      {L.tasks.map((t) => { const [x, y] = at(t.id), s = on.includes(t.id), f = () => { if (m.won) return; se('toggle'); setOn(s ? on.filter((q) => q !== t.id) : [...on, t.id]); m.clear(); }; return <g key={t.id} role="button" tabIndex={0} aria-pressed={s} aria-label={`作業${t.id} ${t.name} ${t.days}日`} style={{ cursor: 'pointer' }} onClick={f} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }}><rect x={x - 33} y={y - 30} width="66" height="60" fill={s ? '#ffe27a' : '#1f3167'} stroke={s ? '#fff' : '#5a6aa5'} strokeWidth="3" /><text x={x} y={y - 13} textAnchor="middle" fontSize="13" fill={s ? '#221700' : '#a9bae0'}>{t.id}</text><text x={x} y={y + 4} textAnchor="middle" fontSize={t.name.length > 4 ? 10 : 12} fill={s ? '#221700' : '#e8eefc'}>{t.name}</text><text x={x} y={y + 21} textAnchor="middle" fontSize="14" fill={s ? '#221700' : '#fff'}>{t.days}日</text></g>; })}
    </svg></div>
    <p className="dot">選んだ作業の合計：{sum}日</p>
    {m.won && <div className="scroll"><div className="gantt" style={{ ['--n' as string]: c.total }}>{L.tasks.map((t) => <div key={t.id} className="g"><span>{t.id} {t.name}</span><div className="t"><b className={c.critical.includes(t.id) ? 'crit' : ''} style={{ left: `${(c.es[t.id] / c.total) * 100}%`, width: `${(t.days / c.total) * 100}%` }} /></div></div>)}<p className="small muted">黄色がクリティカルパス、水色は余裕のある作業です。</p></div></div>}
    {!m.won && <Btn kind="main" wide disabled={!on.length} onClick={check}>この道が最長</Btn>}
  </MiniFrame>;
}
function Run({ level, onSolve }: MiniProps) {
  const L = PJ_LEVELS[level], m = useMini(), [s, setS] = useState<PjState>(() => pjStart(L)), [as, setAs] = useState<Record<string, number>>({}), [hire, setHire] = useState(0), [ev, setEv] = useState<number | null>(null), [note, setNote] = useState(''), [over, setOver] = useState(false);
  const ppl = s.people + hire, used = Object.values(as).reduce((a, b) => a + b, 0), rd = ready(L, s).map((t) => t.id), quota = (id: string) => as[id] ?? 0;
  const evt = ev !== null ? L.events[ev] : null;
  const end = (n: PjState, done: boolean) => {
    const late = !done || n.week - 1 > L.weeks, cost = n.cost > L.budget, q = n.qual < L.quality;
    if (!late && !cost && !q) m.win(`${n.week - 1}週で完成。費用${n.cost}（予算${L.budget}）、品質${n.qual}（目標${L.quality}）。納期・コスト・品質は引っ張り合います。どれか1つだけを見ていると、残りが崩れます。`);
    else { setOver(true); m.fail(`${late ? `納期の${L.weeks}週に間に合いませんでした。` : ''}${cost ? `費用が${n.cost}で、予算${L.budget}を超えました。` : ''}${q ? `品質が${n.qual}で、目標${L.quality}に届きません。` : ''}どこで変えられたかを考えて、もう一度やってみましょう。`); }
  };
  const go = () => { const n = pjStep(L, s, as, hire); setHire(0); setAs({}); setNote(''); setS(n); se('tap'); m.clear(); if (pjDone(n)) { end(n, true); return; } if (n.week > L.weeks) { end(n, false); return; } const e = L.events.findIndex((x) => x.week === n.week); if (e >= 0) setEv(e); };
  const choose = (c: (typeof L.events)[number]['choices'][number]) => { const left = { ...s.left }; if (c.add) { const t = level === 2 ? 'D' : left.B > 0 ? 'B' : 'D'; left[t] += c.add; } setS({ ...s, cost: s.cost + (c.cost ?? 0), qual: Math.min(100, s.qual + (c.qual ?? 0)), left }); setNote(c.note); setEv(null); };
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="panel stack" style={{ gap: 8 }}><div className="row wrap between"><span className="dot">第{Math.min(s.week, L.weeks)}週（全{L.weeks}週）</span><span className="small num">費用 {s.cost}/{L.budget}　品質 {s.qual}（目標{L.quality}）</span></div><Meter v={s.week - 1} max={L.weeks} label="経過した週" seg /></div>
    {evt && <div className="hint stack"><p><b>できごと：</b>{evt.text}</p>{evt.choices.map((c) => <Btn key={c.t} wide onClick={() => choose(c)}>{c.t}</Btn>)}</div>}
    {note && <p className="hint">{note}</p>}
    {L.tasks.map((t) => { const l = s.left[t.id], ok = rd.includes(t.id), done = l <= 0; return <div key={t.id} className="stack tight" style={{ opacity: ok || done ? 1 : 0.6 }}><div className="row between"><span className="dot">{t.name}<span className="small muted">　{done ? '完了' : ok ? `残り${l}人週` : `待ち：${t.pre.filter((p) => s.left[p] > 0).map((p) => L.tasks.find((x) => x.id === p)!.name).join('・')}`}</span></span>{ok && !evt && !m.won && !over && <span className="row" style={{ gap: 2 }}><Btn sm aria-label={`${t.name}の人を減らす`} disabled={!quota(t.id)} onClick={() => setAs({ ...as, [t.id]: quota(t.id) - 1 })}>−</Btn><b className="num" style={{ minWidth: '2.6em', textAlign: 'center' }}>{quota(t.id)}人</b><Btn sm aria-label={`${t.name}の人を増やす`} disabled={used >= ppl || quota(t.id) >= t.cap} onClick={() => setAs({ ...as, [t.id]: quota(t.id) + 1 })}>＋</Btn></span>}</div><Meter v={t.work - l} max={t.work} color={done ? 'var(--emerald)' : 'var(--cyan)'} label={`${t.name}の進み`} /></div>; })}
    {!evt && !m.won && !over && <><div className="row wrap between"><span className="small">手の空いている人：{ppl - used}人（全{ppl}人・1人あたり週{L.wage}）</span><span className="row" style={{ gap: 4 }}><Btn sm disabled={ppl >= L.maxPeople} onClick={() => setHire(hire + 1)}>人を増やす</Btn>{hire > 0 && <Btn sm kind="ghost" onClick={() => { setHire(0); setAs({}); }}>取り消す</Btn>}</span></div>
      <div className="row wrap"><Btn onClick={() => setAs(pjAuto(L, s, ppl))}>おまかせで割り当て</Btn><Btn kind="main" className="grow" onClick={() => { if (!used && rd.length) { m.info('だれも割り当てていません。作業の「＋」を押すか、おまかせを使いましょう。'); return; } go(); }}>1週間進める</Btn></div></>}
    {over && !m.won && <Btn wide kind="main" onClick={() => { setS(pjStart(L)); setAs({}); setOver(false); setNote(''); m.clear(); }}>第1週からやり直す</Btn>}
  </MiniFrame>;
}
