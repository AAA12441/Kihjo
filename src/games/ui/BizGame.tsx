import { useState } from 'react';
import { BEP_LEVELS, YEAR_LEVELS, bepUnits, demandAt, profit, quarter } from '../logic/biz';
import { se } from '../../audio/audio';
import { Btn } from '../../ui/bits';
import { C1, C2, LineChart } from '../../ui/charts';
import { MiniFrame, useMini, type MiniProps } from './mini';

const yen = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n)).toLocaleString('ja-JP')}円`;
export default function BizGame(p: MiniProps) { return p.level % 2 ? (p.level === 1 ? <Shop {...p} /> : <Plans {...p} />) : <Year {...p} />; }
function Chart({ price, vc, fixed, n }: { price: number; vc: number; fixed: number; n: number }) {
  const be = bepUnits(fixed, price, vc), max = Math.max(200, Math.ceil(Math.max(n, Number.isFinite(be) ? Math.min(be, 400) : 0) / 50) * 50 + 50), xs = Array.from({ length: 11 }, (_, i) => (max * i) / 10), top = Math.ceil(Math.max(price * max, fixed + vc * max) / 20000) * 20000;
  return <LineChart title="売上高と総費用" series={[{ name: '売上高', color: C1, pts: xs.map((x) => [x, x * price]) }, { name: '総費用', color: C2, pts: xs.map((x) => [x, fixed + x * vc]) }]} x={(v) => `${Math.round(v)}個`} y={(v) => (v >= 10000 ? `${v / 10000}万` : String(Math.round(v)))} yMax={top} mark={be <= max ? { x: be, label: `損益分岐点 ${be}個` } : undefined} />;
}
function Shop({ onSolve }: MiniProps) {
  const L = BEP_LEVELS[1], m = useMini(), [p, setP] = useState(140), n = L.demand(p), pr = profit(p, L.vc, n, L.fixed), be = bepUnits(L.fixed, p, L.vc);
  const go = () => { if (pr >= L.goal) m.win(`利益${yen(pr)}。1個売るごとに残る${p - L.vc}円を「限界利益」といいます。固定費12,000円をその${p - L.vc}円で割ると、損益分岐点の${be}個になります。`); else m.fail(pr < 0 ? `${yen(-pr)}の赤字です。損益分岐点は${Number.isFinite(be) ? `${be}個` : 'ありません'}ですが、売れるのは${n}個だけです。` : `黒字ですが、目標の${yen(L.goal)}には届きません。`); };
  return <MiniFrame m={m} story={`${L.story} 目標は利益${yen(L.goal)}。`} hint={L.hint} onSolve={onSolve}>
    <label className="panel stack" style={{ gap: 4 }}><span className="row between"><span className="dot">1個の値段</span><b className="readout num">{p}円</b></span><input type="range" min={L.price[0]} max={L.price[1]} step={L.price[2]} value={p} disabled={!!m.won} onChange={(e) => { setP(Number(e.target.value)); m.clear(); }} /></label>
    <dl className="kv num panel"><dt>売れる数（この練習用の仮定）</dt><dd>{n}個</dd><dt>変動費</dt><dd>1個{L.vc}円</dd><dt>固定費</dt><dd>{yen(L.fixed)}</dd><dt>利益</dt><dd><b>（{p}−{L.vc}）×{n}−{L.fixed.toLocaleString()} ＝ {yen(pr)}</b></dd></dl>
    <Chart price={p} vc={L.vc} fixed={L.fixed} n={n} />
    {!m.won && <Btn kind="main" wide onClick={go}>この値段で開店する</Btn>}
  </MiniFrame>;
}
function Plans({ onSolve }: MiniProps) {
  const L = BEP_LEVELS[3], m = useMini(), [s, setS] = useState(0), P = L.plans!, price = L.price[0], pf = P.map((x) => profit(price, x.vc, L.units!, x.fixed)), best = pf.indexOf(Math.max(...pf));
  const go = () => { if (s === best) m.win(`利益は${P.map((x, i) => `${x.name}${yen(pf[i])}`).join('、')}。300個の見込みでは「${P[best].name}」が最大です。もっと多く売れるなら、変動費の安い案が逆転します。`); else m.fail(`「${P[s].name}」の利益は、（500−${P[s].vc}）×300−${P[s].fixed.toLocaleString()}＝${yen(pf[s])}。もっと大きい案があります。`); };
  return <MiniFrame m={m} story={`${L.story} 値段は1個500円。`} hint={L.hint} onSolve={onSolve}>
    <div className="stack tight">{P.map((x, i) => <button key={x.name} type="button" className="chip" style={{ textAlign: 'left' }} aria-pressed={s === i} disabled={!!m.won} onClick={() => { se('tap'); setS(i); m.clear(); }}>{x.name}<br /><span className="small num">固定費{x.fixed.toLocaleString()}円・変動費 1個{x.vc}円　{x.note}</span></button>)}</div>
    <Chart price={price} vc={P[s].vc} fixed={P[s].fixed} n={L.units!} />
    {!m.won && <Btn kind="main" wide onClick={go}>「{P[s].name}」に決める</Btn>}
  </MiniFrame>;
}
const SEASON = ['春', '夏', '秋', '冬'];
function Year({ level, onSolve }: MiniProps) {
  const L = YEAR_LEVELS[level], m = useMini(), init = { cash: L.cash, stock: 0, rep: 0 }, [q, setQ] = useState(0), [s, setS] = useState(init), [ph, setPh] = useState<'event' | 'plan' | 'result' | 'over'>('event'), [price, setPrice] = useState(700), [buy, setBuy] = useState(100), [r, setR] = useState<ReturnType<typeof quarter> | null>(null), [note, setNote] = useState<{ t: string; good: boolean } | null>(null), [flub, setFlub] = useState(0);
  const ev = L.events[q], guess = demandAt(L, q, price, s.rep);
  const go = () => { const x = quarter(L, q, s, price, buy); se('coin'); setR(x); setS({ ...s, cash: x.cash, stock: x.stock }); setPh('result'); };
  const next = () => { setNote(null); if (q < 3 && s.cash >= 0) { setQ(q + 1); setPh('event'); return; } if (s.cash >= L.goal) m.win(`資金${yen(s.cash)}で、目標を達成。売り切れにも売れ残りにも費用がかかります。需要を読み、信頼を積み重ねることが利益につながりました。${flub ? `できごとの判断を見直したいテーマが${flub}つあります。` : ''}`); else { setPh('over'); m.fail(`資金${yen(s.cash)}で、目標の${yen(L.goal)}に届きませんでした。値段と仕入れの数、できごとへの対応を見直してみましょう。`); } };
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="panel stack" style={{ gap: 6 }}><div className="row between wrap"><span className="dot">{SEASON[q]}の期（{q + 1}/4）</span><b className="readout num">{yen(s.cash)}</b></div><p className="small num">目標 {yen(L.goal)}　在庫 {s.stock}個　評判 {s.rep > 0 ? '＋' : ''}{s.rep}</p></div>
    {ph === 'event' && <div className="stack"><p className="mission"><span className="tag a">{ev.topic}</span><br />{ev.text}</p>{note ? <><p className="hint" style={{ borderColor: note.good ? 'var(--emerald)' : 'var(--danger)' }}>{note.t}</p><Btn kind="main" wide onClick={() => setPh('plan')}>仕入れを決める</Btn></> : ev.choices.map((c) => <Btn key={c.t} wide onClick={() => { setS({ ...s, cash: s.cash + c.cash, rep: s.rep + c.rep }); setNote({ t: c.note, good: c.good }); if (!c.good) setFlub(flub + 1); se(c.good ? 'ok' : 'ng'); }}>{c.t}</Btn>)}</div>}
    {ph === 'plan' && <div className="stack"><label className="stack tight"><span className="row between"><span>値段</span><b className="num">{price}円</b></span><input type="range" min={400} max={1200} step={20} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label><label className="stack tight"><span className="row between"><span>仕入れる数</span><b className="num">{buy}個</b></span><input type="range" min={0} max={260} step={5} value={buy} onChange={(e) => setBuy(Number(e.target.value))} /></label>
      <dl className="kv num"><dt>売れそうな数（予想）</dt><dd>約{guess}個</dd><dt>売れる在庫</dt><dd>{s.stock + buy}個</dd><dt>仕入れ代</dt><dd>{yen(buy * L.vc)}（1個{L.vc}円）</dd><dt>固定費</dt><dd>{yen(L.fixed)}</dd></dl><Btn kind="main" wide onClick={go}>この計画で売る</Btn></div>}
    {ph === 'result' && r && <div className="stack"><table className="tbl num"><tbody><tr><th>売上</th><td>{r.sold}個　＋{yen(r.sales)}</td></tr><tr><th>仕入れ代</th><td>−{yen(r.buyCost)}</td></tr><tr><th>保管費</th><td>−{yen(r.hold)}（残り{r.stock}個）</td></tr><tr><th>固定費</th><td>−{yen(r.fixed)}</td></tr></tbody></table><p>{r.want > r.sold ? `${r.want - r.sold}人が買えずに帰りました。売り逃しです。` : r.stock > 0 ? `${r.stock}個が残り、次の期に持ち越します。` : 'ちょうど売り切れました。'}</p>{!m.won && <Btn kind="main" wide onClick={next}>{q < 3 && s.cash >= 0 ? '次の期へ' : '決算を見る'}</Btn>}</div>}
    {ph === 'over' && !m.won && <Btn kind="main" wide onClick={() => { setQ(0); setS(init); setPh('event'); setNote(null); setFlub(0); m.clear(); }}>春からやり直す</Btn>}
  </MiniFrame>;
}
