import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BANK, getQ } from '../data/bank';
import { AREA } from '../data/areas';
import { CONCEPTS } from '../data/concepts';
import { ENEMY } from '../data/enemies';
import { ITEMS, type Effects } from '../data/items';
import { DIFF_NAMES, type AreaId, type Difficulty, type QArea, type Question } from '../data/types';
import { BALANCE, levelFromXp } from '../config/balance';
import { BARRIER_GAME, EP_MAX, addFx, breakBarrier, deal, foeDamage, makeFoe, moveOf, newBattle, power, resolve, revive, useAbility, type Battle as B, type Card, type Report } from '../engine/battle';
import { dueIds, pickQuestions, type Answer } from '../engine/learning';
import { genFor } from '../engine/generate';
import { newSeed, pick } from '../engine/util';
import { abilitiesOf, heroFx } from '../store/actions';
import { act, useHold } from '../store/store';
import { bgm, se } from '../audio/audio';
import { GAMES } from '../games';
import { Btn, Confirm, Icon, Meter, Sheet, Sprite, useSave } from './bits';
import { AVATARS } from '../art/sprites';
import { COMPANION_BY } from '../data/items';
import { MemoButton } from './Memo';
import { Scene } from './Scene';
import { QuestionPanel } from './Question';

export interface BattleEnd { win: boolean; b: B; wrong: string[]; ms: number }
const KIND = { atk: ['攻撃', 'sword'], def: ['ガード', 'shield'], fix: ['修復', 'repair'] } as const;
interface P { foe: string; area: AreaId; min: Difficulty; max: Difficulty; mode: 'battle' | 'dive'; order?: number; hp?: number; extra?: Effects[]; onEnd: (r: BattleEnd) => void; onQuit: () => void; tip?: boolean }
export function BattleView({ foe, area, min, max, mode, order, hp, extra = [], onEnd, onQuit, tip }: P) {
  useHold();
  const save = useSave(), t0 = useRef(performance.now()), E = ENEMY[foe], wrong = useRef<string[]>([]);
  const draw = useCallback((b: B): Question[] => {
    const s = act().save, r = Math.random, areas = area === 'final' ? undefined : [area as QArea];
    const opt = { areas, min, max, r }; let qs: Question[] = [];
    if (mode === 'dive') { const seen = Object.keys(s.srs).map((id) => getQ(id)?.area); const open = [...new Set(seen.filter((x): x is QArea => !!x))]; qs = dueIds(s).filter((id) => !b.used.includes(id)).map(getQ).filter((q): q is Question => !!q).slice(0, 2); if (open.length) opt.areas = open; }
    const ex = new Set([...b.used, ...qs.map((q) => q.id)]);
    let more = pickQuestions(BANK, s, 3 - qs.length, { ...opt, exclude: ex }); if (more.length < 3 - qs.length) more = pickQuestions(BANK, s, 3 - qs.length, { ...opt, exclude: new Set(b.used.slice(-3)) });
    qs = [...qs, ...more];
    if (r() < 0.35) { const g = genFor(pick(r, opt.areas ?? (['binary', 'cpu', 'project'] as QArea[])), r, max); if (g && g.diff >= Math.min(min, 3)) qs[2] = g; }
    return qs.filter(Boolean);
  }, [area, min, max, mode]);
  const [b, setB] = useState<B>(() => { const s = act().save, n = newBattle(makeFoe(foe, order ?? AREA[area].order), levelFromXp(s.player.xp).level, addFx(heroFx(s), ...extra), hp); return deal(n, draw(n), Math.random); });
  const [card, setCard] = useState<Card | null>(null), [rep, setRep] = useState<Report | null>(null), [ph, setPh] = useState<'hand' | 'q' | 'anim' | 'gate' | 'down' | 'win'>('hand'), [bag, setBag] = useState(false), [quit, setQuit] = useState(false), [note, setNote] = useState(tip ? 'カードを1枚選びます。問題に正解すると、カードの効果が出ます。' : `${E.name}が立ちはだかった。`);
  const seed = useMemo(newSeed, []), gate = BARRIER_GAME[area], G = GAMES[gate[0]], abil = abilitiesOf(save), boss = E.tier === 'boss';
  useEffect(() => { bgm(boss ? 'boss' : 'battle'); return () => bgm(''); }, [boss]);
  useEffect(() => { scrollTo(0, 0); }, [ph]);
  const timer = useRef(0); useEffect(() => () => clearTimeout(timer.current), []);
  const apply = (a: Answer) => {
    const [n, r] = resolve(b, card!, a); if (!a.ok || a.tries > 1) wrong.current.push(card!.q.id);
    setRep(r); setB(n); setCard(null); setPh('anim'); se(r.dealt ? 'hit' : r.taken ? 'hurt' : 'tap');
    setNote([r.dealt ? `${r.weak ? '弱点をついた！ ' : ''}${r.dealt}のダメージ。` : '', r.shielded ? `ガードを${r.shielded}重ねた。` : '', r.healed ? `体力が${r.healed}戻った。` : '', !a.ok ? 'カードは不発だった。' : '', r.foeMove ? `${E.name}の「${r.foeMove}」。${r.blocked ? `${r.blocked}を防ぎ、` : ''}${r.taken ? `${r.taken}のダメージを受けた。` : '無傷でしのいだ！'}` : '', r.barrierUp ? 'バリアが張られた！ 装置を直せば破れる。' : ''].join(''));
    timer.current = window.setTimeout(() => {
      setRep(null);
      if (r.win) { setPh('win'); se(boss ? 'boss' : 'clear'); timer.current = window.setTimeout(() => onEnd({ win: true, b: n, wrong: wrong.current, ms: performance.now() - t0.current }), boss ? 1500 : 900); }
      else if (r.down) setPh('down'); else { setB(deal(n, draw(n), Math.random)); setPh('hand'); }
    }, 1000);
  };
  const cast = (id: string) => { const n = useAbility(b, id); if (!n) return; se('level'); setB(id === 'ping' ? deal(n, draw(n), Math.random) : n); setNote(`アビリティ「${abil.find((x) => x.id === id)!.name}」を使った。`); setBag(false); };
  const use = (id: string) => { if ((save.inventory.items[id] ?? 0) < 1) return; act().set((s) => ({ ...s, inventory: { ...s.inventory, items: { ...s.inventory.items, [id]: s.inventory.items[id] - 1 } } })); setB(id === 'i_patch' ? { ...b, hp: Math.min(b.max, b.hp + 20) } : id === 'i_coffee' ? { ...b, ep: Math.min(EP_MAX, b.ep + 2) } : { ...b, memo: true }); se('coin'); setNote(id === 'i_patch' ? '体力が20戻った。' : id === 'i_coffee' ? 'EPが2増えた。' : '次の問題は、ヒントを見ても威力が下がらない。'); setBag(false); };
  const f = b.foe, mv = moveOf(f);
  const usable = (id: string) => (id === 'i_patch' ? b.hp < b.max : id === 'i_coffee' ? b.ep < EP_MAX : !b.memo);
  return <div className={`battle split ${ph === 'q' || ph === 'gate' ? 'asking' : ''}`} style={{ ['--area' as string]: AREA[area].color }}>
    <div className="arena"><Scene area={area} battle lit={0.6} />
      <div className="foebar"><div className="row between small"><span className="dot">{E.name}<span className="muted">　{E.title}</span></span><span className="num">{f.hp}/{f.max}</span></div><Meter v={f.hp} max={f.max} color="var(--danger)" label={`${E.name}の体力`} seg /></div>
      <button type="button" className="iconbtn" aria-label="バトルをやめる" style={{ position: 'absolute', right: 6, top: 'calc(6px + var(--sat))', zIndex: 5, background: 'rgba(11,20,48,.86)' }} onClick={() => setQuit(true)}><Icon n="cross" /></button>
      <MemoButton style={{ position: 'absolute', right: 6, top: 'calc(56px + var(--sat))', zIndex: 5, background: 'rgba(11,20,48,.86)' }} />
      <div className={`hero ${rep?.dealt ? 'lunge' : ''} ${rep?.taken ? 'shake' : ''}`}><Sprite id={AVATARS[save.player.avatar]} /><Sprite id={COMPANION_BY[save.player.companion]?.sprite ?? 'bot_pico'} />{rep && rep.taken > 0 && <span className="pop" style={{ left: '20%', top: '-14%', color: '#ff9d9d' }}>−{rep.taken}</span>}{rep && rep.healed > 0 && <span className="pop" style={{ left: '20%', top: '-14%', color: '#7df0b4' }}>＋{rep.healed}</span>}</div>
      <div className={`foe ${E.tier} ${rep?.dealt ? 'shake' : ''}`} style={{ opacity: ph === 'win' ? 0 : 1, transition: 'opacity .6s steps(6)' }}><Sprite id={foe} flash={!!rep?.dealt} />{f.barrier && <span className="barrier" />}{rep && rep.dealt > 0 && <span className="pop" style={{ left: '28%', top: '-8%', color: rep.weak ? 'var(--gold)' : '#fff' }}>{rep.dealt}</span>}</div>
      <div className={`intent ${f.wait <= 1 ? 'now' : ''}`}>{f.wait <= 1 ? 'このあと' : `あと${f.wait}手で`}「{mv.name}」 {foeDamage(f)}</div>
    </div>
    <div className="deck"><div className="stack">
      <div className="herobar"><div className="row between wrap" style={{ gap: 4 }}><span className="dot num">体力 {b.hp}/{b.max}{b.shield > 0 && <span style={{ color: '#8fc8ff' }}>　ガード {b.shield}</span>}</span><span className="row" style={{ gap: 6 }}><span className="small dot">EP</span><span className="ep" role="img" aria-label={`EP ${b.ep}`}>{Array.from({ length: EP_MAX }, (_, i) => <i key={i} className={i < b.ep ? 'on' : ''} />)}</span></span></div><Meter v={b.hp} max={b.max} color={b.hp < b.max * 0.3 ? 'var(--danger)' : 'var(--emerald)'} label="自分の体力" seg /></div>
      {ph !== 'q' && <p className="dot" role="status" style={{ minHeight: '3.3em' }}>{note}{b.combo > 1 && ph === 'hand' && <span className="gold">　{b.combo}連続正解中</span>}{b.boost > 1 && <span className="gold">　次の効果{b.boost}倍</span>}</p>}
      {ph === 'hand' && <>
        {f.barrier && <Btn wide icon="wrench" className="on" onClick={() => setPh('gate')}>「{G.name}」の装置を直してバリアを破る</Btn>}
        <div className="hand">{b.hand.map((c, i) => { const p = power(b, c); return <button key={c.q.id + i} type="button" className={`card k-${c.kind}`} onClick={() => { se('tap'); setCard(c); setPh('q'); }}><span className="face"><Icon n={KIND[c.kind][1]} /></span><span><strong>{KIND[c.kind][0]}{p.weak && <span className="gold small">　弱点</span>}</strong><span className="small muted">{CONCEPTS[c.q.concept]?.name}・{DIFF_NAMES[c.q.diff]}</span></span><span className="pw num" aria-label={`効果${p.v}`}>{p.v}</span></button>; })}</div>
        <div className="row"><Btn sm icon="bolt" onClick={() => setBag(true)}>アビリティと道具</Btn>{b.eliminate > 0 && <span className="small">次の問題で選択肢を{b.eliminate}つ消す</span>}</div>
      </>}
      {ph === 'q' && card && <QuestionPanel key={card.q.id + b.turns} q={card.q} mode={mode} freeHint={b.freeHint + (b.memo ? 9 : 0)} eliminate={b.eliminate} nextLabel="戦いに戻る" onNext={apply} />}
      {ph === 'gate' && <div className="stack"><div className="row between"><h2>{G.name}</h2><Btn sm kind="ghost" onClick={() => setPh('hand')}>あとで直す</Btn></div><p className="small muted">直さなくても戦えますが、与えるダメージが3割に減ります。</p><Suspense fallback={<p className="muted">装置を起動しています…</p>}><G.C level={gate[1]} seed={seed} onSolve={() => { const [n, d] = breakBarrier(b); setB(n); setPh('hand'); se('hit'); setNote(`バリアが砕けた！ ${E.name}に${d}のダメージ。動きも1手おくれた。`); act().set((s) => ({ ...s, stats: { ...s.stats, miniClears: s.stats.miniClears + 1 } })); }} /></Suspense></div>}
      {ph === 'down' && <div className="panel stack" style={{ ['--bd' as string]: 'var(--gold)' }}><h2>{mode === 'dive' ? '体力が尽きた' : 'システムが一時停止した'}</h2><p>{mode === 'dive' ? '通信をつないで、地上へ引き上げます。集めたものは持ち帰れます。' : '負けても失うものはありません。相手の体力はそのままで、続きから再起動できます。'}</p>{mode === 'dive' ? <Btn kind="main" wide onClick={() => onEnd({ win: false, b, wrong: wrong.current, ms: performance.now() - t0.current })}>地上へ戻る</Btn> : <><Btn kind="main" wide icon="repair" onClick={() => { const n = revive(b); setB(deal(n, draw(n), Math.random)); setPh('hand'); se('level'); setNote('再起動した。力がたまっていて、次の効果は2倍になる。'); }}>再起動する（体力{Math.round(BALANCE.battle.reviveRate * 100)}%で再開）</Btn><Btn wide onClick={onQuit}>いったん引き返す</Btn></>}</div>}
      {ph === 'win' && <p className="verdict ok"><Icon n="check" />{E.name}を修復した！</p>}
    </div></div>
    {bag && <Sheet title="アビリティと道具" onClose={() => setBag(false)}><p className="small muted">EPは、正解するたびに1たまります。いまのEP：{b.ep}</p>
      {abil.length === 0 && <p>エリアのボスを修復すると、アビリティを覚えます。</p>}
      <div className="stack tight">{abil.map((a) => <button key={a.id} type="button" className="chip" style={{ textAlign: 'left' }} disabled={!useAbility(b, a.id)} onClick={() => cast(a.id)}>{a.name}<span className="gold">　EP {a.ep}</span><br /><span className="small" style={{ fontFamily: 'var(--read)' }}>{a.desc}</span></button>)}</div>
      <h3>道具</h3><div className="stack tight">{ITEMS.map((x) => <button key={x.id} type="button" className="chip" style={{ textAlign: 'left' }} disabled={!(save.inventory.items[x.id] > 0) || !usable(x.id)} onClick={() => use(x.id)}>{x.name}<span className="gold">　×{save.inventory.items[x.id] ?? 0}</span><br /><span className="small" style={{ fontFamily: 'var(--read)' }}>{x.desc}</span></button>)}</div></Sheet>}
    {quit && <Confirm title="バトルをやめますか？" body="この戦いは最初からになります。解いた問題の記録と経験値は残ります。" yes="やめる" onYes={onQuit} onNo={() => setQuit(false)} />}
  </div>;
}
