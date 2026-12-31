export type GateKind = 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR';
/** src: 'A' 'B' 'C'（入力）または 'g0'〜（ゲートの出力） */
export interface Gate { kind: GateKind | null; in: [string | null, string | null] }
export interface Circuit { gates: Gate[]; outs: (string | null)[] }
export interface CircuitLevel { title: string; story: string; inputs: string[]; slots: number; palette: GateKind[]; outs: { name: string; fn: (v: Record<string, number>) => number }[]; hint: string[]; solution: Circuit }
export const evalGate = (k: GateKind, a: number, b: number) => ({ AND: a & b, OR: a | b, XOR: a ^ b, NOT: 1 - a, NAND: 1 - (a & b), NOR: 1 - (a | b) })[k];
export const arity = (k: GateKind | null) => (k === 'NOT' ? 1 : 2);

/** 未接続や循環があれば null（信号なし）を返す */
export function signal(c: Circuit, src: string | null, env: Record<string, number>, depth = 0): number | null {
  if (!src || depth > 8) return null;
  if (src in env) return env[src];
  const g = c.gates[Number(src.slice(1))];
  if (!g?.kind) return null;
  const a = signal(c, g.in[0], env, depth + 1), b = arity(g.kind) === 1 ? 0 : signal(c, g.in[1], env, depth + 1);
  return a === null || b === null ? null : evalGate(g.kind, a, b);
}
export const rows = (inputs: string[]) => Array.from({ length: 2 ** inputs.length }, (_, i) => Object.fromEntries(inputs.map((n, k) => [n, (i >> (inputs.length - 1 - k)) & 1])));
export const check = (l: CircuitLevel, c: Circuit) => rows(l.inputs).map((env) => l.outs.map((o, i) => signal(c, c.outs[i], env) === o.fn(env)));
export const solved = (l: CircuitLevel, c: Circuit) => check(l, c).every((r) => r.every(Boolean));
const g = (kind: GateKind, a: string, b: string | null = null): Gate => ({ kind, in: [a, b] });

export const CIRCUIT_LEVELS: Record<number, CircuitLevel> = {
  1: { title: '両方の鍵', story: 'AとBの両方が1のときだけ、門に電力を届ける。', inputs: ['A', 'B'], slots: 1, palette: ['AND', 'OR'], outs: [{ name: '門', fn: (v) => v.A & v.B }], hint: ['「両方が1のときだけ」はAND。', 'ゲートを置いたら、A→上の入力、B→下の入力、ゲートの出力→門、とつなぎます。'], solution: { gates: [g('AND', 'A', 'B')], outs: ['g0'] } },
  3: { title: '双子の水門', story: 'Aが1で、しかもBが0のときだけ、水門を開く。', inputs: ['A', 'B'], slots: 2, palette: ['AND', 'OR', 'NOT'], outs: [{ name: '水門', fn: (v) => v.A & (1 - v.B) }], hint: ['「Bが0」は、NOTで「1」に変えられます。', 'BをNOTに通し、その結果とAをANDに入れます。'], solution: { gates: [g('NOT', 'B'), g('AND', 'A', 'g0')], outs: ['g1'] } },
  5: { title: '加算器の祭壇', story: 'A＋Bを計算する。「和」と「桁上がり」の両方に正しく電力を届ける。', inputs: ['A', 'B'], slots: 2, palette: ['AND', 'OR', 'NOT', 'XOR'], outs: [{ name: '桁上がり', fn: (v) => v.A & v.B }, { name: '和', fn: (v) => v.A ^ v.B }], hint: ['1＋1＝10（2進数）。桁上がりが1になるのは、両方1のときだけです。', '和は「違うときだけ1」。XORです。'], solution: { gates: [g('AND', 'A', 'B'), g('XOR', 'A', 'B')], outs: ['g0', 'g1'] } },
  6: { title: '多数決の守護者', story: 'A・B・Cのうち、2つ以上が1のときだけ、封印を解く。', inputs: ['A', 'B', 'C'], slots: 4, palette: ['AND', 'OR'], outs: [{ name: '封印', fn: (v) => (v.A + v.B + v.C >= 2 ? 1 : 0) }], hint: ['「AとBが両方1」または「Cが1で、AかBのどちらかが1」です。', '(A AND B) OR (C AND (A OR B)) を組みましょう。'], solution: { gates: [g('AND', 'A', 'B'), g('OR', 'A', 'B'), g('AND', 'C', 'g1'), g('OR', 'g0', 'g2')], outs: ['g3'] } },
  7: { title: 'NANDだけのOR', story: '隠し部屋にはNANDしかない。NANDだけで「AまたはB」を作る。', inputs: ['A', 'B'], slots: 3, palette: ['NAND'], outs: [{ name: '灯', fn: (v) => v.A | v.B }], hint: ['NANDの両方の入力に同じ信号を入れると、NOTになります。', 'A OR B ＝ NOT( (NOT A) AND (NOT B) )。ド・モルガンの法則です。'], solution: { gates: [g('NAND', 'A', 'A'), g('NAND', 'B', 'B'), g('NAND', 'g0', 'g1')], outs: ['g2'] } },
};
export const emptyCircuit = (l: CircuitLevel): Circuit => ({ gates: Array.from({ length: l.slots }, () => ({ kind: null, in: [null, null] })), outs: l.outs.map(() => null) });
