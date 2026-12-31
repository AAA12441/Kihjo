import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CONCEPTS } from '../data/concepts';
import { BANK } from '../data/bank';
import { TERM_BY } from '../data/terms';
import { AREA } from '../data/areas';
import { DIFF_NAMES, type Question } from '../data/types';
import { GEN_IDS, GENERATORS, genQuestion, newGenId } from '../engine/generate';
import type { Answer } from '../engine/learning';
import { answer } from '../store/actions';
import type { LogEntry } from '../store/schema';
import { act, useHold } from '../store/store';
import { hash, pick, rng, shuffle } from '../engine/util';
import { se } from '../audio/audio';
import { Btn, Icon, Sheet, T, Tabs } from './bits';

export const KANA = 'アイウエオカキク';
export function Code({ src, cur }: { src: string; cur?: number }) {
  // プログラムには行番号を付け、表や図は番号なしで見せる
  const prog = /^(○|大域)/.test(src.trimStart());
  return <div className={`code ${prog ? 'pg' : ''}`} tabIndex={0} role="region" aria-label={prog ? 'プログラム' : '資料'}>{src.split('\n').map((l, i) => <span key={i} className={cur === i ? 'cur' : 'l'} style={prog ? { ['--in' as string]: /^ */.exec(l)![0].length } : undefined}>{prog && <span className="ln">{i + 1}</span>}{(prog ? l.trimStart() : l).split(/(【.】)/).map((x, j) => (/^【.】$/.test(x) ? <span key={j} className="slot">{x[1]}</span> : x))}{l === '' && ' '}</span>)}</div>;
}
export function Fig({ f }: { f: string }) {
  const i = f.indexOf(':'), k = f.slice(0, i), v = f.slice(i + 1);
  if (k === 'flow') return <div className="fig flow">{v.split('>').flatMap((x, n) => [n > 0 && <svg key={`a${n}`} viewBox="0 0 11 7" aria-hidden="true"><path fill="currentColor" d="M0 3h7V1h1v1h1v1h2v1H9v1H8v1H7V4H0z" /></svg>, <span key={n} style={{ ['--i' as string]: n }}>{x}</span>])}</div>;
  if (k === 'vs') { const p = v.split('|'); return <div className="fig vs">{p.filter((_, n) => n % 2 === 0).map((n, j) => <div key={n}><b>{n}</b><br />{p[j * 2 + 1]}</div>)}</div>; }
  if (k === 'layers') return <div className="fig layers">{v.split(',').map((x) => <span key={x}>{x}</span>)}</div>;
  const rows = v.split(';').map((r) => r.split(','));
  return <div className="fig"><table className="tbl"><thead><tr>{rows[0].map((c, n) => <th key={n}>{c}</th>)}</tr></thead><tbody>{rows.slice(1).map((r, n) => <tr key={n}>{r.map((c, m) => <td key={m}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export function similar(q: Question): Question | null {
  const r = Math.random; if (q.generated && GENERATORS[q.generated]) return genQuestion(newGenId(q.generated, r));
  const gen = GEN_IDS.filter((g) => genQuestion(`G-${g}-1`)?.concept === q.concept);
  const c = BANK.filter((x) => x.concept === q.concept && x.id !== q.id && x.subject === q.subject);
  if (gen.length && (r() < 0.5 || !c.length)) return genQuestion(newGenId(pick(r, gen), r));
  if (c.length) return pick(r, c);
  const near = BANK.filter((x) => x.area === q.area && x.id !== q.id && Math.abs(x.diff - q.diff) <= 1); return near.length ? pick(r, near) : null;
}
/** 解説。正解の理由、選択肢ごとの理由、たとえと図、試験での注意点 */
export function Explain({ q, order, sel, deep = true }: { q: Question; order: number[]; sel?: number; deep?: boolean }) {
  const c = CONCEPTS[q.concept], [tab, setTab] = useState<'why' | 'each' | 'pic' | 'exam'>('why'), [sim, setSim] = useState<Question | null>(null);
  const terms = q.terms.filter((t) => TERM_BY[t]);
  return <div className="stack">
    <Tabs label="解説の種類" v={tab} on={setTab} tabs={[['why', '解説'], ['each', '選択肢'], ['pic', 'たとえと図'], ['exam', '試験の注意']]} />
    {tab === 'why' && <><p><T>{q.explain}</T></p>{q.steps && <ol className="stack tight">{q.steps.map((s, i) => <li key={i} className="row" style={{ alignItems: 'flex-start' }}><span className="tag num">{i + 1}</span><span>{s}</span></li>)}</ol>}</>}
    {tab === 'each' && <ul className="stack tight">{order.map((i, n) => <li key={i} className={i === q.answer ? 'mission' : ''} style={i === q.answer ? { borderColor: 'var(--emerald)' } : { paddingLeft: 18 }}><b>{KANA[n]}　{q.choices[i].t}</b>{i === q.answer && <span className="tag" style={{ background: 'var(--emerald)', color: '#06231d', marginLeft: 8 }}>正解</span>}{i === sel && i !== q.answer && <span className="tag" style={{ marginLeft: 8 }}>あなたの解答</span>}<br /><span className="muted">{q.choices[i].why}</span></li>)}</ul>}
    {tab === 'pic' && c && <><h3>{c.name}</h3><p><T>{c.easy}</T></p>{c.fig && <Fig f={c.fig} />}<p className="hint">{c.analogy}</p></>}
    {tab === 'exam' && c && <p><T>{c.exam}</T></p>}
    {terms.length > 0 && <div className="row wrap"><span className="small muted">関連する用語</span>{terms.map((t) => <button key={t} type="button" className="chip" onClick={() => act().openTerm(t)}>{t}</button>)}</div>}
    {deep && <div><Btn sm icon="dive" onClick={() => setSim(similar(q))}>似た問題を解いてみる</Btn></div>}
    {sim && <Sheet title="似た問題" onClose={() => setSim(null)}><QuestionPanel key={sim.id} q={sim} mode="review" deep={false} nextLabel="元の画面に戻る" onNext={() => setSim(null)} /></Sheet>}
  </div>;
}
export const orderOf = (q: Question, salt: number) => (q.keepOrder ? q.choices.map((_, i) => i) : shuffle(rng(hash(q.id) + salt), q.choices.map((_, i) => i)));

export interface QProps { q: Question; mode: LogEntry['m']; onDone?: (a: Answer) => void; onNext: (a: Answer) => void; nextLabel?: string; freeHint?: number; eliminate?: number; recall?: boolean; deep?: boolean }
/** 1問を解く流れ：解答 → 誤りならヒントを出して再挑戦 → 解説。答えはすぐに見せない。 */
export function QuestionPanel({ q, mode, onDone, onNext, nextLabel = '次へ', freeHint = 0, eliminate = 0, recall = false, deep = true }: QProps) {
  useHold();
  const [salt] = useState(() => Math.floor(Math.random() * 1e6)), order = useMemo(() => orderOf(q, salt), [q, salt]);
  const cut = useMemo(() => shuffle(rng(salt + 9), order.filter((i) => i !== q.answer)).slice(0, Math.min(eliminate, order.length - 2)), [order, eliminate, salt, q.answer]);
  const [wrong, setWrong] = useState<number[]>([]), [hints, setHints] = useState(0), [auto, setAuto] = useState(0), [done, setDone] = useState<Answer | null>(null), [open, setOpen] = useState(!recall), [last, setLast] = useState<number>();
  const start = useRef(performance.now()), tip = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const finish = useCallback((ok: boolean, tries: number, i: number) => {
    const a: Answer = { ok, tries, hints: Math.max(0, hints - freeHint), ms: Math.round(performance.now() - start.current) };
    setLast(i); setDone(a); se(ok ? 'ok' : 'ng'); act().run((s) => answer(s, q, a, mode)); onDone?.(a);
    setTimeout(() => box.current?.scrollIntoView({ block: 'nearest' }), 30);
  }, [hints, freeHint, q, mode, onDone]);
  const choose = useCallback((i: number) => {
    if (done || wrong.includes(i) || cut.includes(i)) return;
    if (i === q.answer) finish(true, wrong.length + 1, i);
    else if (wrong.length === 0 && order.length - cut.length > 2) { se('ng'); setWrong([i]); setAuto(1); setTimeout(() => tip.current?.scrollIntoView({ block: 'nearest' }), 40); }
    else finish(false, wrong.length + 1, i);
  }, [done, wrong, cut, q.answer, finish, order.length]);
  const shown = Math.min(q.hints.length, hints + auto);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.veil') && !box.current?.closest('.veil')) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      const n = Number(e.key); if (n >= 1 && n <= order.length && open) choose(order[n - 1]);
      else if (e.key === 'h' && !done && shown < q.hints.length) { setHints((x) => x + 1); se('hint'); }
      else if (e.key === 'n' && done) onNext(done);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  return <div className="q">
    <div className="row wrap" style={{ gap: 6 }}><span className="tag a" style={{ background: AREA[q.area].color }}>{AREA[q.area].topic.split('・')[0]}</span><span className="tag">{DIFF_NAMES[q.diff]}</span><span className="tag">科目{q.subject}</span>{q.generated && <span className="tag">自動生成</span>}</div>
    <p className="stem"><T>{q.q}</T></p>
    {q.code && <Code src={q.code} />}
    {!open ? <div className="mission stack"><p>先に、自分の言葉で答えを思い浮かべましょう。思い出そうとするほど、記憶に残ります。</p><Btn wide onClick={() => setOpen(true)}>選択肢を開く</Btn></div>
      : <div className="choices">{order.map((i, n) => {
        const st = done ? (i === q.answer ? 'good' : i === last || wrong.includes(i) ? 'bad' : 'out') : wrong.includes(i) ? 'bad' : cut.includes(i) ? 'out' : '';
        return <button key={i} type="button" className={`choice ${st}`} disabled={!!done || wrong.includes(i) || cut.includes(i)} onClick={() => choose(i)}><b>{KANA[n]}</b><span>{q.choices[i].t}</span>{st === 'good' && <span className="m">正解</span>}{st === 'bad' && <span className="m">ちがう</span>}{cut.includes(i) && !done && <span className="m">除外</span>}</button>;
      })}</div>}
    {!done && open && <div ref={tip} className="stack" style={{ gap: 10, scrollMarginBottom: 16 }}>
      {wrong.length > 0 && <p role="status" className="dot" style={{ color: 'var(--danger)' }}>おしい。ヒントを見て、もう一度考えてみましょう。</p>}
      {q.hints.slice(0, shown).map((h, i) => <p key={i} className="hint" role="status">{h}</p>)}
      {shown < q.hints.length && <div><Btn sm icon="hint" onClick={() => { setHints(hints + 1); se('hint'); }}>ヒントを見る（あと{q.hints.length - shown}）{freeHint > hints && '　威力そのまま'}</Btn></div>}
    </div>}
    <div ref={box} aria-live="polite">{done && <div className="stack">
      <p className={`verdict ${done.ok ? 'ok' : 'ng'}`}><Icon n={done.ok ? 'check' : 'cross'} />{done.ok ? (done.tries > 1 ? '2回目で正解' : '正解') : '不正解。ここで覚えれば大丈夫'}</p>
      <Btn kind="main" wide onClick={() => onNext(done)}>{nextLabel}</Btn>
      <Explain q={q} order={order} sel={last} deep={deep} />
    </div>}</div>
  </div>;
}
