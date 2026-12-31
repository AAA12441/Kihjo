import type { AreaId } from './types';

/** 装備の効果。どれも「問題を解いた結果」を強めるだけで、解かずに勝てる効果は置かない。 */
export interface Effects { hp?: number; atk?: number; guard?: number; repair?: number; xp?: number; coin?: number; hint?: number; ep?: number }
export type Slot = 'tool' | 'body' | 'chip';
export const SLOT_NAMES: Record<Slot, string> = { tool: 'ツール', body: 'ウェア', chip: 'チップ' };
export interface Gear { id: string; slot: Slot; name: string; desc: string; fx: Effects; price?: number; rare: 1 | 2 | 3; from: string; icon: string }
export const GEAR: Gear[] = [
  { id: 'g_wrench', slot: 'tool', name: '見習いのレンチ', desc: '支給品。手になじむ重さ。', fx: { atk: 1 }, rare: 1, from: '初期装備', icon: 'wrench' },
  { id: 'g_lantern', slot: 'tool', name: '灯台のランタン', desc: '0と1の灯を閉じこめた明かり。', fx: { atk: 2, xp: 0.03 }, rare: 2, from: 'バイナリ平原の宝箱', icon: 'lantern' },
  { id: 'g_solder', slot: 'tool', name: '銀のはんだごて', desc: '神殿の回路を直すための道具。', fx: { atk: 3 }, price: 260, rare: 1, from: 'ショップ', icon: 'solder' },
  { id: 'g_debugger', slot: 'tool', name: 'ステップデバッガ', desc: 'バグの足跡が見えるルーペ。', fx: { atk: 3, hint: 1 }, rare: 3, from: 'アルゴリズムの迷宮の宝箱', icon: 'lens' },
  { id: 'g_hammer', slot: 'tool', name: '職人のハンマー', desc: '境界値を正確に打つ。', fx: { atk: 5 }, rare: 3, from: 'システム開発工房の宝箱', icon: 'hammer' },
  { id: 'g_rootkey', slot: 'tool', name: 'ルートキー', desc: '世界の設計者から託された鍵。', fx: { atk: 7, ep: 1 }, rare: 3, from: 'ルート・コアの宝箱', icon: 'key' },
  { id: 'g_coverall', slot: 'body', name: '作業つなぎ', desc: '支給品。ポケットが多い。', fx: { hp: 4 }, rare: 1, from: '初期装備', icon: 'suit' },
  { id: 'g_apron', slot: 'body', name: '耐熱エプロン', desc: '工業都市の炉にも耐える。', fx: { hp: 8 }, rare: 2, from: 'CPU工業都市の宝箱', icon: 'suit' },
  { id: 'g_raincoat', slot: 'body', name: 'パケットレインコート', desc: '嵐の中でも荷を守る。', fx: { hp: 8, guard: 2 }, price: 420, rare: 2, from: 'ショップ', icon: 'coat' },
  { id: 'g_shieldcoat', slot: 'body', name: '守備隊のコート', desc: '要塞の結界糸で縫われている。', fx: { hp: 10, guard: 4 }, rare: 3, from: 'セキュリティ要塞の宝箱', icon: 'coat' },
  { id: 'g_suit', slot: 'body', name: '交渉人のスーツ', desc: '数字に強くなった気がする。', fx: { hp: 12, coin: 0.15 }, rare: 3, from: '経営戦略都市の宝箱', icon: 'suit' },
  { id: 'g_parity', slot: 'chip', name: 'パリティチップ', desc: '誤りに気づきやすくなる。', fx: { guard: 2 }, price: 120, rare: 1, from: 'ショップ', icon: 'chip' },
  { id: 'g_xorchip', slot: 'chip', name: '排他のチップ', desc: '同じなら0、ちがえば1。', fx: { atk: 2, guard: 1 }, rare: 2, from: '論理回路の神殿の宝箱', icon: 'chip' },
  { id: 'g_compass', slot: 'chip', name: '経路コンパス', desc: 'いつも最短の道を指す。', fx: { ep: 1 }, rare: 2, from: 'ネットワーク群島の宝箱', icon: 'compass' },
  { id: 'g_bookmark', slot: 'chip', name: '索引のしおり', desc: '読んだ場所を忘れない。', fx: { xp: 0.08 }, rare: 2, from: 'データベース図書館の宝箱', icon: 'book' },
  { id: 'g_seal', slot: 'chip', name: '王家の印章', desc: '計画に説得力が出る。', fx: { atk: 2, coin: 0.1 }, rare: 2, from: 'プロジェクト王国の宝箱', icon: 'seal' },
  { id: 'g_pager', slot: 'chip', name: '夜勤のポケベル', desc: '異常にいち早く気づける。', fx: { repair: 3, hp: 4 }, rare: 2, from: 'サービス管理都市の宝箱', icon: 'pager' },
  { id: 'g_repairkit', slot: 'chip', name: '修復モジュール', desc: '復旧の手順が詰まっている。', fx: { repair: 4 }, price: 300, rare: 2, from: 'ショップ', icon: 'chip' },
  { id: 'g_scholar', slot: 'chip', name: '学者のプロセッサ', desc: '覚えたことが定着しやすい。', fx: { xp: 0.12 }, price: 780, rare: 3, from: 'ショップ', icon: 'chip' },
  { id: 'g_dive', slot: 'chip', name: '深層の記憶石', desc: '深層ダイブを踏破した証。', fx: { atk: 3, hp: 6 }, rare: 3, from: '深層ダイブの踏破報酬', icon: 'gem' },
];
export const GEAR_BY = Object.fromEntries(GEAR.map((g) => [g.id, g]));
export const CHEST_GEAR: Record<AreaId, string> = {
  binary: 'g_lantern', logic: 'g_xorchip', cpu: 'g_apron', algo: 'g_debugger', network: 'g_compass', database: 'g_bookmark',
  security: 'g_shieldcoat', dev: 'g_hammer', project: 'g_seal', service: 'g_pager', strategy: 'g_suit', final: 'g_rootkey',
};

