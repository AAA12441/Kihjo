/** 損益分岐点と、1年（4期）の会社経営。需要の式は単純化したモデルで、画面にもそう表示する。 */
export interface BepLevel { title: string; story: string; price: [number, number, number]; vc: number; fixed: number; demand: (p: number) => number; goal: number; hint: string[]; plans?: { name: string; fixed: number; vc: number; note: string }[]; units?: number }
export const BEP_LEVELS: Record<number, BepLevel> = {
  1: { title: '小さな店', story: '焼き菓子の店。値段を動かして、黒字になる値段を見つけよう。安いほどよく売れるが、1個あたりのもうけは減る。', price: [100, 400, 10], vc: 80, fixed: 12000, demand: (p) => Math.max(0, 220 - Math.round(p * 0.5)), goal: 4000, hint: ['1個売るごとに残るのは「値段−変動費80円」です。', '安すぎても高すぎても、利益は減ります。200円台を試しましょう。'] },
  3: { title: '新商品の開発', story: '300個売れる見込みの新商品。3つの作り方から、利益が最大になるものを選ぶ。', price: [500, 500, 10], vc: 0, fixed: 0, demand: () => 300, goal: 0, units: 300, plans: [{ name: '手作り', fixed: 10000, vc: 400, note: '設備は少なく、手間がかかる' }, { name: '小型の機械', fixed: 40000, vc: 250, note: '中くらいの設備' }, { name: '大型の機械', fixed: 90000, vc: 120, note: '設備は高いが、1個は安い' }], hint: ['利益＝（値段−変動費）×個数−固定費 です。', '手作りは 100×300−10,000＝20,000円。残りも計算しましょう。', '数が増えるほど、変動費の安い案が有利になります。'] },
};
export const bepUnits = (fixed: number, price: number, vc: number) => (price > vc ? Math.ceil(fixed / (price - vc)) : Infinity);
export const profit = (p: number, vc: number, n: number, fixed: number) => (p - vc) * n - fixed;

export interface BizEvent { text: string; topic: string; choices: { t: string; cash: number; rep: number; note: string; good: boolean }[] }
export interface YearLevel { title: string; story: string; cash: number; goal: number; vc: number; fixed: number; base: number[]; events: BizEvent[]; hint: string[] }
export const YEAR_LEVELS: Record<number, YearLevel> = {
  2: { title: '四つの季節', story: '魔法のランタンを作る会社。値段と仕入れを決め、4つの季節を乗り切る。目標は資金15万円。', cash: 80000, goal: 150000, vc: 300, fixed: 15000, base: [140, 110, 150, 190],
    events: [
      { topic: 'SWOT分析', text: '「夜道の安全」が町の話題になっている。自社にとって、これはどれ？', choices: [{ t: '機会（外部のよい変化）', cash: 0, rep: 12, note: '外の変化で、有利に働く。機会だと見抜き、宣伝に生かした。', good: true }, { t: '強み（自社のよい点）', cash: 0, rep: 0, note: '町の話題は自社の外のこと。強みは内部の要因なので、機会が正しい。', good: false }] },
      { topic: '知的財産権', text: '人気の絵師の絵を、商品に使いたい。', choices: [{ t: '使用料8,000円を払い、許諾を得る', cash: -8000, rep: 15, note: '著作権者の許諾を得た。評判も上がった。', good: true }, { t: '出典を書いて、無断で使う', cash: -20000, rep: -20, note: '出典を書いても、許諾のない商品への利用は著作権の侵害。賠償金を払うことになった。', good: false }] },
      { topic: 'コンプライアンス', text: '不良品が3個見つかった。黙っていれば気づかれないかもしれない。', choices: [{ t: '公表して、無料で交換する', cash: -5000, rep: 15, note: '正直な対応が信頼につながった。', good: true }, { t: '公表しない', cash: 0, rep: -30, note: '後で発覚し、評判が大きく下がった。', good: false }] },
      { topic: '経営戦略', text: '大手が安いランタンを売り始めた。', choices: [{ t: '修理しやすさで差別化する', cash: -3000, rep: 15, note: '価格以外の価値で選ばれた。差別化戦略だ。', good: true }, { t: 'さらに安く売る', cash: -15000, rep: 0, note: '体力のある大手との値引き競争で、利益を失った。', good: false }] },
    ], hint: ['売れ残りは、次の季節に持ち越せます。ただし1個20円の保管費がかかります。', '値段は600〜800円あたりから試しましょう。', '予想の需要より少し多めに持つと、売り逃しを防げます。'] },
  4: { title: '不況の年', story: '需要が3割減った年。固定費の重さが効いてくる。目標は資金12万円。', cash: 80000, goal: 120000, vc: 320, fixed: 15000, base: [105, 85, 110, 140],
    events: [
      { topic: '損益分岐点', text: '広い店から小さな店へ移れば、固定費が下がる。', choices: [{ t: '移転費5,000円をかけて移る', cash: 9000, rep: 0, note: '固定費が下がり、少ない売上でも黒字になりやすくなった（年間の差引で＋9,000円）。', good: true }, { t: '見栄えのため、今の店を続ける', cash: 0, rep: 0, note: '売上が減ると、固定費の負担が重くなる。', good: false }] },
      { topic: '在庫管理', text: '「まとめて買えば1割引き」と持ちかけられた。売れる見込みの3倍の量だ。', choices: [{ t: '必要な量だけ買う', cash: 0, rep: 5, note: '在庫を抱えず、資金に余裕ができた。', good: true }, { t: '3倍の量を買う', cash: -14000, rep: 0, note: '保管費と売れ残りで、割引以上の損になった。', good: false }] },
      { topic: '個人情報保護', text: '顧客名簿を売ってほしい、と業者が来た。', choices: [{ t: '断る', cash: 0, rep: 12, note: '本人の同意なく第三者に渡せない。信頼を守った。', good: true }, { t: '売る', cash: 10000, rep: -40, note: '個人情報の不適切な提供が問題になり、客が離れた。', good: false }] },
      { topic: 'マーケティング', text: '限られた宣伝費を、どう使う？', choices: [{ t: '何度も来てくれる客に絞って案内する', cash: 6000, rep: 8, note: '購買の頻度や金額で客を分けるRFM分析の考え方。少ない費用で効果が出た。', good: true }, { t: '町じゅうに同じチラシを配る', cash: -8000, rep: 3, note: '費用のわりに、反応は少なかった。', good: false }] },
    ], hint: ['需要が少ないので、仕入れすぎないことが大切です。', '値段を少し高めにすると、1個あたりのもうけが増えます。'] },
};
export const demandAt = (l: YearLevel, q: number, price: number, rep: number) => Math.max(0, Math.round(l.base[q] * (1 - (price - 600) / 900) * (1 + rep / 200)));
export function quarter(l: YearLevel, q: number, s: { cash: number; stock: number; rep: number }, price: number, buy: number) {
  const have = s.stock + buy, want = demandAt(l, q, price, s.rep), sold = Math.min(have, want), stock = have - sold, hold = stock * 20;
  return { sold, want, stock, sales: sold * price, buyCost: buy * l.vc, hold, fixed: l.fixed, cash: s.cash + sold * price - buy * l.vc - hold - l.fixed };
}
