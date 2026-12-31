/** 敵 = 世界に起きているシステム障害。weak は弱点になる概念（concept）。 */
export interface Enemy { id: string; name: string; title: string; desc: string; tier: 'mob' | 'mid' | 'boss'; weak: string[]; moves: { name: string; wait: number; rate: number }[] }
const mob = (id: string, name: string, title: string, desc: string, weak: string[], move: string): Enemy =>
  ({ id, name, title, desc, tier: 'mob', weak, moves: [{ name: move, wait: 2, rate: 1 }, { name: move, wait: 1, rate: 0.7 }] });
const mid = (id: string, name: string, title: string, desc: string, weak: string[], a: string, c: string): Enemy =>
  ({ id, name, title, desc, tier: 'mid', weak, moves: [{ name: a, wait: 1, rate: 0.7 }, { name: a, wait: 2, rate: 1 }, { name: c, wait: 3, rate: 1.9 }] });
const boss = (id: string, name: string, title: string, desc: string, weak: string[], a: string, c: string): Enemy =>
  ({ id, name, title, desc, tier: 'boss', weak, moves: [{ name: a, wait: 1, rate: 0.6 }, { name: a, wait: 2, rate: 1 }, { name: c, wait: 3, rate: 2 }, { name: a, wait: 1, rate: 0.8 }] });