export interface Item { id: string; name: string; desc: string; price: number; icon: string }
export const ITEMS: Item[] = [
  { id: 'i_patch', name: '修復パッチ', desc: 'バトル中に体力を20回復する。', price: 40, icon: 'patch' },
  { id: 'i_coffee', name: '濃いコーヒー', desc: 'バトル中に集中(EP)を2得る。', price: 50, icon: 'coffee' },
  { id: 'i_memo', name: '先輩のメモ', desc: '次の問題でヒントを使っても威力が下がらない。', price: 45, icon: 'memo' },
];
export const ITEM_BY = Object.fromEntries(ITEMS.map((x) => [x.id, x]));

export interface Companion { id: string; name: string; sprite: string; desc: string; fx: Effects; from: string; price?: number; grow: string }
export const COMPANIONS: Companion[] = [
  { id: 'c_pico', name: 'ピコ', sprite: 'bot_pico', desc: '拠点で目を覚ました小さなサポートロボット。', fx: { hp: 3 }, from: 'はじめからの仲間', grow: '解いた問題の数だけ目の光が強くなる' },
  { id: 'c_lumen', name: 'ルーメン', sprite: 'bot_lumen', desc: '灯台の火の番をしていた浮遊灯。', fx: { xp: 0.05 }, from: 'バイナリ平原をクリア', grow: '暗い場所ほどよくしゃべる' },
  { id: 'c_volt', name: 'ボルト', sprite: 'bot_volt', desc: '工業都市の検査ロボ。熱いものが好き。', fx: { atk: 2 }, from: 'CPU工業都市をクリア', grow: '磨くほど手際がよくなる' },
  { id: 'c_gull', name: 'カモメ便', sprite: 'bot_gull', desc: '群島の配達ドローン。寄り道が多い。', fx: { coin: 0.15 }, from: 'ネットワーク群島をクリア', grow: '拾い物の目利きが上がる' },
  { id: 'c_aegis', name: 'イージス', sprite: 'bot_aegis', desc: '要塞の盾ロボ。無口だが頼れる。', fx: { guard: 4 }, from: 'セキュリティ要塞をクリア', grow: '守った回数を数えている' },
  { id: 'c_cat', name: 'キャッシュ', sprite: 'bot_cat', desc: '猫型の記憶装置。よく使うものを手元に置く。', fx: { hint: 1 }, price: 900, from: 'ショップ', grow: '最近よく会う人を覚える' },
];
export const COMPANION_BY = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));

