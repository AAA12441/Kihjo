import { useEffect, useState } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { AREA, AREAS, STAGES } from '../data/areas';
import { BANK } from '../data/bank';
import { drawMap, MAP_POS } from '../art/scene';
import { BALANCE } from '../config/balance';
import { mastery } from '../engine/learning';
import { areaLit, areaOpen, clearedAreas, nextStage, stageOpen } from '../store/actions';
import { bgm, se } from '../audio/audio';
import type { AreaId, QArea } from '../data/types';
import { Shell } from '../ui/Shell';
import { Scene, useCanvas } from '../ui/Scene';
import { Btn, Icon, Meter, Sprite, Stars, useSave } from '../ui/bits';
import { Talk } from '../ui/Talk';

const useWide = () => { const q = '(min-width: 768px)', [w, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return w; };
export function WorldMap() {
  const s = useSave(), go = useNavigate(), wide = useWide(), kind = wide ? 'wide' : 'tall', [sel, setSel] = useState<AreaId>(() => AREA[nextStage(s).split('-')[0] as AreaId].id), a = AREA[sel], open = areaOpen(s, sel);
  const st = Object.fromEntries(AREAS.map((x) => [x.id, { open: areaOpen(s, x.id), lit: areaLit(s, x.id) }]));
  const ref = useCanvas((c, w, h, t) => drawMap(c, kind, w, h, t, AREAS.map((x) => x.id), st, sel), wide ? 2.4 : 2, [kind, sel, s.stages]);
  useEffect(() => { bgm('home'); if (!wide) document.getElementById(`m-${sel}`)?.scrollIntoView({ block: 'center' }); /* 初回だけ */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Shell title={`世界地図　復旧 ${clearedAreas(s)}/12`} bare><div style={{ ['--area' as string]: a.color, padding: 0 }}>
    <div className="world"><canvas ref={ref} className="pix" style={{ aspectRatio: wide ? '420 / 230' : '195 / 640' }} aria-hidden="true" />
      {AREAS.map((x, i) => { const [px, py] = MAP_POS[kind][i], o = st[x.id]; return <button key={x.id} id={`m-${x.id}`} type="button" aria-pressed={sel === x.id} aria-label={`${x.name}${o.open ? ` 復旧度${Math.round(o.lit * 100)}%` : ' まだ行けません'}`} style={{ left: `${px * 100}%`, top: `${py * 100}%`, width: wide ? '15%' : '42%', height: wide ? '20%' : '11.5%' }} onClick={() => { se('tap'); setSel(x.id); }} onDoubleClick={() => o.open && go(`/area/${x.id}`)}><span>{x.name}</span></button>; })}</div>
    <div className="main" style={{ paddingBlock: 0, position: 'sticky', bottom: wide ? 8 : 'calc(var(--nav) + var(--sab) + 4px)', zIndex: 10 }}><div className="panel area" style={{ background: 'var(--deep)', padding: 12 }}><div className="row between"><h2 style={{ color: a.color }}>{a.name}</h2><span className="small num">{Math.round(areaLit(s, sel) * 100)}%</span></div><p className="small">{a.topic}</p>{open ? <div className="row" style={{ marginTop: 6 }}><Btn kind="main" className="grow" onClick={() => go(`/area/${sel}`)}>{a.name}へ行く</Btn></div> : <p className="small muted row" style={{ marginTop: 4 }}><Icon n="lock" />{sel === 'final' ? 'ほかの11エリアをすべて復旧すると、道がつながります。' : clearedAreas(s) ? '手前のエリアを復旧すると、道がつながります。' : 'まずは、バイナリ平原のボスを修復しましょう。'}</p>}</div></div>
  </div></Shell>;
}
const KI: Record<string, string> = { tutorial: 'hint', mini: 'wrench', battle: 'sword', chest: 'chest', mid: 'bug', boss: 'boss', hidden: 'key' };
export function AreaScreen() {
  const { id = '' } = useParams(), s = useSave(), go = useNavigate(), a = AREA[id as AreaId], [talk, setTalk] = useState(false);
  useEffect(() => { if (a) bgm(a.id); scrollTo(0, 0); }, [a]);
  if (!a || !areaOpen(s, a.id)) return <Navigate to="/map" replace />;
  if (talk) return <Talk area={a.id} lit={areaLit(s, a.id)} lines={[...a.intro, ...(s.story.includes(`${a.id}-mid`) ? a.midTalk : []), ...(s.story.includes(`${a.id}-boss`) ? a.bossTalk : []), ...(s.story.includes(`${a.id}-end`) ? a.ending : [])]} onEnd={() => setTalk(false)} />;
  const lit = areaLit(s, a.id), fin = a.id === 'final', m = fin ? 0 : mastery(s, a.id as QArea, BANK), hid = fin ? clearedAreas(s) === 12 : m >= BALANCE.hiddenMastery, cur = STAGES.find((x) => x.area === a.id && x.kind !== 'hidden' && !s.stages[x.id]?.clears)?.id;
  return <Shell title={a.name} back="/map"><div className="two" style={{ ['--area' as string]: a.color }}>
    <div className="stack"><div className="banner" style={{ height: 'clamp(180px, 34vh, 330px)', margin: '-16px -13px 0' }}><Scene area={a.id} lit={lit} /><Sprite id={a.npcSprite} className="npcstand" /></div>
      <p>{lit >= 1 ? a.restored : a.tagline}</p>
      <div className="stack tight"><div className="row between small"><span>エリアの復旧</span><span className="num">{Math.round(lit * 100)}%</span></div><Meter v={lit * 100} max={100} color={a.color} label="復旧度" seg />{!fin && <><div className="row between small"><span>この分野の習熟度（ゲーム内の目安）</span><span className="num">{m}%</span></div><Meter v={m} max={100} color="var(--gold)" label="習熟度" /></>}</div>
      <div className="row wrap"><Btn sm onClick={() => setTalk(true)}>{a.npc}と話す</Btn>{!fin && s.stats.answered > 0 && <Btn sm onClick={() => go(`/review?area=${a.id}`)}>この分野を解き直す</Btn>}</div></div>
    <div className="path">{STAGES.filter((x) => x.area === a.id).map((x) => { const done = !!s.stages[x.id]?.clears, open = stageOpen(s, x.id, hid || done), hidden = x.kind === 'hidden'; return <button key={x.id} type="button" className={`node ${done ? 'done' : ''} ${open ? 'open' : ''} ${cur === x.id ? 'next' : ''}`} disabled={!open} onClick={() => { se('tap'); go(`/stage/${x.id}`); }}><span className="pin"><Icon n={open ? KI[x.kind] : 'lock'} /></span><span><strong className="dot">{hidden && !open ? '？？？' : x.name}</strong><br /><span className="small muted">{hidden && !open ? (fin ? '世界をすべて復旧すると現れます' : `ボスを修復し、習熟度が${BALANCE.hiddenMastery}%になると現れます`) : x.note}</span></span>{done ? <Stars n={s.stages[x.id].stars} /> : cur === x.id ? <span className="tag a">次はここ</span> : null}</button>; })}</div>
  </div></Shell>;
}
