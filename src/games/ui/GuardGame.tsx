import { useMemo, useState } from 'react';
import { CONTROLS, DEFEND, INCIDENT, MAILS, defend } from '../logic/guard';
import { rng, shuffle } from '../../engine/util';
import { se } from '../../audio/audio';
import { Btn } from '../../ui/bits';
import { MiniFrame, useMini, type MiniProps } from './mini';

export default function GuardGame(p: MiniProps) { return p.level === 2 ? <Defend {...p} /> : p.level === 3 ? <Incident {...p} /> : <Mails {...p} />; }
function Mails({ level, onSolve }: MiniProps) {
  const L = MAILS[level], m = useMini(), [i, setI] = useState(0), [ph, setPh] = useState<'judge' | 'clue' | 'done'>('judge'), x = L[i];
  const judge = (bad: boolean) => { if (bad !== x.bad) { m.fail(bad ? 'これは安全な便りです。急がせたり、秘密を聞き出したりしていないか、もう一度読みましょう。' : 'これは危険な便りです。アドレスと、求められていることを見直しましょう。'); return; } se('ok'); if (x.bad) { setPh('clue'); m.info('そのとおり、あやしい便りです。いちばんの決め手になる一文を選びましょう。'); } else { setPh('done'); m.info(x.why); } };
  const clue = (k: number) => { if (k === x.clue) { se('ok'); setPh('done'); m.info(`決め手は「${x.clueText}」こと。${x.why}`); } else m.fail('そこも気になりますが、もっと直接、大切なものを渡すように求めている文があります。'); };
  const next = () => { if (i === L.length - 1) m.win('急がせる、内密にさせる、秘密の情報を求める。この3つがそろったら、便りの中の連絡先は使わず、いつもの電話番号などで確かめましょう。'); else { setI(i + 1); setPh('judge'); m.clear(); } };
  return <MiniFrame m={m} story={`城門に届いた便りを1通ずつ確かめる（${i + 1}/${L.length}）。あやしい便りは、決め手も見抜こう。`} hint={level === 1 ? ['差出人の名前ではなく、アドレスを見ます。', '暗証番号や金券の番号を求めていないか、確かめましょう。'] : ['アドレスの1文字ちがいに注意しましょう。', '確認コードやお金の振込先は、便りだけで判断しません。']} onSolve={onSolve}>
    <div className="panel stack" style={{ background: '#eef2fb', color: '#17213f', ['--bd' as string]: '#9fb2dc', gap: 8 }}><p className="small">差出人：<b>{x.from}</b><br />アドレス：<span style={{ fontFamily: 'ui-monospace, monospace' }}>{x.addr}</span></p><h3>{x.subj}</h3>{x.body.map((b, k) => (ph === 'clue' ? <button key={k} type="button" className="chip" style={{ background: '#fff', color: '#17213f', textAlign: 'left', fontFamily: 'var(--read)' }} onClick={() => clue(k)}>{b}</button> : <p key={k}>{b}</p>))}</div>
    {ph === 'judge' && <div className="row"><Btn className="grow" onClick={() => judge(false)}>安全</Btn><Btn kind="warn" className="grow" onClick={() => judge(true)}>あやしい</Btn></div>}
    {ph === 'done' && !m.won && <Btn kind="main" wide onClick={next}>{i === L.length - 1 ? '見張りを終える' : '次の便り'}</Btn>}
  </MiniFrame>;
}
function Defend({ onSolve, seed }: MiniProps) {
  const m = useMini(), [on, setOn] = useState<string[]>([]), [res, setRes] = useState<ReturnType<typeof defend> | null>(null), list = useMemo(() => shuffle(rng(seed + 3), CONTROLS), [seed]), cost = defend(on).cost;
  const go = () => { const r = defend(on); setRes(r); if (r.damage <= DEFEND.limit) m.win('4つの脅威すべてに、効く対策を当てられました。費用をかけるだけでなく、「どの脅威に効くか」で選ぶのがリスク対応です。'); else m.fail(`被害が${r.damage}出ました。止められなかった攻撃に効く対策を探しましょう。`); };
  return <MiniFrame m={m} story={`今夜、4種類の攻撃が来るという情報が入った。予算${DEFEND.budget}の中で対策を選び、被害を0にしよう。`} hint={['対策ごとに「どの攻撃を止めるか」を考えます。効かない対策も混ざっています。', 'ランサムウェアで暗号化されたとき、頼りになるのは何でしょう。', '多要素認証、切り離したバックアップ、プログラムの修正、権限の棚卸し。合計でちょうど10です。']} onSolve={onSolve}>
    <ul className="stack tight">{defend(on).hits.map(({ t }) => { const h = res?.hits.find((x) => x.t.id === t.id); return <li key={t.id} className="mission" style={{ borderColor: h ? (h.by ? 'var(--emerald)' : 'var(--danger)') : 'var(--line)' }}><b>{t.name}</b><br /><span className="small muted">{t.desc}</span>{h && <p className="small">{h.by ? `防いだ：${h.by.name}。${h.by.why}` : `防げなかった（被害${t.dmg}）`}</p>}</li>; })}</ul>
    <p className="dot">使った予算 {cost}/{DEFEND.budget}</p>
    <div className="stack tight">{list.map((c) => { const s = on.includes(c.id); return <button key={c.id} type="button" className="chip" style={{ textAlign: 'left' }} aria-pressed={s} disabled={!!m.won || (!s && cost + c.cost > DEFEND.budget)} onClick={() => { se('toggle'); setOn(s ? on.filter((x) => x !== c.id) : [...on, c.id]); setRes(null); m.clear(); }}>{s ? '配備中　' : ''}{c.name}（費用{c.cost}）{res && s && !c.stops.length && <><br /><span className="small">{c.why}</span></>}</button>; })}</div>
    {!m.won && <Btn kind="main" wide icon="shield" disabled={!on.length} onClick={go}>夜を迎える</Btn>}
  </MiniFrame>;
}
function Incident({ onSolve, seed }: MiniProps) {
  const m = useMini(), [pick, setPick] = useState<number[]>([]), [ph, setPh] = useState(0), [n, setN] = useState(0), mix = useMemo(() => shuffle(rng(seed + 5), INCIDENT.steps.map((_, i) => i)), [seed]);
  const check = () => { const bad = INCIDENT.log.map((l, i) => (l.bad ? i : -1)).filter((i) => i >= 0); if (bad.length === pick.length && bad.every((i) => pick.includes(i))) { se('ok'); setPh(1); m.info('退職者のIDで社外から入り、ファイルを暗号化しています。不正アクセスとランサムウェアの疑いです。'); } else m.fail('選び方がちがいます。社外からの接続や、ふだん起きない大量の操作に注目しましょう。'); };
  const step = (i: number) => { if (i === n) { se('ok'); m.info(INCIDENT.steps[i].why); if (n + 1 === INCIDENT.steps.length) m.win('報告 → 隔離 → 調査と証拠の保全 → 復旧 → 再発防止。あわてて電源を切ったり、証拠を消したりしないことが大切です。'); setN(n + 1); } else m.fail(`「${INCIDENT.steps[i].t}」は、もっと後です。今いちばん先にすべきことは何でしょう。`); };
  return <MiniFrame m={m} story={ph === 0 ? '共有フォルダが読めなくなった。記録の中から、おかしな行をすべて選ぼう。' : '対応を、正しい順に進めよう。'} hint={ph === 0 ? ['おかしな行は2つあります。', '「社外」「退職者」「大量」という言葉が手がかりです。'] : ['まず報告。次に、広がりを止めます。', '復旧は、記録の保全と原因の調査の後です。']} onSolve={onSolve}>
    <div className="stack tight">{INCIDENT.log.map((l, i) => <button key={i} type="button" className="chip" style={{ textAlign: 'left', fontFamily: 'ui-monospace, monospace', whiteSpace: 'pre-wrap' }} aria-pressed={pick.includes(i)} disabled={ph > 0} onClick={() => { se('toggle'); setPick(pick.includes(i) ? pick.filter((x) => x !== i) : [...pick, i]); m.clear(); }}>{l.t} {l.m}</button>)}</div>
    {ph === 0 ? <Btn kind="main" wide onClick={check}>この行を報告する</Btn> : <><ol className="stack tight">{INCIDENT.steps.slice(0, n).map((s, i) => <li key={i} className="mission" style={{ borderColor: 'var(--emerald)' }}>{i + 1}．{s.t}</li>)}</ol>{!m.won && <div className="stack tight">{mix.filter((i) => i >= n).map((i) => <button key={i} type="button" className="chip" style={{ textAlign: 'left' }} onClick={() => step(i)}>{INCIDENT.steps[i].t}</button>)}</div>}</>}
  </MiniFrame>;
}
