import { useHold } from '../store/store';
import { useEffect, useState } from 'react';
import { AREA, type Line } from '../data/areas';
import { ENEMY } from '../data/enemies';
import type { AreaId } from '../data/types';
import { AVATARS } from '../art/sprites';
import { se } from '../audio/audio';
import { Btn, Sprite, motionOff, useSave } from './bits';
import { Scene } from './Scene';

/** 会話。画面のどこを押しても進み、いつでも飛ばせる */
export function Talk({ area, lines, lit = 0, onEnd, boss }: { area: AreaId; lines: Line[]; lit?: number; boss?: string; onEnd: () => void }) {
  useHold();
  const a = AREA[area], s = useSave(), [i, setI] = useState(0), [n, setN] = useState(motionOff() ? 999 : 0), l = lines[i], full = n >= l.t.length;
  useEffect(() => { if (full) return; const t = setInterval(() => setN((x) => x + 2), 40); return () => clearInterval(t); }, [i, full]);
  const next = () => { if (!full) { setN(999); return; } se('tap'); if (i + 1 >= lines.length) onEnd(); else { setI(i + 1); setN(motionOff() ? 999 : 0); } };
  const hasBoss = l.who === 'boss' || lines.slice(0, i).some((x) => x.who === 'boss'), other = l.who === 'boss' ? boss ?? a.boss : a.npcSprite;
  const name = l.who === 'npc' ? `${a.npc}（${a.npcRole}）` : l.who === 'hero' ? s.player.name : l.who === 'boss' ? ENEMY[boss ?? a.boss]?.name : 'システム';
  return <div className="talk" style={{ ['--area' as string]: a.color }} onClick={next}>
    <Scene area={area} lit={lit} />
    <Btn sm kind="ghost" className="skip" onClick={(e) => { e.stopPropagation(); onEnd(); }}>会話を飛ばす</Btn>
    <div className="who"><Sprite id={AVATARS[s.player.avatar]} className={l.who === 'hero' ? '' : 'dim'} /><Sprite id={other} className={l.who === 'npc' || l.who === 'boss' ? '' : hasBoss ? 'dim' : 'dim'} /></div>
    <div className="box"><div><h2 style={{ color: a.color }}>{name}</h2><p aria-hidden={!full}>{l.t.slice(0, n)}</p><span className="sr" role="status">{l.t}</span><div className="row between"><span className="small muted num">{i + 1}/{lines.length}</span><Btn sm onClick={(e) => { e.stopPropagation(); next(); }}>{i + 1 >= lines.length && full ? '進む' : '次へ'}</Btn></div></div></div>
  </div>;
}
