import { useEffect, useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';
import { TERM_BY } from '../data/terms';
import { AREA } from '../data/areas';
import { act, useGame, useHold } from '../store/store';
import { se } from '../audio/audio';
import { Btn, Icon, Sheet, Sprite, T, useSave } from './bits';
import { AVATARS } from '../art/sprites';
import type { Gain } from '../store/actions';
import { GEAR_BY, ITEM_BY, COMPANION_BY } from '../data/items';

export function Burst() { return <span className="burst" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ ['--x' as string]: `${Math.cos(i * 0.35) * (90 + (i % 3) * 40)}px`, ['--y' as string]: `${Math.sin(i * 0.35) * (90 + (i % 4) * 30)}px`, background: i % 3 ? 'var(--gold)' : 'var(--cyan)' }} />)}</span>; }
export function GainList({ gains }: { gains: Gain[] }) {
  return <ul className="stack tight">{gains.map((g, i) => <li key={i} className="row"><span className={g.kind === 'coin' || g.kind === 'xp' ? 'gold' : ''} style={{ fontSize: '1.4rem', display: 'flex' }}>{g.kind === 'companion' ? <Sprite id={COMPANION_BY[g.id!].sprite} h={34} /> : <Icon n={g.kind === 'gear' ? GEAR_BY[g.id!].icon : g.kind === 'item' ? ITEM_BY[g.id!].icon : g.kind === 'coin' ? 'coin' : g.kind === 'xp' ? 'star' : g.kind === 'title' ? 'trophy' : g.kind === 'ability' ? 'bolt' : 'skill'} />}</span><span className="dot">{g.name}</span></li>)}</ul>;
}
/** 宝箱：押すと開く。待たされない */
export function Chest({ gains, onDone }: { gains: Gain[]; onDone: () => void }) { useHold();
  const [open, setOpen] = useState(false);
  return <div className="fx" role="dialog" aria-modal="true" aria-label="宝箱">{!open ? <><h2>宝箱を見つけた</h2><button type="button" style={{ border: 0, background: 'none' }} aria-label="宝箱を開ける" onClick={() => { setOpen(true); se('chest'); }}><Sprite id="dupmimic_box" className="boxart" /></button><p className="dot">押して開ける</p></> : <><Burst /><h2>手に入れたもの</h2><GainList gains={gains} /><Btn kind="main" onClick={onDone}>受け取る</Btn></>}</div>;
}
export function Overlays() {
  const { notices, term, toast, hold } = useGame(), s = useSave(), n = hold > 0 ? undefined : notices[0], t = term ? TERM_BY[term] : null;
  useEffect(() => { if (n?.kind === 'level') se('level'); else if (n) se('chest'); }, [n]);
  return <>
    {n?.kind === 'level' && <div className="fx" role="dialog" aria-modal="true" aria-label="レベルアップ" onClick={() => act().shiftNotice()}><Burst /><Sprite id={AVATARS[s.player.avatar]} h={140} /><h2>レベル{n.level}になった！</h2><p>最大体力が上がり、スキルポイントも増えました。</p><Btn kind="main" autoFocus>続ける</Btn></div>}
    {n?.kind === 'ach' && (() => { const l = notices.flatMap((x) => (x.kind === 'ach' ? ACHIEVEMENTS.filter((a) => a.id === x.id) : [])), coin = l.reduce((k, a) => k + a.coin, 0), done = () => useGame.setState({ notices: notices.filter((x) => x.kind !== 'ach') }); return <div className="fx" role="dialog" aria-modal="true" aria-label="実績" onClick={done}><Burst /><span className="gold" style={{ fontSize: '3.4rem' }}><Icon n="trophy" /></span>{l.length > 1 && <h2>実績を{l.length}個達成！</h2>}<div style={{ maxHeight: '46dvh', overflowY: 'auto' }} className="stack">{l.map((a) => <div key={a.id}><h2>{a.name}</h2><p>{a.desc}{a.title && <><br /><span className="gold">称号「{a.title}」</span></>}</p></div>)}</div><p className="gold">{coin}コイン</p><Btn kind="main" autoFocus>続ける</Btn></div>; })()}
    {t && <Sheet title={t.t} onClose={() => act().openTerm(null)}><p><T>{t.d}</T></p><p className="small muted">{AREA[t.area].topic}{t.alias?.length ? `　別の書き方：${t.alias.join('、')}` : ''}</p></Sheet>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </>;
}
