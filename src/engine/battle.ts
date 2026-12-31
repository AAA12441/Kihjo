/** 戦闘の計算。画面から切り離した純粋関数で、状態を受け取り新しい状態を返す。 */
import { BALANCE } from '../config/balance';
import type { AreaId, Difficulty, Question } from '../data/types';
import { AREA } from '../data/areas';
import { ENEMY } from '../data/enemies';
import { ABILITY_BY, type Effects } from '../data/items';
import { shuffle, type Rng } from './util';

export type CardKind = 'atk' | 'def' | 'fix';
export interface Card { kind: CardKind; q: Question }
export interface Foe { id: string; hp: number; max: number; atk: number; move: number; wait: number; barrier: boolean; barrierUsed: boolean }
export interface Battle {
  hp: number; max: number; shield: number; ep: number; combo: number; boost: number; freeHint: number; eliminate: number; memo: boolean;
  foe: Foe; hand: Card[]; used: string[]; turns: number; mistakes: number; hints: number; revived: number; fx: Required<Effects>;
}
export interface Report { dealt: number; healed: number; shielded: number; weak: boolean; combo: number; foeMove?: string; taken: number; blocked: number; win: boolean; down: boolean; barrierUp: boolean }
export const EP_MAX = 6;
export const noFx = (): Required<Effects> => ({ hp: 0, atk: 0, guard: 0, repair: 0, xp: 0, coin: 0, hint: 0, ep: 0 });
export const addFx = (...list: (Effects | undefined)[]) => { const o = noFx(); for (const f of list) if (f) for (const k of Object.keys(f) as (keyof Effects)[]) o[k] += f[k] ?? 0; return o; };
export const moveOf = (f: Foe) => { const m = ENEMY[f.id].moves; return m[f.move % m.length]; };
export const foeDamage = (f: Foe) => Math.max(1, Math.round(f.atk * moveOf(f).rate));

