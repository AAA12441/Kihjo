import type { QArea, Question } from '../data/types';
import { hash, int, pick, rng, shuffle, type Rng } from './util';

/**
 * 数値や条件を変えて作る自動生成問題。正解はプログラムで計算し、誤答は「よくある間違え方」で作る。
 * IDに種を含めるので、同じIDからはいつも同じ問題が作られる（復習でも同じ問題を出せる）。
 */
type Draft = { q: string; code?: string; ans: string; why: string; wrong: [string, string][]; explain: string; steps: string[]; hints: string[]; terms: string[] };
interface Gen { area: QArea; concept: string; diff: 1 | 2 | 3 | 4 | 5; goal: string; make: (r: Rng) => Draft }
const f = (n: number, d = 4) => String(Math.round(n * 10 ** d) / 10 ** d);
const b8 = (n: number) => (n & 255).toString(2).padStart(8, '0');

export const GENERATORS: Record<string, Gen> = {
  bin2dec: { area: 'binary', concept: 'radix', diff: 1, goal: '2進数を10進数に直せる', make: (r) => {
    const n = int(r, 9, 60), s = n.toString(2), w = [...s].map((c, i) => (c === '1' ? 2 ** (s.length - 1 - i) : 0)).filter(Boolean);
    return { q: `2進数「${s}」を10進数で表すといくつか。`, ans: String(n), why: `${w.join('＋')}＝${n}です。`,
      wrong: [[String(n - w[w.length - 1]), `最後の${w[w.length - 1]}を足し忘れています。`], [String(n * 2), '桁の重みを1つ左にずらして計算しています。'], [String(parseInt([...s].reverse().join(''), 2)), '右と左を逆に読んでいます。'], [String(n + 1), '1多く数えています。'], [String(n + 3), '1の立っていない桁まで足しています。']],
      explain: '1が立っている桁の重みだけを足します。', steps: [`1が立つ桁の重み：${w.join('、')}`, `合計 ＝ ${n}`], hints: ['右から順に、重みは1、2、4、8、16、32です。', `いちばん左の桁の重みは${2 ** (s.length - 1)}です。`], terms: ['2進数'] };
  } },
  hex2dec: { area: 'binary', concept: 'radix', diff: 2, goal: '16進数を10進数に直せる', make: (r) => {
    const a = int(r, 1, 9), b = int(r, 10, 15), n = a * 16 + b, h = n.toString(16).toUpperCase();
    return { q: `16進数「${h}」を10進数で表すといくつか。`, ans: String(n), why: `${a}×16＋${b}＝${n}です。`,
      wrong: [[String(a * 10 + b), '上の桁の重みを10としています。'], [String(b * 16 + a), '上下の桁を逆にしています。'], [String(a * 16 + b - 9), `${h[1]}を${b - 9}と読み替えています。`], [String(a * 16), '下の桁を足していません。']],
      explain: `16進数の上の桁の重みは16。${h[1]}は10進数の${b}です。`, steps: [`${a} × 16 ＝ ${a * 16}`, `${h[1]} ＝ ${b}`, `${a * 16} ＋ ${b} ＝ ${n}`], hints: ['上の桁の重みは16です。', 'A＝10、B＝11、C＝12、D＝13、E＝14、F＝15です。'], terms: ['16進数'] };
  } },
  twos: { area: 'binary', concept: 'complement', diff: 3, goal: '2の補数で負の数を表せる', make: (r) => {
    const n = int(r, 2, 60);
    return { q: `8ビットの2の補数で −${n} を表したものはどれか。`, ans: b8(-n), why: '反転して1を足した値です。',
      wrong: [[b8(~n), '反転しただけで、1を足していません。'], [b8(n | 128), '符号と絶対値で表しています。'], [b8(n), '正の値のままです。'], [b8(-n + 2), '1を足す代わりに、余分に足しています。']],
      explain: `${n}を2進数で書き、全ビットを反転して1を足します。`, steps: [`${n} ＝ ${b8(n)}`, `反転 → ${b8(~n)}`, `1を足す → ${b8(-n)}`], hints: [`＋${n}は${b8(n)}です。`, '反転した後に、1を足します。'], terms: ['2の補数'] };
  } },
  shiftmul: { area: 'binary', concept: 'shift', diff: 3, goal: 'シフトと加算で掛け算を作れる', make: (r) => {
    const a = int(r, 2, 4), b = int(r, 0, a - 1), k = 2 ** a + 2 ** b, sh = (n: number) => (n ? `(x≪${n})` : 'x');
    const E = (p: number, q: number) => `${sh(p)} ＋ ${sh(q)}`;
    return { q: `整数 x を${k}倍する式はどれか。「x≪n」は x を左へ n ビットシフトした値を表す。`, ans: E(a, b), why: `${2 ** a}倍と${2 ** b}倍の和です。`,
      wrong: [[E(a + 1, b), `${2 ** (a + 1) + 2 ** b}倍になります。`], [E(a, b + 1), `${2 ** a + 2 ** (b + 1)}倍になります。`], [`x≪${k}`, `2の${k}乗倍になります。`], [E(a - 1, b), `${2 ** (a - 1) + 2 ** b}倍になります。`]],
      explain: `${k}を2の累乗の和に分けると${2 ** a}＋${2 ** b}です。`, steps: [`${k} ＝ ${2 ** a} ＋ ${2 ** b}`, `${2 ** a}倍 ＝ ${sh(a)}、${2 ** b}倍 ＝ ${sh(b)}`], hints: [`${k}を、1・2・4・8・16から2つ選んだ和で表しましょう。`, '左へnビットずらすと、2のn乗倍です。'], terms: ['シフト演算'] };
  } },
  bitop: { area: 'logic', concept: 'boolean', diff: 2, goal: 'ビットごとの論理演算ができる', make: (r) => {
    let a = 0, b = 0; do { a = int(r, 1, 15); b = int(r, 1, 15); } while (a === b || new Set([a & b, a | b, a ^ b]).size < 3);
    const p = (n: number) => (n & 15).toString(2).padStart(4, '0'), k = pick(r, ['AND', 'OR', 'XOR'] as const), v = { AND: a & b, OR: a | b, XOR: a ^ b };
    const o = (['AND', 'OR', 'XOR'] as const).filter((x) => x !== k);
    return { q: `4ビットの ${p(a)} と ${p(b)} の、ビットごとの ${k} はどれか。`, ans: p(v[k]), why: `${{ AND: '両方1の桁だけ', OR: 'どちらかが1の桁', XOR: '値が違う桁だけ' }[k]}が1になります。`,
      wrong: [[p(v[o[0]]), `${o[0]}の結果です。`], [p(v[o[1]]), `${o[1]}の結果です。`], [p(~v[k]), '結果を反転させています。'], [p(a), '最初の値のままです。'], [p(b), '2つ目の値のままです。'], [p(v[k] ^ 1), '右端の桁の計算を間違えています。'], [p(v[k] ^ 8), '左端の桁の計算を間違えています。'], [p(v[k] ^ 2), '右から2番目の桁の計算を間違えています。']],
      explain: `${{ AND: 'ANDは「両方とも1」のときだけ1です。', OR: 'ORは「どちらか一方でも1」なら1です。', XOR: 'XORは「二つが違う」ときだけ1です。' }[k]}`, steps: [`${p(a)}`, `${p(b)}`, `${k} → ${p(v[k])}`], hints: ['縦に並べて、1桁ずつ比べましょう。', { AND: '両方1なら1です。', OR: 'どちらか1なら1です。', XOR: '違えば1、同じなら0です。' }[k]], terms: [{ AND: '論理積', OR: '論理和', XOR: '排他的論理和' }[k]] };
  } },
  mips: { area: 'cpu', concept: 'cpuperf', diff: 2, goal: 'クロック周波数とCPIから性能を求められる', make: (r) => {
    const cpi = pick(r, [2, 4, 5, 8]), m = pick(r, [100, 150, 200, 250, 300]), ghz = (m * cpi) / 1000;
    return { q: `クロック周波数 ${f(ghz)}GHz、1命令あたり平均 ${cpi} クロックのCPUの性能は、何MIPSか。`, ans: `${m}MIPS`, why: `${f(ghz * 1000)}M ÷ ${cpi} ＝ ${m}です。`,
      wrong: [[`${f(ghz * 1000 * cpi)}MIPS`, 'クロック数を掛けています。割るのが正しい計算です。'], [`${f(ghz * 1000)}MIPS`, '1命令1クロックとして計算しています。'], [`${f(m / 10)}MIPS`, '桁を1つ間違えています。'], [`${m * 2}MIPS`, '2倍に計算しています。']],
      explain: '1秒間のクロック数を、1命令に必要なクロック数で割ります。', steps: [`${f(ghz)}GHz ＝ ${f(ghz * 1000)}M クロック/秒`, `${f(ghz * 1000)}M ÷ ${cpi} ＝ ${m}M 命令/秒`, `＝ ${m}MIPS`], hints: ['1GHzは、1秒間に1,000M（10億）クロックです。', '使えるクロック数を、1命令の分で割ります。'], terms: ['MIPS', 'CPI'] };
  } },
  eat: { area: 'cpu', concept: 'memory', diff: 3, goal: '実効アクセス時間を求められる', make: (r) => {
    const c = pick(r, [5, 10, 20]), m = c * pick(r, [6, 8, 10]), h = pick(r, [0.8, 0.9, 0.7]), v = h * c + (1 - h) * m;
    return { q: `キャッシュのアクセス時間が${c}ナノ秒、主記憶が${m}ナノ秒、ヒット率が${h}のとき、実効アクセス時間はどれか。`, ans: `${f(v)}ナノ秒`, why: `${c}×${h}＋${m}×${f(1 - h)}です。`,
      wrong: [[`${f((1 - h) * c + h * m)}ナノ秒`, 'ヒット率を逆に掛けています。'], [`${f((c + m) / 2)}ナノ秒`, 'ヒット率を使わず、単純に平均しています。'], [`${f(h * c)}ナノ秒`, '主記憶にアクセスする分を足していません。'], [`${f((1 - h) * m)}ナノ秒`, 'キャッシュの分を足していません。']],
      explain: 'ヒットしたときと、しなかったときの時間を、割合で重み付けした平均です。', steps: [`${h} × ${c} ＝ ${f(h * c)}`, `${f(1 - h)} × ${m} ＝ ${f((1 - h) * m)}`, `合計 ${f(v)}`], hints: [`10回のうち${h * 10}回は、キャッシュで見つかります。`, `残りの割合は${f(1 - h)}です。`], terms: ['実効アクセス時間', 'ヒット率'] };
  } },
  hosts: { area: 'network', concept: 'ip', diff: 2, goal: '割り当てられるホスト数を求められる', make: (r) => {
    const p = int(r, 25, 29), h = 32 - p, n = 2 ** h - 2;
    return { q: `ネットワーク部が${p}ビット（/${p}）のサブネットで、機器に割り当てられるIPアドレスは最大何個か。`, ans: `${n}個`, why: `2の${h}乗−2＝${n}です。`,
      wrong: [[`${n + 2}個`, 'ネットワークアドレスとブロードキャストアドレスを除いていません。'], [`${n + 1}個`, '除くのは1つではなく2つです。'], [`${2 ** (h + 1) - 2}個`, 'ホスト部を1ビット多く数えています。'], [`${2 ** (h - 1) - 2}個`, 'ホスト部を1ビット少なく数えています。']],
      explain: 'ホスト部のビット数を求め、2の累乗から2を引きます。', steps: [`ホスト部 ＝ 32 − ${p} ＝ ${h}ビット`, `2^${h} ＝ ${2 ** h}`, `${2 ** h} − 2 ＝ ${n}`], hints: ['IPv4アドレスは、全部で32ビットです。', '全部0と全部1のアドレスは、機器に使えません。'], terms: ['サブネットマスク', 'ホスト部'] };
  } },
  netaddr: { area: 'network', concept: 'ip', diff: 4, goal: 'ネットワークアドレスを求められる', make: (r) => {
    const p = int(r, 26, 28), sz = 2 ** (32 - p), k = int(r, 1, 256 / sz - 1), net = k * sz, host = net + int(r, 2, sz - 3), x = int(r, 1, 200);
    const A = (n: number) => `192.168.${x}.${n}`;
    return { q: `IPアドレス ${A(host)}、サブネットマスク 255.255.255.${256 - sz} の機器が属するネットワークのアドレスはどれか。`, ans: A(net), why: `${sz}個ごとの区切りで、${host}は${net}〜${net + sz - 1}に入ります。`,
      wrong: [[A(0), '/24として計算しています。'], [A(net + sz - 1), 'このネットワークのブロードキャストアドレスです。'], [A(net + 1), '機器に割り当てられる最初のアドレスです。'], [A(net - sz), '1つ前の区切りのアドレスです。']],
      explain: `256−${256 - sz}＝${sz}個ごとに区切られます。${host}以下で最大の${sz}の倍数を探します。`, steps: [`256 − ${256 - sz} ＝ ${sz}`, `${host} ÷ ${sz} ＝ ${k} 余り ${host - net}`, `${sz} × ${k} ＝ ${net}`], hints: [`区切りの大きさは、256−${256 - sz}で求まります。`, `${sz}の倍数を並べて、${host}が入る範囲を探しましょう。`], terms: ['ネットワークアドレス', 'サブネットマスク'] };
  } },
  xfer: { area: 'network', concept: 'netcalc', diff: 3, goal: '伝送時間を求められる', make: (r) => {
    const sp = pick(r, [10, 50, 100]), ef = pick(r, [0.5, 0.8, 0.4]), t = pick(r, [2, 4, 5, 8]), mb = (sp * ef * t) / 8;
    return { q: `${sp}Mビット/秒、伝送効率${ef * 100}%の回線で、${f(mb)}Mバイトのファイルを送る時間はどれか。1M＝10^6とする。`, ans: `${t}秒`, why: `${f(mb * 8)}Mビット÷${f(sp * ef)}Mビット/秒です。`,
      wrong: [[`${f(t / 8, 3)}秒`, 'バイトをビットに直していません。'], [`${f(t * ef, 3)}秒`, '伝送効率を考えていません。'], [`${f(t * 2)}秒`, '2倍に計算しています。'], [`${f(t / ef, 2)}秒`, '伝送効率で2回割っています。']],
      explain: 'データ量をビットに直し、実際に使える速さで割ります。', steps: [`${f(mb)} × 8 ＝ ${f(mb * 8)}Mビット`, `${sp} × ${ef} ＝ ${f(sp * ef)}Mビット/秒`, `${f(mb * 8)} ÷ ${f(sp * ef)} ＝ ${t}秒`], hints: ['1バイトは8ビットです。', `実際に使える速さは、${sp}×${ef}です。`], terms: ['伝送速度', '伝送効率'] };
  } },
  avail: { area: 'service', concept: 'reliabilityops', diff: 3, goal: '直列・並列の稼働率を求められる', make: (r) => {
    const a = pick(r, [0.9, 0.8, 0.7]), b = pick(r, [0.9, 0.8, 0.95]), par = r() < 0.5, s = a * b, p = 1 - (1 - a) * (1 - b);
    return { q: `稼働率${a}と${b}の装置を${par ? '並列につなぎ、どちらか一方が動けばよい' : '直列につなぎ、両方が動く必要がある'}システムの稼働率はどれか。`, ans: f(par ? p : s), why: par ? `1−${f(1 - a)}×${f(1 - b)}です。` : `${a}×${b}です。`,
      wrong: [[f(par ? s : p), `${par ? '直列' : '並列'}につないだときの値です。`], [f((a + b) / 2), '平均を求めています。'], [f((1 - a) * (1 - b)), '両方が止まる確率です。'], [f(1 - s), 'どちらか一方でも止まる確率です。']],
      explain: par ? '「両方とも止まる確率」を1から引きます。' : '両方が動く確率なので、掛け算です。', steps: par ? [`両方止まる ＝ ${f(1 - a)} × ${f(1 - b)} ＝ ${f((1 - a) * (1 - b))}`, `1 − ${f((1 - a) * (1 - b))} ＝ ${f(p)}`] : [`${a} × ${b} ＝ ${f(s)}`], hints: par ? ['先に「両方とも止まる確率」を求めましょう。', `片方が止まる確率は、${f(1 - a)}と${f(1 - b)}です。`] : ['両方が同時に動いている確率を求めます。', '直列では、1台のときより低くなります。'], terms: ['稼働率', par ? '並列システム' : '直列システム'] };
  } },
  mtbf: { area: 'service', concept: 'reliabilityops', diff: 2, goal: 'MTBFとMTTRから稼働率を求められる', make: (r) => {
    const v = pick(r, [0.9, 0.95, 0.96, 0.98, 0.8]), all = pick(r, [100, 200, 500, 1000]), up = Math.round(all * v), dn = all - up;
    return { q: `MTBFが${up}時間、MTTRが${dn}時間のシステムの稼働率はどれか。`, ans: f(v), why: `${up}÷(${up}＋${dn})です。`,
      wrong: [[f(1 - v), '止まっている割合です。'], [f(1 - dn / up, 3), '1−MTTR÷MTBFと計算しています。'], [f(up / dn, 2), 'MTBFをMTTRで割っています。稼働率は1を超えません。'], [f(v - 0.05, 3), '計算の途中で値がずれています。']],
      explain: '動いている時間を、全体の時間で割ります。', steps: [`${up} ＋ ${dn} ＝ ${all}時間`, `${up} ÷ ${all} ＝ ${f(v)}`], hints: ['全体の時間は、MTBF＋MTTRです。', `全体は${all}時間です。`], terms: ['MTBF', 'MTTR', '稼働率'] };
  } },
  bep: { area: 'strategy', concept: 'bep', diff: 2, goal: '損益分岐点の個数を求められる', make: (r) => {
    const m = pick(r, [100, 200, 250, 400]), v = pick(r, [150, 300, 350, 600]), p = m + v, n = pick(r, [40, 60, 80, 120, 150]), F = m * n;
    return { q: `1個${p}円で売る商品の変動費は1個${v}円、固定費は${F.toLocaleString()}円である。損益分岐点は何個か。`, ans: `${n}個`, why: `${F.toLocaleString()}÷(${p}−${v})です。`,
      wrong: [[`${Math.ceil(F / p)}個`, '固定費を単価で割っています。変動費を引いていません。'], [`${Math.ceil(F / v)}個`, '固定費を変動費で割っています。'], [`${Math.ceil(F / (p + v))}個`, '変動費を、引かずに足しています。'], [`${n * 2}個`, '2倍に計算しています。']],
      explain: '1個売るごとに残るお金で、固定費を返していきます。', steps: [`${p} − ${v} ＝ ${m}円`, `${F.toLocaleString()} ÷ ${m} ＝ ${n}個`], hints: ['1個売ると、変動費を引いていくら残るでしょう。', `1個あたり${m}円残ります。`], terms: ['損益分岐点', '固定費', '変動費'] };
  } },
  manday: { area: 'project', concept: 'effort', diff: 3, goal: '残り作業に必要な人数を求められる', make: (r) => {
    const n = int(r, 5, 12), d = pick(r, [10, 12, 20]), tot = n * d, half = d / 2, rest = half * (n + int(r, 1, 4)), done = tot - rest, need = rest / half;
    return { q: `${tot}人日の作業を、${n}人で${d}日で終える計画である。${half}日目が終わった時点で${done}人日分が完了している。予定どおりに終えるには、残りを何人で行えばよいか。`, ans: `${need}人`, why: `残り${rest}人日÷${half}日です。`,
      wrong: [[`${n}人`, '計画どおりの人数のままでは、遅れを取り戻せません。'], [`${need - n}人`, '追加する人数です。全体の人数ではありません。'], [`${need + 2}人`, '必要な人数より多くなっています。'], [`${need * 2}人`, '残り日数を半分に間違えています。']],
      explain: '残りの作業量を、残りの日数で割ります。', steps: [`残り ＝ ${tot} − ${done} ＝ ${rest}人日`, `残り日数 ＝ ${d} − ${half} ＝ ${half}日`, `${rest} ÷ ${half} ＝ ${need}人`], hints: ['残りの作業量は何人日でしょう。', `残りの日数は${half}日です。`], terms: ['工数', '人日'] };
  } },
  evm: { area: 'project', concept: 'quality', diff: 4, goal: 'EVMの指標から状況を読める', make: (r) => {
    const pv = int(r, 8, 15) * 10; let ev = 0, ac = 0; do { ev = int(r, 6, 17) * 10; ac = int(r, 6, 17) * 10; } while (ev === pv || ev === ac);
    const T = (a: boolean, b: boolean) => `進捗は${a ? '予定より進み' : '予定より遅れ'}、費用は${b ? '予算内' : '超過'}`; const x = ev > pv, y = ev > ac;
    return { q: `EVMで、PVが${pv}万円、EVが${ev}万円、ACが${ac}万円である。プロジェクトの状況はどれか。`, ans: T(x, y), why: 'EVを、PVとACのそれぞれと比べた結果です。',
      wrong: [[T(!x, y), '進捗の判断が逆です。EVとPVを比べます。'], [T(x, !y), '費用の判断が逆です。EVとACを比べます。'], [T(!x, !y), 'どちらの判断も逆です。']],
      explain: 'EVがPVより大きければ進み、EVがACより大きければ予算内です。', steps: [`EV − PV ＝ ${ev - pv} → ${x ? '進み' : '遅れ'}`, `EV − AC ＝ ${ev - ac} → ${y ? '予算内' : '超過'}`], hints: ['EV（出来高）を中心に、PVとACを比べます。', `出来高は${ev}万円分です。予定は${pv}万円分でした。`], terms: ['EVM'] };
  } },
  bsearch: { area: 'algo', concept: 'search', diff: 3, goal: '2分探索の比較回数を見積もれる', make: (r) => {
    const k = int(r, 5, 12), n = 2 ** k - 1;
    return { q: `昇順に整列された${n.toLocaleString()}件のデータを2分探索で探す。比較回数は最大で何回か。`, ans: `${k}回`, why: `2の${k}乗−1＝${n.toLocaleString()}なので、${k}回で必ず見つかるか、ないと分かります。`,
      wrong: [[`${k - 1}回`, `${k - 1}回では、${2 ** (k - 1) - 1}件までしか調べられません。`], [`${k + 1}回`, '1回多く数えています。'], [`${Math.ceil(n / 2)}回`, '線形探索の平均回数です。'], [`${n}回`, '線形探索の最大回数です。']],
      explain: '1回比べるたびに、候補がおよそ半分になります。', steps: [`2^${k} ＝ ${2 ** k}`, `${n} ＝ 2^${k} − 1`, `最大 ${k}回`], hints: ['1回で候補は半分以下になります。', '2を何乗すると、件数を超えるでしょう。'], terms: ['2分探索'] };
  } },
  union: { area: 'logic', concept: 'set', diff: 2, goal: '重なりのある集合の数を求められる', make: (r) => {
    const both = int(r, 3, 9), a = both + int(r, 5, 15), b = both + int(r, 4, 14), non = int(r, 3, 12), tot = a + b - both + non;
    return { q: `${tot}人に聞いたところ、Aを使う人が${a}人、Bを使う人が${b}人、両方使う人が${both}人いた。どちらも使わない人は何人か。`, ans: `${non}人`, why: `${tot}−(${a}＋${b}−${both})です。`,
      wrong: [[`${Math.abs(tot - a - b)}人`, '両方使う人を2回数えています。'], [`${a + b - both}人`, '少なくとも一方を使う人の数です。'], [`${non + 2 * both}人`, '両方使う人を引きすぎています。'], [`${non + 1}人`, '計算が1ずれています。']],
      explain: '両方使う人は、AにもBにも入っているので、1回分を引きます。', steps: [`どちらかを使う ＝ ${a} ＋ ${b} − ${both} ＝ ${a + b - both}`, `${tot} − ${a + b - both} ＝ ${non}`], hints: ['両方使う人は、2回数えられています。', 'まず、少なくとも一方を使う人を求めましょう。'], terms: ['集合', 'ベン図'] };
  } },
  fifo: { area: 'cpu', concept: 'paging', diff: 4, goal: 'ページ置換えを追跡できる', make: (r) => {
    const lru = r() < 0.5; let seq: number[] = [], x = 0, y = 0;
    const sim = (s: number[], l: boolean) => { const fr: number[] = []; let c = 0; for (const p of s) { const i = fr.indexOf(p); if (i >= 0) { if (l) { fr.splice(i, 1); fr.push(p); } } else { c++; if (fr.length === 3) fr.shift(); fr.push(p); } } return c; };
    do { seq = [1, 2, 3, ...Array.from({ length: 5 }, () => int(r, 1, 4))]; x = sim(seq, lru); y = sim(seq, !lru); } while (x === y || seq.some((v, i) => i && v === seq[i - 1]));
    return { q: `ページ枠が3で、最初は空である。ページを ${seq.join('、')} の順に参照する。置換え方式が${lru ? 'LRU' : 'FIFO'}のとき、ページフォールトは何回か。`, ans: `${x}回`, why: '枠の中身を1回ごとに追った結果です。',
      wrong: [[`${y}回`, `${lru ? 'FIFO' : 'LRU'}方式のときの回数です。`], [`${seq.length}回`, 'すべての参照で起きるわけではありません。'], [`${seq.length - x}回`, 'ページフォールトが起きなかった回数です。'], [`${x + 2}回`, '枠にあるページも数えています。'], [`${x - 3}回`, '最初の3回分を数え落としています。'], [`${x + 1}回`, '1回多く数えています。']],
      explain: lru ? 'LRUは、最も長く使っていないページを追い出します。使うたびに順番が新しくなります。' : 'FIFOは、最も早く入ったページを追い出します。使っても順番は変わりません。', steps: ['最初の1、2、3で3回', `その後の参照を1つずつ追う`, `合計 ${x}回`], hints: ['最初の3回は、枠が空なので必ず起きます。', lru ? '使ったページは「最近使った」側に移ります。' : '追い出すのは、いちばん先に入ったページです。'], terms: ['ページフォールト', lru ? 'LRU' : 'FIFO'] };
  } },
};

