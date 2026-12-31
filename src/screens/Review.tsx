import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AREA, AREAS } from '../data/areas';
import { BANK, getQ } from '../data/bank';
import type { AreaId, QArea, Question } from '../data/types';
import { dueIds, pickQuestions } from '../engine/learning';
import { genFor } from '../engine/generate';
import { addDays, dayKey, shuffle } from '../engine/util';
import { bgm, se } from '../audio/audio';
import { Shell } from '../ui/Shell';
import { QuestionPanel } from '../ui/Question';
import { Btn, Icon, Meter, Sprite, useSave } from '../ui/bits';

interface Set_ { title: string; qs: Question[]; foe: string }
export default function Review() {
  const s = useSave(), go = useNavigate(), [sp] = useSearchParams(), key = sp.toString();
  const [run, setRun] = useState<Set_ | null>(null), [i, setI] = useState(0), [ok, setOk] = useState<boolean[]>([]);
  useEffect(() => { bgm('home'); }, []);
  const start = (x: Set_) => { if (!x.qs.length) return; setRun(x); setI(0); setOk([]); scrollTo(0, 0); };
  const area = (a: AreaId, extra: Partial<Parameters<typeof pickQuestions>[3]> = {}) => { const qs = pickQuestions(BANK, s, 7, { areas: [a as QArea], r: Math.random, ...extra }), g = [0, 1, 2].map(() => genFor(a as QArea, Math.random)).filter((q): q is Question => !!q); start({ title: AREA[a].name, qs: shuffle(Math.random, [...qs, ...g]).slice(0, 10), foe: AREA[a].mob[0] }); };
  useEffect(() => {
    const a = sp.get('area') as AreaId | null, ex = sp.get('exam'); if (a && AREA[a] && a !== 'final') area(a); else if (sp.get('subject') === 'B') start({ title: '科目B', qs: pickQuestions(BANK, s, 5, { subject: 'B', r: Math.random }), foe: 'loopworm' });
    else if (ex) { const e = s.exams.find((x) => x.id === ex); if (e) start({ title: '模試のまちがい直し', qs: e.answers.filter((x) => !x.ok).map((x) => getQ(x.q)).filter((q): q is Question => !!q), foe: 'deathmarch' }); }
    else setRun(null); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const due = dueIds(s), dueQ = due.map(getQ).filter((q): q is Question => !!q);
  if (run) {
    const done = i >= run.qs.length, n = ok.filter(Boolean).length;
    if (done) return <Shell title="復習の結果" back="/review" nav={false}><div className="stack"><div className="row"><Sprite id={run.foe} h={90} /><div><h2>{n}/{run.qs.length} を自力で修復</h2><p className="small muted">1回目で正解した数です。</p></div></div><p>{n === run.qs.length ? 'どれもしっかり思い出せました。次の復習は、もっと先でも大丈夫です。' : 'まちがえた問題は、今日のうちにもう一度出てきます。思い出す練習が、いちばん記憶に残ります。'}</p>
      {dueIds(s).length > 0 && <Btn kind="main" wide onClick={() => start({ title: '再発した障害', qs: dueIds(s).map(getQ).filter((q): q is Question => !!q).slice(0, 10), foe: 'bitbug' })}>残りの障害を修復する（{dueIds(s).length}件）</Btn>}<Btn wide onClick={() => { setRun(null); go('/review'); }}>復習の一覧に戻る</Btn><Btn wide onClick={() => go('/home')}>拠点に戻る</Btn></div></Shell>;
    const q = run.qs[i];
    return <Shell title={`${run.title}　${i + 1}/${run.qs.length}`} back={() => { setRun(null); go('/review'); }} nav={false}><div className="stack"><Meter v={i} max={run.qs.length} label="進み" seg color="var(--emerald)" /><QuestionPanel key={q.id + i} q={q} mode="review" recall={(s.srs[q.id]?.box ?? 0) >= 2} onDone={(a) => setOk([...ok, a.ok && a.tries === 1])} onNext={() => { setI(i + 1); scrollTo(0, 0); }} nextLabel={i + 1 === run.qs.length ? '結果を見る' : '次の問題'} /></div></Shell>;
  }
  const today = dayKey(), wrongs = Object.entries(s.srs).filter(([id, e]) => e.lapses > 0 && e.box <= 2 && getQ(id)).sort((a, b) => b[1].lapses - a[1].lapses).map(([id]) => getQ(id)!);
  const by = AREAS.filter((a) => a.id !== 'final').map((a) => ({ a, n: dueQ.filter((q) => q.area === a.id).length })).filter((x) => x.n);
  const ahead = [1, 3, 7].map((d) => [d, Object.values(s.srs).filter((e) => e.due > today && e.due <= addDays(today, d)).length] as const);
  return <Shell title="復習"><div className="two"><div className="stack">
    <div className="panel stack" style={{ ['--bd' as string]: due.length ? 'var(--gold)' : undefined }}><h2>{due.length ? `再発した障害が${due.length}件` : 'いまは、再発した障害がありません'}</h2>
      <p className="small muted">直した障害も、時間がたつと忘れて再発します。当日・1日・3日・7日・14日・30日と、間隔を広げながら確かめます。</p>
      {due.length > 0 ? <Btn kind="main" wide icon="repair" onClick={() => start({ title: '再発した障害', qs: dueQ.slice(0, 10), foe: 'bitbug' })}>まとめて修復する（{Math.min(10, due.length)}問）</Btn> : <p className="small">これから：{ahead.map(([d, n]) => `${d}日以内に${n}問`).join('、')}</p>}
      {by.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(98px,1fr))', gap: 6 }}>{by.map(({ a, n }) => <button key={a.id} type="button" className="chip" style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '8px 2px', textAlign: 'center' }} onClick={() => { se('tap'); start({ title: a.name, qs: dueQ.filter((q) => q.area === a.id).slice(0, 10), foe: a.mob[0] }); }}><Sprite id={a.mob[0]} h={44} /><span className="small">{a.name}</span><b className="num">{n}件</b></button>)}</div>}</div>
    <div className="stack tight"><h2>目的から選ぶ</h2><ul className="list">
      <li><button type="button" className="item" disabled={!wrongs.length} onClick={() => start({ title: '苦手つぶし', qs: wrongs.slice(0, 10), foe: 'regressor' })}><Icon n="lens" /><span className="grow">苦手つぶし<br /><span className="small muted">{wrongs.length ? `よくまちがえる問題から${Math.min(10, wrongs.length)}問` : 'まちがえた問題がたまると選べます'}</span></span></button></li>
      <li><button type="button" className="item" onClick={() => start({ title: '全分野ミックス', qs: pickQuestions(BANK, s, 10, { subject: 'A', r: Math.random }), foe: 'rootshade' })}><Icon n="compass" /><span className="grow">全分野ミックス<br /><span className="small muted">いろいろな分野を混ぜて10問。見分ける力がつきます</span></span></button></li>
      <li><button type="button" className="item" onClick={() => start({ title: '科目B', qs: pickQuestions(BANK, s, 5, { subject: 'B', r: Math.random }), foe: 'loopworm' })}><Icon n="book" /><span className="grow">科目Bに集中<br /><span className="small muted">擬似言語と情報セキュリティの長文を5問</span></span></button></li></ul></div></div>
    <div className="stack tight"><h2>分野から選ぶ</h2><ul className="list">{AREAS.filter((a) => a.id !== 'final').map((a) => <li key={a.id}><button type="button" className="item" onClick={() => area(a.id)}><span style={{ width: 12, height: 34, background: a.color }} /><span className="grow">{a.topic}<br /><span className="small muted">{a.name}</span></span></button></li>)}</ul></div>
  </div></Shell>;
}
