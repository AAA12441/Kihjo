import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AREA, AREAS } from '../data/areas';
import { BANK, getQ } from '../data/bank';
import { EXAM, EXAM_MODES, type ExamSection } from '../config/exam';
import type { Question } from '../data/types';
import { dayKey, shuffle } from '../engine/util';
import { finishExam } from '../store/actions';
import type { ExamAnswer, ExamRec } from '../store/schema';
import { act } from '../store/store';
import { bgm, se } from '../audio/audio';
import { Shell } from '../ui/Shell';
import { Btn, Confirm, Icon, Meter, Sheet, useSave } from '../ui/bits';
import { Code, Explain, KANA, orderOf } from '../ui/Question';

const SALT = 7, field = (q: Question) => AREA[q.area].field;
export function buildSection(sec: ExamSection): Question[] {
  const take = (p: Question[], n: number) => shuffle(Math.random, p).slice(0, n), pool = BANK.filter((q) => q.subject === sec.id);
  if (sec.id === 'B') { const R = EXAM.sectionBRatio, ns = Math.round((sec.count * R.security) / (R.algo + R.security)); return [...take(pool.filter((q) => q.area !== 'security'), sec.count - ns), ...take(pool.filter((q) => q.area === 'security'), ns)]; }
  const R = EXAM.sectionARatio, all = R.tech + R.management + R.strategy, nm = Math.round((sec.count * R.management) / all), nt = Math.round((sec.count * R.strategy) / all);
  const out = [...take(pool.filter((q) => field(q) === 'tech'), sec.count - nm - nt), ...take(pool.filter((q) => field(q) === 'management'), nm), ...take(pool.filter((q) => field(q) === 'strategy'), nt)];
  // 分野の在庫が足りないときは、ほかの分野で補って問題数をそろえる
  const ids = new Set(out.map((q) => q.id)); return [...out, ...take(pool.filter((q) => !ids.has(q.id)), sec.count - out.length)];
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function ExamTop() {
  const s = useSave(), go = useNavigate(), [ask, setAsk] = useState<string | null>(null), cur = s.examRun && EXAM_MODES.find((m) => m.id === s.examRun!.mode);
  useEffect(() => { bgm(''); }, []);
  const start = (id: string) => { const m = EXAM_MODES.find((x) => x.id === id)!; act().set((x) => ({ ...x, examRun: { mode: id, section: 0, cur: 0, left: m.sections[0].minutes * 60, answers: m.sections.map((sec) => buildSection(sec).map((q) => ({ q: q.id, sel: -1, ms: 0, flag: false }))) } })); go('/exam/run'); };
  return <Shell title="模擬試験" back="/menu"><div className="stack">
    {cur && <div className="panel stack" style={{ ['--bd' as string]: 'var(--gold)' }}><p>「{cur.name}」が途中です。残り時間 {mmss(s.examRun!.left)}</p><Btn kind="main" wide icon="play" onClick={() => go('/exam/run')}>続きから受ける</Btn></div>}
    <ul className="list">{EXAM_MODES.map((m) => <li key={m.id}><button type="button" className="item" onClick={() => { se('tap'); setAsk(m.id); }}><Icon n="exam" /><span className="grow">{m.name}<br /><span className="small muted">{m.sections.map((x) => `${x.name} ${x.count}問・${x.minutes}分`).join('、')}　{m.note}</span></span></button></li>)}</ul>
    <div className="hint small stack" style={{ gap: 8 }}><p>{EXAM.notice}</p><p>{EXAM.verified ? `問題数・時間・基準点は、${EXAM.checkedAt}に公式の試験要綱で確認しました。科目Aの分野ごとの割合は、このゲーム独自の配分です。` : `問題数・時間は、公式サイトの原文では確認できていません（${EXAM.checkedAt}時点）。`}</p><p><a href={EXAM.officialUrl} target="_blank" rel="noreferrer">IPA 情報処理技術者試験（公式サイト）</a></p></div>
    <p className="small muted">問題はすべて、このゲームのために作ったものです。過去問題は含みません。</p>
    {ask && (() => { const m = EXAM_MODES.find((x) => x.id === ask)!; return <Sheet title={m.name} onClose={() => setAsk(null)}>{m.sections.map((x) => <p key={x.id}><b>{x.name}</b>　{x.count}問・{x.minutes}分<br /><span className="small muted">{x.desc}</span></p>)}<ul className="small"><li>・ヒントと解説は、終わるまで出ません。</li><li>・「あとで見直す」印をつけて、一覧からいつでも戻れます。</li><li>・画面を閉じると時計が止まり、続きから再開できます。</li></ul>{cur && <p className="hint">途中の「{cur.name}」は消えます。</p>}<Btn kind="main" wide onClick={() => start(ask)}>試験を始める</Btn></Sheet>; })()}
  </div></Shell>;
}
export function ExamRunScreen() {
  // 更新で問題やモードがなくなっていたら、続きは開けない。理由を伝えて片付ける
  const r = useSave().examRun, ok = !r || (EXAM_MODES.some((m) => m.id === r.mode && m.sections.length === r.answers.length) && r.answers.flat().every((a) => getQ(a.q)));
  useEffect(() => { if (!ok) { act().set((x) => ({ ...x, examRun: null })); act().say('更新で問題が入れ替わったため、途中の模試は続けられません。新しく始めてください。'); } }, [ok]);
  return ok ? <ExamRunBody /> : <Navigate to="/exam" replace />;
}
function ExamRunBody() {
  const s = useSave(), go = useNavigate(), run = s.examRun, mode = EXAM_MODES.find((m) => m.id === run?.mode), sec = run && mode?.sections[run.section], [left, setLeft] = useState(run?.left ?? 0), [list, setList] = useState(false), [end, setEnd] = useState(false), shown = useRef(performance.now()), over = useRef(false), leftR = useRef(left);
  leftR.current = left;
  const patch = useCallback((f: (a: ExamAnswer) => ExamAnswer, cur?: number) => act().set((x) => { const r = x.examRun; if (!r) return null; const now = performance.now(), dt = now - shown.current; shown.current = now; return { ...x, examRun: { ...r, left: leftR.current, cur: cur ?? r.cur, answers: r.answers.map((sc, i) => (i === r.section ? sc.map((a, j) => (j === r.cur ? f({ ...a, ms: a.ms + Math.min(dt, 1800000) }) : a)) : sc)) } }; }), []);
  const submit = useCallback(() => {
    if (over.current) return; patch((a) => a); const r = act().save.examRun!, md = EXAM_MODES.find((m) => m.id === r.mode)!;
    if (r.section + 1 < md.sections.length) { const l = md.sections[r.section + 1].minutes * 60; act().set((x) => ({ ...x, examRun: { ...x.examRun!, section: r.section + 1, cur: 0, left: l } })); setLeft(l); setEnd(false); scrollTo(0, 0); act().say(`${md.sections[r.section].name}を提出しました。続けて${md.sections[r.section + 1].name}です。`); return; }
    over.current = true; const flat = r.answers.flat().map((a) => ({ a, q: getQ(a.q) })).filter((x): x is { a: ExamAnswer; q: Question } => !!x.q), areas: ExamRec['areas'] = {};
    const ans = flat.map(({ a, q }) => { const ok = a.sel === q.answer, z = (areas[q.area] ??= [0, 0]); z[1]++; if (ok) z[0]++; return { q: q.id, ok, ms: Math.round(a.ms) }; });
    const rec: ExamRec = { id: String(Date.now()), date: dayKey(), mode: r.mode, total: ans.length, correct: ans.filter((x) => x.ok).length, ms: ans.reduce((n, x) => n + x.ms, 0), areas, answers: ans, sel: flat.map((x) => x.a.sel) };
    act().run((x) => finishExam(x, rec, flat.map((f) => f.q))); se('clear'); go(`/exam/result/${rec.id}`, { replace: true });
  }, [go, patch]);
  useEffect(() => { if (!sec) return; let t = performance.now(); const id = setInterval(() => { const n = performance.now(), d = (n - t) / 1000; t = n; if (document.hidden || d > 5) { shown.current = n; return; } setLeft((x) => Math.max(0, x - d)); }, 500); const sv = setInterval(() => { if (!document.hidden && !over.current) patch((a) => a); }, 10000); return () => { clearInterval(id); clearInterval(sv); if (!over.current) patch((a) => a); }; }, [sec, patch]);
  useEffect(() => { if (sec && left <= 0) { act().say('時間になりました。'); submit(); } }, [left, sec, submit]);
  if (!run || !sec || !mode) return over.current ? null : <Navigate to="/exam" replace />;
  const as = run.answers[run.section], a = as[run.cur], q = getQ(a.q)!, un = as.filter((x) => x.sel < 0).length, order = orderOf(q, SALT), to = (n: number) => { patch((x) => x, n); scrollTo(0, 0); };
  return <Shell title={`${sec.name}　${run.cur + 1}/${as.length}`} back="/exam" nav={false}><div className="stack">
    <div className="row between"><span className="dot num" role="timer" style={{ fontSize: '1.3rem', color: left < 300 ? 'var(--gold)' : undefined }}>残り {mmss(left)}</span><Btn sm onClick={() => { patch((x) => x); setList(true); }}>問題一覧</Btn></div><Meter v={as.length - un} max={as.length} label="解答済み" />
    <div className="q"><p className="stem">{q.q}</p>{q.code && <Code src={q.code} />}<div className="choices" role="radiogroup" aria-label="選択肢">{order.map((i, n) => <button key={i} type="button" role="radio" aria-checked={a.sel === i} className={`choice ${a.sel === i ? 'sel' : ''}`} onClick={() => { se('tap'); patch((x) => ({ ...x, sel: x.sel === i ? -1 : i })); }}><b>{KANA[n]}</b><span>{q.choices[i].t}</span>{a.sel === i && <span className="m">選択中</span>}</button>)}</div></div>
    <button type="button" className="chip" aria-pressed={a.flag} onClick={() => patch((x) => ({ ...x, flag: !x.flag }))}>{a.flag ? '見直しの印をつけています' : 'あとで見直す印をつける'}</button>
    <div className="row"><Btn className="grow" disabled={run.cur === 0} onClick={() => to(run.cur - 1)}>前へ</Btn>{run.cur + 1 < as.length ? <Btn kind="main" className="grow" onClick={() => to(run.cur + 1)}>次へ</Btn> : <Btn kind="main" className="grow" onClick={() => setEnd(true)}>提出する</Btn>}</div>
    {list && <Sheet title="問題一覧" onClose={() => setList(false)}><p className="small">未解答 {un}問　見直し {as.filter((x) => x.flag).length}問</p><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(58px,1fr))', gap: 6 }}>{as.map((x, i) => <button key={i} type="button" className={`chip num ${i === run.cur ? 'on' : ''}`} style={{ padding: 4 }} onClick={() => { setList(false); to(i); }}>{i + 1}<br /><span className="small">{x.flag ? '見直し' : x.sel >= 0 ? '済' : '未'}</span></button>)}</div><Btn wide onClick={() => { setList(false); setEnd(true); }}>{sec.name}を提出する</Btn></Sheet>}
    {end && <Confirm title={`${sec.name}を提出しますか？`} body={un ? `まだ解答していない問題が${un}問あります。提出すると、${sec.name}には戻れません。` : `すべて解答しました。提出すると、${sec.name}には戻れません。`} yes="提出する" onYes={submit} onNo={() => setEnd(false)} />}
  </div></Shell>;
}
export function ExamResult() {
  const { id } = useParams(), s = useSave(), go = useNavigate(), e = s.exams.find((x) => x.id === id), [look, setLook] = useState<number | null>(null), [f, setF] = useState<'ng' | 'all'>('ng');
  const qs = useMemo(() => e?.answers.map((a) => getQ(a.q)) ?? [], [e]);
  if (!e) return <Navigate to="/exam" replace />;
  const m = EXAM_MODES.find((x) => x.id === e.mode), sub = (['A', 'B'] as const).map((k) => { const l = e.answers.filter((_, i) => qs[i]?.subject === k); return { k, n: l.length, ok: l.filter((x) => x.ok).length, ms: l.reduce((n, x) => n + x.ms, 0) }; }).filter((x) => x.n);
  const weak = Object.entries(e.areas).filter(([, v]) => v[0] / v[1] < 0.6).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]), slow = e.answers.map((a, i) => ({ ...a, i })).sort((a, b) => b.ms - a.ms).slice(0, 3), q = look !== null ? qs[look] : null;
  return <Shell title="模試の結果" back="/exam"><div className="stack" style={{ gap: 24 }}>
    <section><p className="small muted">{m?.name}　{e.date}</p>{sub.map((x) => <div key={x.k} className="stack tight" style={{ marginTop: 8 }}><div className="row between"><h2>科目{x.k}　正答率 {Math.round((x.ok / x.n) * 100)}%</h2><span className="num">{x.ok}/{x.n}問</span></div><Meter v={x.ok} max={x.n} label={`科目${x.k}`} color={x.ok / x.n >= 0.6 ? 'var(--emerald)' : 'var(--gold)'} /><p className="small muted">1問あたり平均 {Math.round(x.ms / x.n / 1000)}秒（目安 {x.k === 'A' ? '90' : '300'}秒）</p></div>)}
      <p className="hint small" style={{ marginTop: 14 }}>これは正答率で、公式の評価点（各科目1,000点満点・600点が基準とされる）ではありません。公式の評価点は、正答数の単純な割合とは別の方法で計算されるとされています。合否の予測ではなく、伸ばす分野を知る参考値として使ってください。</p></section>
    <section className="stack tight"><h2>分野ごとの正答率</h2>{AREAS.filter((a) => e.areas[a.id]).map((a) => { const [ok, n] = e.areas[a.id]; return <div key={a.id}><div className="row between small"><span>{a.topic.split('・')[0]}</span><span className="num">{ok}/{n}</span></div><Meter v={ok} max={n} label={a.topic} color={ok / n < 0.6 ? 'var(--gold)' : 'var(--cyan)'} /></div>; })}{weak.length > 0 && <div className="mission" style={{ borderColor: 'var(--gold)' }}><p>優先したい分野：{weak.slice(0, 3).map(([a]) => AREA[a as 'binary'].topic.split('・')[0]).join('、')}</p><Btn sm onClick={() => go(`/review?area=${weak[0][0]}`)}>いちばん苦手な分野を解き直す</Btn></div>}</section>
    {e.answers.some((x) => !x.ok) && <Btn kind="main" wide onClick={() => go(`/review?exam=${e.id}`)}>まちがえた問題に再挑戦する</Btn>}
    <section className="stack tight"><h2>時間のかかった問題</h2>{slow.map((x) => <button key={x.i} type="button" className="item" onClick={() => setLook(x.i)}><span className="grow">{x.i + 1}．{qs[x.i]?.goal}</span><span className="small num">{Math.round(x.ms / 1000)}秒　{x.ok ? '正解' : '不正解'}</span></button>)}</section>
    <section className="stack tight"><div className="row between"><h2>問題と解説</h2><div className="row" style={{ gap: 4 }}><button type="button" className="chip" aria-pressed={f === 'ng'} onClick={() => setF('ng')}>まちがいだけ</button><button type="button" className="chip" aria-pressed={f === 'all'} onClick={() => setF('all')}>すべて</button></div></div><ul className="list">{e.answers.map((x, i) => (f === 'ng' && x.ok ? null : <li key={i}><button type="button" className="item" onClick={() => setLook(i)}><span style={{ color: x.ok ? 'var(--emerald)' : 'var(--danger)', display: 'flex' }}><Icon n={x.ok ? 'check' : 'cross'} /></span><span className="grow">{i + 1}．{qs[i]?.goal}</span></button></li>))}</ul></section>
    {q && <Sheet title={`問${look! + 1}`} onClose={() => setLook(null)}><p style={{ whiteSpace: 'pre-wrap' }}>{q.q}</p>{q.code && <Code src={q.code} />}<Explain key={look} q={q} order={orderOf(q, SALT)} sel={e.sel?.[look!]} /></Sheet>}
  </div></Shell>;
}