export const GEN_IDS = Object.keys(GENERATORS);
export const isGen = (id: string) => id.startsWith('G-');
/** 'G-<種類>-<種>' から問題を復元する */
export function genQuestion(id: string): Question | null {
  const [, name, seed] = id.split('-'); const g = GENERATORS[name];
  if (!g || !/^\d+$/.test(seed ?? '')) return null;
  const r = rng(hash(id)), d = g.make(r);
  const seen = new Set([d.ans]), wrong = d.wrong.filter(([t]) => !/^-|NaN|Infinity/.test(t) && !seen.has(t) && (seen.add(t), true)).slice(0, 3);
  // 誤答の候補が重なって足りないときは、数値を少しずらして補う
  for (let k = 1; wrong.length < 3 && k < 40; k++) { const t = d.ans.replace(/\d+(\.\d+)?/, (m) => (m.includes('.') ? f(+m + k * 0.03) : String(+m + k))); if (!seen.has(t)) { seen.add(t); wrong.push([t, '計算の途中で値がずれています。']); } }
  const order = shuffle(r, [{ t: d.ans, why: d.why }, ...wrong.map(([t, why]) => ({ t, why }))]);
  return { id, area: g.area, concept: g.concept, subject: 'A', goal: g.goal, diff: g.diff, format: 'calc', q: d.q, choices: order, answer: order.findIndex((c) => c.t === d.ans), explain: d.explain, steps: d.steps, hints: d.hints, terms: d.terms, tags: ['計算', '自動生成'], source: '自動生成', verified: 'program', generated: name, keepOrder: true };
}
export const newGenId = (name: string, r: Rng) => `G-${name}-${Math.floor(r() * 900000) + 1}`;
export const genFor = (area: QArea, r: Rng, max = 5) => { const c = GEN_IDS.filter((g) => GENERATORS[g].area === area && GENERATORS[g].diff <= max); return c.length ? genQuestion(newGenId(pick(r, c), r)) : null; };