export function makeFoe(id: string, order: number, boss = ENEMY[id].tier): Foe {
  const e = ENEMY[id], base = BALANCE.battle.enemy[boss], s = 1 + BALANCE.battle.areaScale * (order - 1);
  const hp = Math.round(base.hp * s);
  return { id, hp, max: hp, atk: base.atk * s, move: 0, wait: e.moves[0].wait, barrier: false, barrierUsed: e.tier !== 'boss' };
}
export function newBattle(foe: Foe, level: number, fx: Required<Effects>, hp?: number): Battle {
  const max = BALANCE.battle.heroHp + BALANCE.battle.hpPerLevel * (level - 1) + fx.hp;
  return { hp: Math.min(max, hp ?? max), max, shield: 0, ep: Math.min(EP_MAX, fx.ep), combo: 0, boost: 1, freeHint: fx.hint, eliminate: 0, memo: false, foe, hand: [], used: [], turns: 0, mistakes: 0, hints: 0, revived: 0, fx };
}
/** 3枚の手札。攻撃は必ず1枚以上入り、残りは体力に応じて変わる。 */
export function deal(b: Battle, qs: Question[], r: Rng): Battle {
  const kinds: CardKind[] = b.hp < b.max * 0.55 ? ['atk', 'def', 'fix'] : r() < 0.5 ? ['atk', 'atk', 'def'] : ['atk', 'def', 'fix'];
  return { ...b, hand: shuffle(r, qs.slice(0, 3)).map((q, i) => ({ kind: kinds[i] ?? 'atk', q })) };
}
const base = (b: Battle, k: CardKind) => (k === 'atk' ? BALANCE.battle.attack + b.fx.atk : k === 'def' ? BALANCE.battle.guard + b.fx.guard : BALANCE.battle.repair + b.fx.repair);
export function power(b: Battle, c: Card, o: { tries: number; hints: number } = { tries: 1, hints: 0 }) {
  const B = BALANCE.battle;
  const rate = (o.tries > 1 ? B.secondTryRate : 1) * (o.hints > 0 && !b.memo ? B.hintRate : 1) * (1 + Math.min(B.comboMax, b.combo * B.comboStep)) * b.boost;
  const weak = c.kind === 'atk' && ENEMY[b.foe.id].weak.includes(c.q.concept);
  let v = (base(b, c.kind) + B.attackPerDifficulty * (c.q.diff - 1)) * rate * (weak ? B.weakRate : 1);
  if (c.kind === 'atk' && b.foe.barrier) v *= 0.3;
  return { v: Math.max(1, Math.round(v)), weak };
}
/** 解答の結果を適用し、敵の行動まで進める */
export function resolve(b0: Battle, c: Card, a: { ok: boolean; tries: number; hints: number }): [Battle, Report] {
  const b: Battle = { ...b0, foe: { ...b0.foe }, used: [...b0.used, c.q.id], turns: b0.turns + 1, hints: b0.hints + a.hints };
  const rep: Report = { dealt: 0, healed: 0, shielded: 0, weak: false, combo: 0, taken: 0, blocked: 0, win: false, down: false, barrierUp: false };
  if (a.ok) {
    const { v, weak } = power(b0, c, a);
    if (c.kind === 'atk') { rep.dealt = Math.min(v, b.foe.hp); b.foe.hp -= rep.dealt; rep.weak = weak; }
    else if (c.kind === 'def') { b.shield += v; rep.shielded = v; }
    else { rep.healed = Math.min(v, b.max - b.hp); b.hp += rep.healed; b.shield += Math.round((v - rep.healed) / 2); }
    b.ep = Math.min(EP_MAX, b.ep + 1);
    b.combo = a.tries === 1 ? b.combo + 1 : 0;
  } else { b.combo = 0; b.mistakes++; }
  if (a.ok && a.tries > 1) b.mistakes++;
  rep.combo = b.combo; b.boost = 1; b.memo = false; b.eliminate = 0; b.freeHint = b.fx.hint;
  if (b.foe.hp <= 0) { rep.win = true; return [b, rep]; }
  if (!b.foe.barrierUsed && b.foe.hp <= b.foe.max / 2) { b.foe.barrier = true; b.foe.barrierUsed = true; rep.barrierUp = true; }
  b.foe.wait--;
  if (b.foe.wait <= 0) {
    const dmg = foeDamage(b.foe), block = Math.min(b.shield, dmg); rep.foeMove = moveOf(b.foe).name;
    rep.blocked = block; b.shield = 0; rep.taken = dmg - block; b.hp = Math.max(0, b.hp - rep.taken);
    b.foe.move++; b.foe.wait = moveOf(b.foe).wait; rep.down = b.hp <= 0;
  }
  return [b, rep];
}
export const revive = (b: Battle): Battle => ({ ...b, hp: Math.round(b.max * BALANCE.battle.reviveRate), revived: b.revived + 1, shield: 0, boost: 2 });
export const breakBarrier = (b: Battle): [Battle, number] => { const d = Math.min(b.foe.hp - 1, Math.round(b.foe.max * 0.12)); return [{ ...b, foe: { ...b.foe, barrier: false, hp: b.foe.hp - d, wait: b.foe.wait + 1 } }, d]; };
export function useAbility(b: Battle, id: string): Battle | null {
  const a = ABILITY_BY[id]; if (!a || b.ep < a.ep) return null; const n = { ...b, ep: b.ep - a.ep };
  switch (a.kind) {
    case 'hint': return { ...n, freeHint: n.freeHint + a.power };
    case 'eliminate': return n.eliminate ? null : { ...n, eliminate: a.power };
    case 'boost': return n.boost > 1 ? null : { ...n, boost: a.power };
    case 'delay': return { ...n, foe: { ...n.foe, wait: n.foe.wait + a.power } };
    case 'shield': return { ...n, shield: n.shield + a.power };
    case 'heal': return n.hp >= n.max ? null : { ...n, hp: Math.min(n.max, n.hp + a.power) };
    case 'reroll': return n;
  }
}
export const starsOf = (mistakes: number) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

/** ボスのバリアを破る装置 */
export const BARRIER_GAME: Record<AreaId, [string, number]> = { binary: ['bits', 6], logic: ['circuit', 6], cpu: ['cpu', 6], algo: ['robot', 5], network: ['net', 4], database: ['sql', 3], security: ['guard', 2], dev: ['bughunt', 3], project: ['project', 1], service: ['ops', 2], strategy: ['biz', 1], final: ['circuit', 6] };
export const areaOrder = (a: AreaId) => AREA[a].order;
export type { Difficulty };
