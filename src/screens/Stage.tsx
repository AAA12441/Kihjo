import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AREA, KIND_NAMES, STAGE } from '../data/areas';
import { BANK, getQ } from '../data/bank';
import { ENEMY } from '../data/enemies';
import { BALANCE } from '../config/balance';
import { mastery } from '../engine/learning';
import { starsOf } from '../engine/battle';
import { newSeed } from '../engine/util';
import { areaLit, clearStage, stageOpen, type Gain } from '../store/actions';
import { act } from '../store/store';
import { bgm } from '../audio/audio';
import { GAMES } from '../games';
import type { QArea } from '../data/types';
import { Shell } from '../ui/Shell';
import { BattleView } from '../ui/Battle';
import { Talk } from '../ui/Talk';
import { Burst, Chest, GainList } from '../ui/Fx';
import { Scene } from '../ui/Scene';
import { Btn, Sheet, Stars, useSave } from '../ui/bits';
import { Explain, orderOf } from '../ui/Question';

export default function Stage() { const { id = '' } = useParams(); return <Runner key={id} id={id} />; }
function Runner({ id }: { id: string }) {
  const st = STAGE[id], s = useSave(), go = useNavigate(), a = st && AREA[st.area], seed = useMemo(newSeed, []), t0 = useRef(performance.now());
  const storyKey = st && (st.index === 0 ? 'intro' : st.kind === 'mid' ? 'mid' : st.kind === 'boss' ? 'boss' : ''), first = st && storyKey && !s.story.includes(`${st.area}-${storyKey}`);
  const [ph, setPh] = useState<'talk' | 'play' | 'chest' | 'ending' | 'result'>(first ? 'talk' : 'play');
  const [res, setRes] = useState<{ stars: number; gains: Gain[]; wrong: string[]; lit0: number; first: boolean } | null>(null), [look, setLook] = useState<string | null>(null);
  const [allowed] = useState(() => !!st && stageOpen(s, id, st.kind !== 'hidden' || !!s.stages[id] || mastery(s, st.area as QArea, BANK) >= BALANCE.hiddenMastery));
  useEffect(() => { if (st && (ph !== 'play' || st.mini)) bgm(st.area); }, [ph, st]); useEffect(() => { scrollTo(0, 0); }, [ph]);
  if (!st || !allowed) return <Navigate to="/map" replace />;
  const seen = (k: string) => act().set((x) => (x.story.includes(`${st.area}-${k}`) ? null : { ...x, story: [...x.story, `${st.area}-${k}`] }));
  const finish = (stars: number, wrong: string[], extra: Parameters<typeof clearStage>[2]) => {
    const lit0 = areaLit(s, st.area), isFirst = !s.claimed.includes(id), o = act().run((x) => clearStage(x, id, { ...extra, stars }))!;
    setRes({ stars, gains: o.gains, wrong: [...new Set(wrong)], lit0, first: isFirst });
    setPh(st.kind === 'chest' && isFirst ? 'chest' : st.kind === 'boss' && !s.story.includes(`${st.area}-end`) ? 'ending' : 'result');
  };
  if (ph === 'talk') return <Talk area={st.area} lit={areaLit(s, st.area)} boss={st.enemy} lines={storyKey === 'intro' ? a.intro : storyKey === 'mid' ? a.midTalk : a.bossTalk} onEnd={() => { seen(storyKey as string); t0.current = performance.now(); setPh('play'); }} />;
  if (ph === 'ending') return <Talk area={st.area} lit={1} lines={a.ending} onEnd={() => { seen('end'); setPh('result'); }} />;
  if (ph === 'play') {
    if (st.mini) { const G = GAMES[st.mini.game]; return <Shell title={st.name} back={`/area/${st.area}`} nav={false} scene={st.area}><div style={{ ['--area' as string]: a.color }}><Suspense fallback={<p className="muted center">装置を起動しています…</p>}><G.C level={st.mini.level} seed={seed} onSolve={(r) => finish(starsOf(r.mistakes + r.hints), [], { stars: 0, ms: performance.now() - t0.current, mini: true })} /></Suspense></div></Shell>; }
    return <BattleView foe={st.enemy!} area={st.area} min={st.minDiff ?? 1} max={st.maxDiff ?? 6} mode="battle" tip={id === 'binary-2'} onQuit={() => go(`/area/${st.area}`)} onEnd={(r) => finish(starsOf(r.b.mistakes + r.b.revived * 2), r.wrong, { stars: 0, ms: r.ms, clean: r.b.hints === 0, comeback: r.b.revived > 0, foe: st.enemy })} />;
  }
  if (ph === 'chest') return <Chest gains={res!.gains.filter((g) => g.kind !== 'xp')} onDone={() => setPh('result')} />;
  const r = res!, nx = STAGE[`${st.area}-${st.index + 2}`], boss = st.kind === 'boss', lq = look ? getQ(look) : null;
  return <Shell title="結果" nav={false} back={`/area/${st.area}`}><div className="stack" style={{ ['--area' as string]: a.color }}>
    <div className="banner" style={{ height: 190 }}><Scene area={st.area} lit={areaLit(s, st.area)} /><div className="cap"><p className="small">{KIND_NAMES[st.kind]}</p><h2>{st.name}</h2></div></div>
    <div className="row between"><h2 className="gold">{boss ? `${a.name}が復旧した！` : 'クリア！'}<Burst /></h2><Stars n={r.stars} /></div>
    {boss && r.first && <p>{a.restored}</p>}
    {!boss && areaLit(s, st.area) > r.lit0 && <p className="small">このエリアの復旧度が{Math.round(areaLit(s, st.area) * 100)}%になりました。景色に色が戻っていきます。</p>}
    <div className="panel"><GainList gains={r.gains} />{!r.first && <p className="small muted" style={{ marginTop: 8 }}>2回目からは、コインと経験値が少なめになります。</p>}</div>
    {st.enemy && r.stars === 3 && <p className="small">すべて1回目で正解しました。{ENEMY[st.enemy].name}も、もう直りにくい故障ではありません。</p>}
    {r.wrong.length > 0 && <div><h3>見直しておきたい問題</h3><ul className="list">{r.wrong.map((q) => <li key={q}><button type="button" className="item" onClick={() => setLook(q)}><span className="grow">{getQ(q)?.goal}</span><span className="small" style={{ color: 'var(--cyan)' }}>解説を見る</span></button></li>)}</ul><p className="small muted">まちがえた問題は、復習に「再発した障害」として戻ってきます。</p></div>}
    <div className="stack tight">{nx && nx.kind !== 'hidden' ? <Btn kind="main" wide icon="play" onClick={() => go(`/stage/${nx.id}`)}>次へ：{nx.name}</Btn> : <Btn kind="main" wide icon="map" onClick={() => go('/map')}>世界地図で次の行き先を選ぶ</Btn>}<div className="row"><Btn className="grow" onClick={() => go(`/area/${st.area}`)}>エリアに戻る</Btn><Btn className="grow" onClick={() => go('/home')}>拠点で休む</Btn></div></div>
    {lq && <Sheet title="解説" onClose={() => setLook(null)}><p>{lq.q}</p><Explain q={lq} order={orderOf(lq, 0)} /></Sheet>}
  </div></Shell>;
}