export const ENEMIES: Enemy[] = [
  mob('bitbug', 'ビットバグ', '1ビット誤り', '灯をひとつだけ勝手に切り替える小さな虫。', ['radix'], 'ビットかじり'),
  mob('flipper', 'フリッパー', 'ビット反転', '0を1に、1を0に。宝箱の札まで裏返す。', ['complement'], '裏返し'),
  mid('overflow', 'オーバーフロー', '桁あふれ', '入りきらない値を食べてふくらむ沼の主。', ['overflow', 'shift'], 'ふくらむ', '桁あふれの波'),
  boss('boss_binary', '反転竜ゼロムゲン', '符号の簒奪者', '符号ビットを盗み、正と負を入れ替える竜。', ['complement', 'radix'], '反転の息', '全ビット反転'),
  mob('nandy', 'ナンディ', '否定の石像', '「どちらもなら、だめ」が口ぐせ。', ['gates'], '否定の槌'),
  mob('xorgeist', 'ゾルガイスト', '排他の幽霊', '同じものが並ぶと消えてしまう。', ['boolean'], 'すれちがい'),
  mid('shortcircuit', 'ショートサーキット', '短絡', '配電盤に巣くう火花の獣。', ['gates', 'adder'], '火花', '短絡放電'),
  boss('boss_logic', '矛盾像パラドクス', '真と偽の番人', '二つの顔が逆のことを言う古代の像。', ['boolean', 'set'], '偽りの問い', '矛盾の証明'),
  mob('heatimp', 'ヒートインプ', '熱暴走', '排熱ダクトに住む小鬼。', ['cpuperf'], '熱風'),
  mob('cachemoth', 'キャッシュモス', 'キャッシュミス', '手元の棚から部品を食べる蛾。', ['memory'], 'りんぷん'),
  mid('thrasher', 'スラッシャー', 'スラッシング', '荷物を入れ替えるだけで一日が終わる。', ['paging', 'os'], '入れ替え', '総入れ替え'),
  boss('boss_cpu', '暴走炉クロックス', '限界なき炉心', '周波数を上げ続け、自分も溶けかけている。', ['cpuperf', 'reliability'], '熱線', '臨界クロック'),
  mob('loopworm', 'ループワーム', '繰返し誤り', '自分の尾を追いかける長い虫。', ['loop'], '巻きつき'),
  mob('stackslime', 'スタックスライム', '積み過ぎ', '上から順にしか取り出せない。', ['stackqueue'], 'のしかかり'),
  mid('infinite', 'インフィニット', '無限ループ', '終わる条件を失くした影。', ['loop', 'search'], '同じ一撃', '終わらない連打'),
  boss('boss_algo', '再帰女王リカージョン', '自分を呼ぶ者', '鏡の中の自分に命令し続ける女王。', ['recursion', 'sort'], '鏡写し', '深い呼び出し'),
  mob('droppkt', 'ドロップパケット', 'パケット損失', '海に落ちた小包が化けたもの。', ['protocol'], '再送要求'),
  mob('latencyjelly', 'レイテンシクラゲ', '遅延', '触れると何もかもゆっくりになる。', ['netcalc'], 'しびれ'),
  mid('broadcast', 'ブロードキャストストーム', '同報の嵐', '全員あての手紙でできた竜巻。', ['netdevice', 'ip'], '一斉送信', '嵐の増幅'),
  boss('boss_network', '大蛸DNSイーター', '名前を食う者', '海図の地名をすべて飲みこんだ蛸。', ['dns', 'ip'], '墨', '名前解決不能'),
  mob('nullghost', 'ヌルゴースト', '値なし', '0でも空白でもない、「無い」もの。', ['sql'], '空白の手'),
  mob('dupmimic', 'デュプミミック', '重複データ', '本物そっくりの写しに化ける箱。', ['key'], '写し取り'),
  mid('deadlock', 'デッドロック', '相互待ち', '互いの鍵を握ったまま動かない二つの錠。', ['transaction'], '待機', '永久待ち'),
  boss('boss_database', '冗長の魔導書', '千の写し', '同じ事実を書き散らし、矛盾を育てる書。', ['normalize', 'sql'], '写本', '更新時異状'),
  mob('phisher', 'フィッシャー', 'なりすましメール', '急ぎの知らせを釣り針につけている。', ['attack'], '釣り針'),
  mob('wormling', 'ワームリング', '自己増殖', 'ネットワークを伝って増える。', ['malware'], '増殖'),
  mid('ransom', 'ランサムロック', '身代金の錠', '凍らせた倉庫の前で支払いを迫る。', ['malware', 'riskmgmt'], '凍結', '全暗号化'),
  boss('boss_security', 'なりすましの王マスク', '千の顔', '知り合いの顔をつけて門の内側に立つ。', ['auth', 'crypto'], '偽の声', '身分詐称'),
  mob('regressor', 'リグレッサー', '退行バグ', '直したはずの場所に戻ってくる。', ['testing'], 'ぶり返し'),
  mob('spaghetti', 'スパゲッティ', '複雑なコード', 'からまって、どこが先頭か分からない。', ['design'], 'からみつき'),
  mid('specchange', '仕様変更の亡霊', '終わらない要望', '「やっぱり」が口ぐせの依頼人の影。', ['process', 'agile'], 'やっぱり', '全面見直し'),
  boss('boss_dev', 'スパゲッティ・ゴーレム', 'さわるなの巨像', '誰も読めない継ぎはぎの巨像。', ['design', 'testing'], '継ぎはぎの拳', '密結合の崩落'),
  mob('delaycrab', 'ディレイクラブ', '遅延', '横にしか進まない荷車引き。', ['schedule'], '横歩き'),
  mob('scopecreep', 'スコープクリープ', '範囲の膨張', '気づくと仕事が増えている。', ['scope'], 'じわじわ'),
  mid('deathmarch', 'デスマーチ', '終わらない行軍', '人を増やすほど遅くなる隊列。', ['effort', 'schedule'], '徹夜', '総動員'),
  boss('boss_project', '鎧王デッドライン', '納期の化身', '砂時計の胸当てをつけた無慈悲な王。', ['schedule', 'effort'], '督促', '納期前倒し'),
  mob('alertfly', 'アラートフライ', '誤警報', '一匹鳴くと、つられて全部鳴く。', ['itil'], '警報音'),
  mob('ticketpile', 'チケットパイル', '未処理の山', '放っておくほど高くなる。', ['sla'], 'なだれ'),
  mid('blackout', 'ブラックアウト', '全系停止', '一か所の故障で街ごと落とす闇。', ['reliabilityops', 'facility'], '瞬断', '全系停止'),
  boss('boss_service', '監査官イジョウナシ', '改ざんする目', '都合の悪い記録を白く塗る監査官。', ['audit', 'itil'], '塗りつぶし', '証跡の消去'),
  mob('redink', 'レッドインク', '赤字', '帳簿を赤く染めるインクの精。', ['accounting'], '損失計上'),
  mob('patentroll', 'パテントロール', '権利の濫用', '橋の下で通行料を取る。', ['ip-law'], '警告書'),
  mid('pricewar', 'プライスウォー', '値引き競争', '噛みつくたびに両方がやせる双頭の獣。', ['marketing', 'bep'], '値下げ', '投げ売り'),
  boss('boss_strategy', '独占王モノポリー', '小さな字の王', '契約書の余白にすべてを書く。', ['strategy', 'law'], '小さな字', '市場の独占'),
  mob('rootshade', 'ルートシェイド', '停止命令の影', '権限だけが残った影。', [], '権限行使'),
  mid('daemon', '停止処理デーモン', '常駐する番人', '命じられた停止を黙々と実行する。', [], 'プロセス終了', '強制終了'),
  boss('boss_final', 'シャットダウン', '終わりの手続き', '設計者の手を離れた停止命令そのもの。', [], '電源断', '全系シャットダウン'),
];
export const ENEMY = Object.fromEntries(ENEMIES.map((e) => [e.id, e])) as Record<string, Enemy>;
