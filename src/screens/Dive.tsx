import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AREAS } from '../data/areas';
import { ENEMY } from '../data/enemies';
import { BALANCE, levelFromXp } from '../config/balance';
import { DIVE_EVENTS, NODE_NAMES, RELIC_BY, choicesAt, newDive, relicChoices, type DiveNode } from '../engine/dive';
import { addFx } from '../engine/battle';
import { dueIds, pickQuestions } from '../engine/learning';
import { newSeed, rng } from '../engine/util';
import { BANK } from '../data/bank';
import { areaOpen, endDive, heroFx, type Gain } from '../store/actions';
import type { DiveRun } from '../store/schema';
import { act } from '../store/store';
import { bgm, se } from '../audio/audio';
import { Shell } from '../ui/Shell';
import { BattleView } from '../ui/Battle';
import { QuestionPanel } from '../ui/Question';
import { GainList } from '../ui/Fx';
import { Btn, Confirm, Icon, Meter, Sprite, useSave } from '../ui/bits';
import { Scene } from '../ui/Scene';
import type { QArea } from '../data/types';

const IC: Record<DiveNode['kind'], string> = { battle: 'sword', elite: 'boss', event: 'compass', chest: 'chest', rest: 'coffee', core: 'boss' };
export default function Dive() {
  const s = useSave(), go = useNavigate(), d = s.dive, F = BALANCE.dungeon.floors;
  const [node, setNode] = useState<DiveNode | null>(null), [relic, setRelic] = useState(false), [note, setNote] = useState(''), [quiz, setQuiz] = useState<{ c: number; q: ReturnType<typeof pickQuestions>[number] } | null>(null), [end, setEnd] = useState<{ clear: boolean; gains: Gain[] } | null>(null), [quit, setQuit] = useState(false);
  useEffect(() => { if (!node || node.kind === 'event') bgm('final'); }, [node]); useEffect(() => { scrollTo(0, 0); }, [node, end, relic]);
  const upd = (p: Partial<DiveRun>) => act().set((x) => ({ ...x, dive: { ...x.dive!, ...p } }));
  const unlocked = AREAS.filter((a) => a.id !== 'final' && areaOpen(s, a.id)).flatMap((a) => [...a.mob, a.mid]);
  const areas = AREAS.filter((a) => a.id !== 'final' && areaOpen(s, a.id)).map((a) => a.id as QArea);
  const finish = (clear: boolean) => { const o = act().run((x) => endDive(x, clear)); setNode(null); setEnd({ clear, gains: o?.gains ?? [] }); se(clear ? 'boss' : 'clear'); };
  const advance = (p: Partial<DiveRun> = {}) => { const cur = act().save.dive!; setNode(null); setNote(''); setRelic(false); setQuiz(null); if (cur.floor + 1 >= F) { upd({ ...p, floor: F }); finish(true); } else upd({ ...p, floor: cur.floor + 1, path: [...cur.path, node?.kind ?? ''] }); };
  if (end) return <Shell title="深層ダイブ" nav={false}><div className="stack"><div className="banner" style={{ height: 190 }}><Scene area="final" lit={end.clear ? 1 : 0.4} /><div className="cap"><h2>{end.clear ? '深層を踏破した！' : '地上に戻った'}</h2></div></div><p>{end.clear ? '最深部の障害を直しました。次に潜るときは、また別の地形になっています。' : '途中まででも、集めたものは無駄になりません。'}</p><div className="panel"><GainList gains={end.gains} /></div><Btn kind="main" wide onClick={() => setEnd(null)}>もう一度潜る準備をする</Btn><Btn wide onClick={() => go('/home')}>拠点に戻る</Btn></div></Shell>;
  if (!d) return <Shell title="深層ダイブ" back="/menu"><div className="stack">
    <div className="banner" style={{ height: 200 }}><Scene area="final" lit={0.7} /><div className="cap"><h2>潜るたびに地形が変わる</h2></div></div>
    <p>7つの階層を降りる、1回10〜15分の挑戦です。道を選び、遺物を集めて、いちばん深い場所の障害を直しましょう。復習の時期が来た問題が優先して出ます。</p>
    <ul className="stack tight"><li>・体力は階層をまたいで引き継ぎます。</li><li>・体力が尽きても、集めたコインと経験値は持ち帰れます。</li><li>・途中でやめても、次に開いたときに続きから潜れます。</li></ul>
    <p className="small">復習の時期が来た問題：{dueIds(s).length}問　踏破した回数：{s.stats.diveClears}回</p>
    <Btn kind="main" wide icon="dive" onClick={() => act().set((x) => ({ ...x, dive: newDive(newSeed(), BALANCE.battle.heroHp + levelFromXp(x.player.xp).level - 1 + heroFx(x).hp) }))}>潜る</Btn></div></Shell>;
  const fxs = d.relics.map((r) => RELIC_BY[r]?.fx), maxHp = d.maxHp + addFx(...fxs).hp;
  if (node?.foe && !relic) return <BattleView key={d.floor} foe={node.foe} area={AREAS.find((a) => [...a.mob, a.mid].includes(node.foe!))!.id} order={2 + d.floor} min={1} max={5} mode="dive" hp={d.hp} extra={fxs.filter(Boolean)} onQuit={() => setNode(null)} onEnd={(r) => { if (!r.win) { finish(false); return; } upd({ hp: r.b.hp, coins: d.coins + 10 }); if (node.kind === 'battle') advance({ hp: r.b.hp, coins: d.coins + 10 }); else if (node.kind === 'core') advance({ hp: r.b.hp, coins: d.coins + 40 }); else setRelic(true); }} />;
  const giveRelic = relicChoices(d);
  return <Shell title={`深層 ${d.floor + 1}階`} nav={false} back="/home"><div className="stack">
    <div className="banner" style={{ height: 140 }}><Scene area="final" lit={0.3 + d.floor * 0.1} /></div>
    <div className="row" aria-label={`${F}階のうち${d.floor + 1}階`}>{Array.from({ length: F }, (_, i) => <span key={i} style={{ flex: 1, height: 10, background: i < d.floor ? 'var(--emerald)' : i === d.floor ? 'var(--gold)' : 'var(--panel)' }} />)}</div>
    <div className="stack tight"><span className="dot num">体力 {d.hp}/{maxHp}　集めたコイン {d.coins}</span><Meter v={d.hp} max={maxHp} color="var(--emerald)" label="体力" seg /></div>
    {d.relics.length > 0 && <div className="row wrap" style={{ gap: 6 }}>{d.relics.map((r) => <span key={r} className="tag">{RELIC_BY[r]?.name}：{RELIC_BY[r]?.desc}</span>)}</div>}
    {relic ? <><h2>遺物を1つ選ぶ</h2>{giveRelic.map((r) => <button key={r.id} type="button" className="card" style={{ ['--k' as string]: 'var(--gold)' }} onClick={() => { se('chest'); const cur = act().save.dive!; advance({ relics: [...cur.relics, r.id], hp: r.fx.hp ? cur.hp + r.fx.hp : cur.hp }); }}><span className="face"><Icon n="gem" /></span><span><strong>{r.name}</strong><span className="small muted">{r.desc}</span></span></button>)}{!giveRelic.length && <Btn kind="main" onClick={() => advance()}>先へ進む</Btn>}</>
      : node?.kind === 'event' ? (() => { const e = DIVE_EVENTS[node.event!]; const take = (i: number, ok = true) => { const c = e.choices[i], cur = act().save.dive!; if (!ok) { setNote('うまくいかなかった。けれど、解き方は身についた。'); setQuiz(null); return; } upd({ hp: Math.max(1, Math.min(maxHp, cur.hp + (c.hp ?? 0))), coins: cur.coins + (c.coins ?? 0) }); setQuiz(null); if (c.relic) setRelic(true); else setNote(c.note); }; return quiz ? <QuestionPanel q={quiz.q} mode="dive" onNext={(x) => take(quiz.c, x.ok)} /> : note ? <><p className="mission">{note}</p><Btn kind="main" wide onClick={() => advance()}>先へ進む</Btn></> : <><p className="mission">{e.text}</p>{e.choices.map((c, i) => <Btn key={c.t} wide onClick={() => { if (c.quiz) setQuiz({ c: i, q: pickQuestions(BANK, s, 1, { areas, max: 4, r: rng(newSeed()) })[0] }); else take(i); }}>{c.t}</Btn>)}</>; })()
        : <><h2>道を選ぶ</h2>{choicesAt(d, unlocked).map((n, i) => <button key={i} type="button" className="card" style={{ ['--k' as string]: n.kind === 'elite' || n.kind === 'core' ? 'var(--danger)' : n.foe ? '#f08a6a' : 'var(--cyan)' }} onClick={() => { se('tap'); if (n.kind === 'rest') { const h = Math.min(maxHp, d.hp + Math.round(maxHp * 0.3)); act().say(`休んで、体力が${h - d.hp}戻った。`); setNode(n); advance({ hp: h }); } else { setNode(n); if (n.kind === 'chest') setRelic(true); } }}><span className="face"><Icon n={IC[n.kind]} /></span><span><strong>{NODE_NAMES[n.kind][0]}{n.foe && `：${ENEMY[n.foe].name}`}</strong><span className="small muted">{NODE_NAMES[n.kind][1]}</span></span>{n.foe && <Sprite id={n.foe} h={42} />}</button>)}<Btn kind="ghost" onClick={() => setQuit(true)}>ここで引き上げる</Btn></>}
    {quit && <Confirm title="引き上げますか？" body="ここまでに集めたコインと経験値を受け取って、地上に戻ります。" yes="引き上げる" onYes={() => { setQuit(false); finish(false); }} onNo={() => setQuit(false)} />}
  </div></Shell>;
}
