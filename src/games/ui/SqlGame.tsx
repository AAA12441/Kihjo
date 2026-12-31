import { useEffect, useMemo, useRef, useState } from 'react';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { SCHEMA_SQL, SQL_LEVELS, TABLES, explainError, sameTable, type SqlMission, type Table } from '../logic/sql';
import { rng, shuffle } from '../../engine/util';
import { act } from '../../store/store';
import { se } from '../../audio/audio';
import { Btn, useSave } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

let lib: Promise<SqlJsStatic> | null = null;
const load = () => (lib ??= initSqlJs({ locateFile: () => wasm }).catch((e) => { lib = null; throw e; }));
export function Grid({ t }: { t: Table }) { return <div className="scroll"><table className="tbl"><thead><tr>{t.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>{t.values.slice(0, 30).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v === null ? <span className="muted">NULL</span> : String(v)}</td>)}</tr>)}</tbody></table>{!t.values.length && <p className="small muted center">0件</p>}</div>; }
export default function SqlGame(p: MiniProps) { return SQL_LEVELS[p.level].kind === 'normalize' ? <Norm {...p} /> : <Query {...p} />; }

function Query({ level, seed, onSolve }: MiniProps) {
  const L = SQL_LEVELS[level], m = useMini(), save = useSave(), mode = save.settings.sqlMode, [i, setI] = useState(0), M: SqlMission = L.missions![i];
  const [SQL, setSQL] = useState<SqlJsStatic | null>(null), [err, setErr] = useState(false), [try_, setTry] = useState(0), db = useRef<Database | null>(null);
  const [toks, setToks] = useState<number[]>([]), [text, setText] = useState(''), [out, setOut] = useState<Table | null>(null), [view, setView] = useState(0), [ok, setOk] = useState(false);
  const pool = useMemo(() => shuffle(rng(seed + i * 7 + 1), [...M.tokens, ...M.extra]), [M, seed, i]);
  useEffect(() => { let on = true; setErr(false); load().then((S) => { if (on) setSQL(S); }).catch(() => { if (on) setErr(true); }); return () => { on = false; db.current?.close(); db.current = null; }; }, [try_]);
  const fresh = () => { db.current?.close(); const d = new SQL!.Database(); d.run(SCHEMA_SQL); return (db.current = d); };
  const tables = useMemo(() => { if (!SQL) return []; const d = new SQL.Database(); d.run(SCHEMA_SQL); const t = TABLES.map((x) => d.exec(`SELECT * FROM ${x.name}`)[0] as Table); if (L.kind === 'tx') t.push(d.exec('SELECT * FROM 蔵書数')[0] as Table); d.close(); return t; }, [SQL, L.kind]);
  const metas = L.kind === 'tx' ? [...TABLES, { name: '蔵書数', cols: [], note: '主キー：棚' }] : TABLES;
  useEffect(() => { if (L.kind === 'tx') setView(3); }, [L.kind]);
  const q = mode === 'block' ? toks.map((k) => pool[k]).join(' ') : text;
  const exec = () => {
    if (!q.trim()) { m.fail('まだ何も書かれていません。'); return; }
    const d = fresh(); setOk(false);
    try {
      const r = d.exec(q); let mine = r.at(-1) as Table | undefined, want: Table | undefined;
      const d2 = new SQL!.Database(); d2.run(SCHEMA_SQL); const w = d2.exec(M.answer);
      if (M.probe) {
        let open = false; try { d.run('ROLLBACK'); open = true; } catch { /* 開いている取引はない */ }
        mine = d.exec(M.probe)[0] as Table; want = d2.exec(M.probe)[0] as Table; d2.close(); setOut(mine);
        if (open) { m.fail('更新が確定していないので、取り消されて元の数に戻りました。最後にCOMMITが必要です。'); return; }
        if (sameTable(mine, want) && !/BEGIN/i.test(q)) { m.fail('数は合いましたが、2つの更新がばらばらです。途中で止まると片方だけ残ります。BEGINでひとまとまりにしましょう。'); return; }
      } else { want = w.at(-1) as Table | undefined; d2.close(); setOut(mine ?? { columns: [], values: [] }); }
      if (sameTable(mine, want, M.ordered)) { se('ok'); setOk(true); m.info(M.found); } else m.fail(M.probe ? '実行できましたが、帳簿の数が目標とちがいます。' : `実行できましたが、求めている結果とちがいます。${(mine?.columns.length ?? 0) !== (want?.columns.length ?? 0) ? '取り出す列を確かめましょう。' : (mine?.values.length ?? 0) !== (want?.values.length ?? 0) ? `今は${mine?.values.length ?? 0}件です。行の条件を確かめましょう。` : M.ordered ? '並び順を確かめましょう。' : '条件を確かめましょう。'}`);
    } catch (e) { setOut(null); m.fail(explainError((e as Error).message)); }
  };
  const last = i === L.missions!.length - 1;
  const next = () => { if (last) { m.win(`${M.found}　書いたSQL：${q}`); return; } setI(i + 1); setToks([]); setText(''); setOut(null); setOk(false); m.clear(); m.resetHints(); };
  if (err) return <div className="mission stack"><p>データベースの部品を読み込めませんでした。通信の状態を確かめて、もう一度試してください。</p><Btn onClick={() => setTry(try_ + 1)}>もう一度読み込む</Btn></div>;
  if (!SQL) return <p className="center muted">書庫を開いています…</p>;
  return <MiniFrame m={m} story={`${i === 0 ? L.story + ' ' : ''}依頼${i + 1}：${M.ask}`} hint={M.hint} onSolve={onSolve}>
    <div className="tabs" role="tablist" aria-label="表">{metas.map((t, k) => <button key={t.name} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}>{t.name}</button>)}</div>
    {tables[view] && <div><p className="small muted" style={{ marginBottom: 6 }}>{metas[view].note}</p><Grid t={tables[view]} /></div>}
    <div className="row wrap" style={{ gap: 6 }}><span className="small muted">書き方</span><button type="button" className="chip" aria-pressed={mode === 'block'} onClick={() => act().settings({ sqlMode: 'block' })}>札を並べる</button><button type="button" className="chip" aria-pressed={mode === 'type'} onClick={() => { if (!text) setText(toks.map((k) => pool[k]).join(' ')); act().settings({ sqlMode: 'type' }); }}>自分で打つ</button></div>
    {mode === 'block' ? <><div className="prog" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignContent: 'flex-start', minHeight: 70 }} aria-label="組み立て中のSQL">{toks.length === 0 && <span className="muted small">下の札を、左から順に置きましょう</span>}{toks.map((k, n) => <button key={n} type="button" className="chip on" disabled={ok} aria-label={`${pool[k]}を外す`} onClick={() => { setToks(toks.filter((_, x) => x !== n)); m.clear(); }}>{pool[k]}</button>)}</div>
      <div className="palette">{pool.map((t, k) => <button key={k} type="button" className="chip" disabled={toks.includes(k) || ok} onClick={() => { se('tap'); setToks([...toks, k]); m.clear(); }}>{t}</button>)}</div></>
      : <label className="stack tight"><span className="small">SQL（このゲームの中のデータだけを操作します）</span><textarea rows={4} spellCheck={false} autoCapitalize="off" value={text} disabled={ok} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) exec(); }} style={{ fontFamily: 'ui-monospace, monospace' }} /></label>}
    {!ok && <div className="row wrap"><Btn kind="main" icon="play" className="grow" onClick={exec}>実行する</Btn>{mode === 'block' && toks.length > 0 && <Btn onClick={() => { setToks([]); m.clear(); }}>札を戻す</Btn>}</div>}
    {out && <div><p className="small muted" style={{ marginBottom: 6 }}>{M.probe ? '実行後の「蔵書数」の表' : `結果（${out.values.length}件）`}</p><Grid t={out} /></div>}
    {ok && !m.won && <Btn kind="main" wide onClick={next}>{last ? '報告する' : '次の依頼へ'}</Btn>}
  </MiniFrame>;
}
function Norm({ level, onSolve }: MiniProps) {
  const L = SQL_LEVELS[level], N = L.norm!, m = useMini(), [at, setAt] = useState<(number | null)[]>(N.cols.map(() => null)), [cur, setCur] = useState(0);
  const put = (t: number) => { se('tap'); const n = at.map((x, i) => (i === cur ? t : x)); setAt(n); const nx = n.findIndex((x) => x === null); if (nx >= 0) setCur(nx); m.clear(); };
  const check = () => { const b = N.cols.findIndex((c, i) => c.t !== at[i]); if (b < 0) m.win(`${N.found} 主キー以外の列が、主キー全体だけで直接決まり、ほかの列を経由して決まることがない形。これが第3正規形です。`); else { setCur(b); m.fail(`「${N.cols[b].c}」の置き場所がちがいます。何が決まれば、この値が1つに決まるでしょう。`); } };
  return <MiniFrame m={m} story={`${L.story} ${N.ask}`} hint={N.hint} onSolve={onSolve}>
    <div className="stack tight"><span className="small muted">列を選んで、入れる表を押します</span><div className="palette">{N.cols.map((c, i) => <button key={c.c} type="button" className="chip" aria-pressed={cur === i} onClick={() => setCur(i)}>{c.c}{at[i] !== null && `（${N.tables[at[i]!].name}）`}</button>)}</div></div>
    <div className="stack">{N.tables.map((t, k) => <button key={t.name} type="button" className="panel" style={{ border: 0, textAlign: 'left' }} disabled={!!m.won} onClick={() => put(k)}><b className="dot">{t.name}表</b><br /><span style={{ textDecoration: 'underline' }}>{t.key}</span><span className="small muted">（主キー）</span>{N.cols.map((c, i) => (at[i] === k ? `　${c.c}` : ''))}</button>)}</div>
    {!m.won && <Btn kind="main" wide disabled={at.includes(null)} onClick={check}>この形で確かめる</Btn>}
  </MiniFrame>;
}