/** エリアを直すと覚えるアビリティ。EPは正解すると1たまる。 */
export type AbilityKind = 'eliminate' | 'shield' | 'heal' | 'boost' | 'delay' | 'hint' | 'reroll';
export interface Ability { id: string; area: AreaId; name: string; ep: number; kind: AbilityKind; power: number; desc: string }
export const ABILITIES: Ability[] = [
  { id: 'scan', area: 'binary', name: 'ビットスキャン', ep: 2, kind: 'hint', power: 1, desc: '次の問題のヒントを1つ、威力を落とさずに見る。' },
  { id: 'split', area: 'logic', name: '背理法', ep: 3, kind: 'eliminate', power: 1, desc: '次の問題で誤りの選択肢を1つ消す。' },
  { id: 'overclock', area: 'cpu', name: 'オーバークロック', ep: 3, kind: 'boost', power: 1.6, desc: '次に正解したときの効果が1.6倍になる。' },
  { id: 'trace', area: 'algo', name: 'ステップ実行', ep: 2, kind: 'delay', power: 1, desc: '敵の行動を1ターン遅らせる。' },
  { id: 'ping', area: 'network', name: '経路変更', ep: 1, kind: 'reroll', power: 1, desc: '手札の3枚を引き直す。' },
  { id: 'index', area: 'database', name: '索引検索', ep: 4, kind: 'eliminate', power: 2, desc: '次の問題で誤りの選択肢を2つ消す。' },
  { id: 'firewall', area: 'security', name: 'ファイアウォール', ep: 3, kind: 'shield', power: 18, desc: 'シールドを18得る。' },
  { id: 'unittest', area: 'dev', name: '単体テスト', ep: 2, kind: 'boost', power: 1.35, desc: '次に正解したときの効果が1.35倍になる。' },
  { id: 'plan', area: 'project', name: '計画の見直し', ep: 4, kind: 'delay', power: 2, desc: '敵の行動を2ターン遅らせる。' },
  { id: 'failover', area: 'service', name: 'フェールオーバー', ep: 3, kind: 'heal', power: 18, desc: '体力を18回復する。' },
  { id: 'invest', area: 'strategy', name: '投資判断', ep: 4, kind: 'boost', power: 2, desc: '次に正解したときの効果が2倍になる。' },
  { id: 'root', area: 'final', name: 'ルート権限', ep: 5, kind: 'boost', power: 2.5, desc: '次に正解したときの効果が2.5倍になる。' },
];
export const ABILITY_BY = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));

/** スキルツリー。ポイントはレベルアップで1つ、エリアクリアで1つ得る。 */
export interface Skill { id: string; branch: '解析' | '防御' | '復旧'; tier: number; name: string; desc: string; fx: Effects; cost: number; need?: string }
export const SKILLS: Skill[] = [
  { id: 's_a1', branch: '解析', tier: 1, name: '仮説を立てる', desc: '攻撃の威力 +2', fx: { atk: 2 }, cost: 1 },
  { id: 's_a2', branch: '解析', tier: 2, name: '根本原因分析', desc: '攻撃の威力 +3', fx: { atk: 3 }, cost: 2, need: 's_a1' },
  { id: 's_a3', branch: '解析', tier: 3, name: 'ふりかえり', desc: '経験値 +10%', fx: { xp: 0.1 }, cost: 2, need: 's_a2' },
  { id: 's_a4', branch: '解析', tier: 4, name: '全体最適', desc: '攻撃の威力 +5', fx: { atk: 5 }, cost: 4, need: 's_a3' },
  { id: 's_g1', branch: '防御', tier: 1, name: '入力チェック', desc: 'ガードの厚さ +3', fx: { guard: 3 }, cost: 1 },
  { id: 's_g2', branch: '防御', tier: 2, name: '最小権限', desc: '最大体力 +8', fx: { hp: 8 }, cost: 2, need: 's_g1' },
  { id: 's_g3', branch: '防御', tier: 3, name: '多層防御', desc: 'ガードの厚さ +5', fx: { guard: 5 }, cost: 3, need: 's_g2' },
  { id: 's_g4', branch: '防御', tier: 4, name: '冗長構成', desc: '最大体力 +15', fx: { hp: 15 }, cost: 4, need: 's_g3' },
  { id: 's_r1', branch: '復旧', tier: 1, name: '手順書づくり', desc: '回復量 +3', fx: { repair: 3 }, cost: 1 },
  { id: 's_r2', branch: '復旧', tier: 2, name: '助けを求める', desc: '威力を落とさず使えるヒント +1', fx: { hint: 1 }, cost: 2, need: 's_r1' },
  { id: 's_r3', branch: '復旧', tier: 3, name: '節約の工夫', desc: 'コイン +15%', fx: { coin: 0.15 }, cost: 2, need: 's_r2' },
  { id: 's_r4', branch: '復旧', tier: 4, name: '朝まで集中', desc: 'バトル開始時のEP +2', fx: { ep: 2 }, cost: 4, need: 's_r3' },
];
