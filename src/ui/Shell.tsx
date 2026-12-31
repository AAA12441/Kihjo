import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { levelFromXp } from '../config/balance';
import { dueIds } from '../engine/learning';
import type { AreaId } from '../data/types';
import { Icon, useSave } from './bits';
import { MemoButton } from './Memo';
import { Scene } from './Scene';

const NAV = [['/home', 'home', '拠点'], ['/map', 'map', '世界地図'], ['/review', 'bug', '復習'], ['/codex', 'book', '図鑑'], ['/menu', 'menu', 'メニュー']];
export function Shell({ title, back, nav = true, wide, children, bare, scene }: { scene?: AreaId; title: string; back?: string | (() => void); nav?: boolean; wide?: boolean; bare?: boolean; children: ReactNode }) {
  const s = useSave(), go = useNavigate(), due = dueIds(s).length;
  return <div className={`shell ${nav ? 'nav' : ''}`}>
    {scene && <div className="gamebg" aria-hidden="true"><Scene area={scene} lit={0.75} /></div>}
    <header className="top">
      {back && <button type="button" className="iconbtn" aria-label="戻る" onClick={() => (typeof back === 'string' ? go(back) : back())}><Icon n="back" /></button>}
      <h1 style={{ paddingLeft: back ? 0 : 8 }}>{title}</h1>
      <div className="wallet"><span aria-label={`レベル${levelFromXp(s.player.xp).level}`}>Lv.{levelFromXp(s.player.xp).level}</span><span className="gold num" aria-label={`${s.player.coins}コイン`}><Icon n="coin" />{s.player.coins}</span></div>
      <MemoButton />
    </header>
    <main className={bare ? '' : `main ${wide ? 'wide' : ''}`}>{children}</main>
    {nav && <nav className="bottom" aria-label="メインメニュー"><div className="brand" aria-hidden="true">CODE<br />QUEST</div>{NAV.map(([to, ic, n]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}><Icon n={ic} /><span>{n}</span>{to === '/review' && due > 0 && <span className="badge" aria-label={`復習${due}問`}>{due > 99 ? '99+' : due}</span>}</NavLink>)}</nav>}
  </div>;
}
