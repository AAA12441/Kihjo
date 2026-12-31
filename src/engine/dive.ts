/** 深層ダイブ：種（seed）から毎回ちがう7階層を作る。 */
import type { DiveRun } from '../store/schema';
import { BALANCE } from '../config/balance';
import type { Effects } from '../data/items';
import { ENEMIES } from '../data/enemies';
import { pick, rng, shuffle } from './util';

export type NodeKind = 'battle' | 'elite' | 'event' | 'chest' | 'rest' | 'core';
export interface DiveNode { kind: NodeKind; foe?: string; event?: number }
export const NODE_NAMES: Record<NodeKind, [string, string]> = { battle: ['障害反応', '戦って進む'], elite: ['強い障害反応', '手ごわいが、遺物が手に入る'], event: ['だれかの痕跡', '何が起きるかは、行ってみてから'], chest: ['補給箱', '遺物を1つ選べる'], rest: ['静かな部屋', '体力を30%回復する'], core: ['深層の核', '最後の障害'] };
export interface Relic { id: string; name: string; desc: string; fx: Effects }
export const RELICS: Relic[] = [
  { id: 'r_blade', name: '折れた矢印', desc: '攻撃の威力 +4', fx: { atk: 4 } }, { id: 'r_edge', name: '高電圧のコイル', desc: '攻撃の威力 +7', fx: { atk: 7 } },
  { id: 'r_wall', name: '二重の壁', desc: 'ガードの厚さ +6', fx: { guard: 6 } }, { id: 'r_salve', name: '復元ポイント', desc: '回復量 +6', fx: { repair: 6 } },
  { id: 'r_heart', name: '予備電源', desc: '最大体力 +12', fx: { hp: 12 } }, { id: 'r_clock', name: '先読みの時計', desc: 'バトル開始時のEP +2', fx: { ep: 2 } },
  { id: 'r_note', name: '赤ペンの注釈', desc: '威力を落とさず使えるヒント +1', fx: { hint: 1 } }, { id: 'r_mix', name: '万能アダプタ', desc: '攻撃・ガード・回復 +2', fx: { atk: 2, guard: 2, repair: 2 } },
  { id: 'r_coin', name: '磁気を帯びた硬貨', desc: 'コイン +30%', fx: { coin: 0.3 } }, { id: 'r_book', name: '濡れた教科書', desc: '経験値 +15%', fx: { xp: 0.15 } },
];
export const RELIC_BY = Object.fromEntries(RELICS.map((r) => [r.id, r]));
export interface DiveEvent { text: string; choices: { t: string; quiz?: boolean; hp?: number; coins?: number; relic?: boolean; note: string }[] }
export const DIVE_EVENTS: DiveEvent[] = [
  { text: '壊れかけの端末が、問題を1つだけ映している。', choices: [{ t: '問題に答えて、直してみる', quiz: true, relic: true, note: '端末が息を吹き返し、奥の棚が開いた。' }, { t: '部品だけもらう', coins: 15, note: '使える部品を15コインで引き取ってもらった。' }] },
  { text: '高電圧の柵の向こうに、遺物が見える。', choices: [{ t: '手を伸ばす（体力 −10）', hp: -10, relic: true, note: 'しびれたけれど、遺物を手に入れた。' }, { t: 'やめておく', hp: 4, note: '深呼吸して、体力が4戻った。' }] },
  { text: '迷子の配達ロボが、荷札の計算で困っている。', choices: [{ t: '計算を手伝う', quiz: true, coins: 40, note: 'お礼に40コインもらった。' }, { t: '道だけ教える', hp: 6, note: 'お茶を分けてくれた。体力が6戻った。' }] },
  { text: '床に、書きかけの設計メモが落ちている。', choices: [{ t: '続きを考える', quiz: true, hp: 14, note: '考えがまとまり、気力がわいた。体力が14戻った。' }, { t: '拾って持ち帰る', coins: 20, note: '資料室が20コインで買い取ってくれる。' }] },
];
export const newDive = (seed: number, maxHp: number): DiveRun => ({ seed, floor: 0, hp: maxHp, maxHp, relics: [], path: [], coins: 0 });
export function choicesAt(run: DiveRun, unlocked: string[]): DiveNode[] {
  const f = run.floor, r = rng(run.seed + f * 7919), mobs = ENEMIES.filter((e) => e.tier === 'mob' && unlocked.includes(e.id)).map((e) => e.id), mids = ENEMIES.filter((e) => e.tier === 'mid' && unlocked.includes(e.id)).map((e) => e.id);
  if (f >= BALANCE.dungeon.floors - 1) return [{ kind: 'core', foe: pick(r, mids) }];
  const battle = (): DiveNode => ({ kind: 'battle', foe: pick(r, mobs) });
  if (f === 0) return [battle(), battle()];
  const pool: DiveNode[] = [battle(), { kind: 'event', event: Math.floor(r() * DIVE_EVENTS.length) }, f % 2 ? { kind: 'chest' } : { kind: 'rest' }, f >= 2 ? { kind: 'elite', foe: pick(r, mids) } : battle()];
  // 戦わない道だけが並ばないように、必ず1つは戦闘を入れる
  const rest = shuffle(r, pool.slice(1)).slice(0, 2);
  return shuffle(r, [pool[0], ...rest]);
}
export const relicChoices = (run: DiveRun) => shuffle(rng(run.seed + run.floor * 131 + 7), RELICS.filter((x) => !run.relics.includes(x.id))).slice(0, 3);
