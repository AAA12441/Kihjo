import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AREA, AREAS } from '../data/areas';
import { CONCEPTS } from '../data/concepts';
import { ENEMIES } from '../data/enemies';
import { TERMS } from '../data/terms';
import { act } from '../store/store';
import { Shell } from '../ui/Shell';
import { Fig } from '../ui/Question';
import { Sheet, Sprite, T, Tabs, useSave } from '../ui/bits';

type K = 'term' | 'how' | 'foe';
export default function Codex() {
  const s = useSave(), [sp, setSp] = useSearchParams(), tab = (sp.get('tab') as K) || 'term', area = sp.get('area') ?? '', [w, setW] = useState(''), [c, setC] = useState<string | null>(null), [f, setF] = useState<string | null>(null);
  const put = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  const terms = useMemo(() => TERMS.filter((t) => (!area || t.area === area) && (!w || (t.t + t.d + (t.alias ?? []).join()).toLowerCase().includes(w.toLowerCase()))), [area, w]);
  const con = c ? CONCEPTS[c] : null, foe = f ? ENEMIES.find((e) => e.id === f)! : null;
  return <Shell title="図鑑" wide><div className="stack">
    <Tabs label="図鑑の種類" v={tab} on={(k) => put('tab', k)} tabs={[['term', `用語 ${s.seenTerms.length}/${TERMS.length}`], ['how', 'しくみ'], ['foe', `障害 ${Object.keys(s.foes).length}/${ENEMIES.length}`]]} />
    {tab !== 'foe' && <div className="row wrap"><label className="grow" style={{ minWidth: 200 }}><span className="sr">分野</span><select value={area} onChange={(e) => put('area', e.target.value)}><option value="">すべての分野</option>{AREAS.filter((a) => a.id !== 'final').map((a) => <option key={a.id} value={a.id}>{a.topic}</option>)}</select></label>{tab === 'term' && <label className="grow" style={{ minWidth: 200 }}><span className="sr">用語をさがす</span><input type="search" placeholder="用語をさがす" value={w} onChange={(e) => setW(e.target.value)} /></label>}</div>}
    {tab === 'term' && (terms.length ? <ul className="list cols">{terms.map((t) => <li key={t.t}><button type="button" className="item" onClick={() => act().openTerm(t.t)}><span style={{ width: 8, alignSelf: 'stretch', background: s.seenTerms.includes(t.t) ? AREA[t.area].color : 'var(--panel)' }} /><span className="grow"><b>{t.t}</b><br /><span className="small muted">{t.d.length > 42 ? t.d.slice(0, 42) + '…' : t.d}</span></span></button></li>)}</ul> : <p>「{w}」に合う用語はありません。短い言葉で探してみてください。</p>)}
    {tab === 'how' && <ul className="list cols">{Object.entries(CONCEPTS).filter(([, x]) => !area || x.area === area).map(([k, x]) => <li key={k}><button type="button" className="item" onClick={() => setC(k)}><span style={{ width: 8, alignSelf: 'stretch', background: AREA[x.area].color }} /><span className="grow">{x.name}<br /><span className="small muted">{AREA[x.area].topic}</span></span></button></li>)}</ul>}
    {tab === 'foe' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(100px,1fr))', gap: 8 }}>{ENEMIES.map((e) => { const n = s.foes[e.id]; return <button key={e.id} type="button" className="chip" style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: 10 }} disabled={!n} onClick={() => setF(e.id)}><span style={{ filter: n ? undefined : 'brightness(0)' }}><Sprite id={e.id} h={62} /></span><span className="small">{n ? e.name : '？？？'}</span></button>; })}</div>}
    {con && <Sheet title={con.name} onClose={() => setC(null)}><p><T>{con.easy}</T></p>{con.fig && <Fig f={con.fig} />}<p className="hint">{con.analogy}</p><h3>試験での注意点</h3><p><T>{con.exam}</T></p></Sheet>}
    {foe && <Sheet title={foe.name} onClose={() => setF(null)}><div className="row" style={{ alignItems: 'flex-end' }}><Sprite id={foe.id} h={110} /><div><p className="dot">{foe.title}</p><p className="small muted">修復した回数：{s.foes[foe.id]}回</p></div></div><p>{foe.desc}</p><p><b>弱点</b>　{foe.weak.map((x) => CONCEPTS[x]?.name).filter(Boolean).join('、')}</p></Sheet>}
  </div></Shell>;
}
