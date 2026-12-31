/** ビットスイッチの出題。kind ごとに「何を作るか」が変わる。 */
export type BitGoal = { text: string; target: number; mode: 'unsigned' | 'signed' | 'hex' | 'frac'; start: number; locked?: number; tools?: ('shl' | 'shr' | 'not' | 'inc' | 'add')[]; only?: 'tools'; hint: string[]; addend?: number };
export const BIT_LEVELS: Record<number, { title: string; goals: BitGoal[] }> = {
  1: { title: '重みを足して数を作る', goals: [
    { text: '5 を作る', target: 5, mode: 'unsigned', start: 0, locked: 0xf0, hint: ['4と1を足すと5です。'] },
    { text: '10 を作る', target: 10, mode: 'unsigned', start: 0, locked: 0xf0, hint: ['10に入る、いちばん大きい重みは8です。', '残りの2を足します。'] },
    { text: '100 を作る', target: 100, mode: 'unsigned', start: 0, hint: ['100に入る、いちばん大きい重みは64です。', '残り36は、32と4で作れます。'] },
  ] },
  3: { title: '16進数の歯車を合わせる', goals: [
    { text: '16進数 2C を作る', target: 0x2c, mode: 'hex', start: 0, hint: ['左の4つで「2」、右の4つで「C」を作ります。', 'Cは12。8＋4です。'] },
    { text: '16進数 A5 を作る', target: 0xa5, mode: 'hex', start: 0, hint: ['Aは10。8＋2です。', '5は4＋1です。'] },
    { text: '16進数 FE を作る', target: 0xfe, mode: 'hex', start: 0, hint: ['Fは15。4つ全部ONです。', 'Eは14。1の位だけOFFです。'] },
  ] },
  5: { title: '補数とシフトの扉', goals: [
    { text: '−1 を作る（2の補数）', target: 0xff, mode: 'signed', start: 0, hint: ['いちばん左の重みは −128 です。', '−128に、残りを全部足すと−1になります。'] },
    { text: '−6 を作る（2の補数）', target: 0xfa, mode: 'signed', start: 6, tools: ['not', 'inc'], hint: ['「反転」と「＋1」の部品を使ってみましょう。', '今の6を反転して、1を足します。'] },
    { text: 'シフトだけで 3 を 24 にする', target: 24, mode: 'unsigned', start: 3, tools: ['shl', 'shr'], only: 'tools', hint: ['左へ1つずらすと、2倍になります。', '24は3の8倍。2倍を3回です。'] },
  ] },
  6: { title: '認証の門', goals: [
    { text: '16進数 B7 を作る', target: 0xb7, mode: 'hex', start: 0, hint: ['Bは11。8＋2＋1です。', '7は4＋2＋1です。'] },
    { text: '−40 を作る（2の補数）', target: 0xd8, mode: 'signed', start: 40, tools: ['not', 'inc'], hint: ['今の40を反転して、1を足します。'] },
    { text: '100 に 50 を足して、あふれを起こす', target: 150, mode: 'signed', start: 100, tools: ['add'], only: 'tools', addend: 50, hint: ['「＋50」を押すと、どうなるでしょう。', '127を超えると、符号ビットが1になります。'] },
  ] },
  7: { title: '小数点の泉', goals: [
    { text: '0.5 を作る', target: 0b00001000, mode: 'frac', start: 0, hint: ['小数点のすぐ右の重みは 1/2 です。'] },
    { text: '2.75 を作る', target: 0b00101100, mode: 'frac', start: 0, hint: ['2と、0.5と、0.25を足します。'] },
    { text: '5.625 を作る', target: 0b01011010, mode: 'frac', start: 0, hint: ['整数部の5は4＋1です。', '0.625は0.5＋0.125です。'] },
  ] },
};
export const signed8 = (v: number) => (v & 128 ? (v & 255) - 256 : v & 255);
export const weights = (m: BitGoal['mode']) => Array.from({ length: 8 }, (_, i) => (m === 'signed' && i === 0 ? -128 : m === 'frac' ? 2 ** (3 - i) : 2 ** (7 - i)));
export const valueOf = (v: number, m: BitGoal['mode']) => weights(m).reduce((n, w, i) => n + (v & (128 >> i) ? w : 0), 0);
export function applyTool(v: number, t: string, addend = 0) { return (t === 'shl' ? v << 1 : t === 'shr' ? v >> 1 : t === 'not' ? ~v : t === 'inc' ? v + 1 : v + addend) & 255; }
