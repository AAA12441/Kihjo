/** 2つのレジスタと主記憶を持つ小さなCPU。命令カードを並べて目的の計算をする。 */
export type Ins = { op: 'LD' | 'ADD' | 'SUB' | 'ST'; r: 0 | 1; m: string } | { op: 'SHL' | 'SHR'; r: 0 | 1 };
export interface CpuLevel { title: string; story: string; mem: Record<string, number>; goal: { cell: string; expr: string; f: (m: Record<string, number>) => number }; ops: Ins['op'][]; regs: 1 | 2; max: number; hint: string[]; solution: Ins[]; tests: Record<string, number>[] }
export const CPU_LEVELS: Record<number, CpuLevel> = {
  1: { title: '第1ライン', story: '棚Aと棚Bの数を足して、棚Cに入れる。', mem: { A: 7, B: 5, C: 0 }, goal: { cell: 'C', expr: 'A ＋ B', f: (m) => m.A + m.B }, ops: ['LD', 'ADD', 'ST'], regs: 1, max: 4, hint: ['まずLDで、棚AをレジスタGR0に運びます。', 'LD A → ADD B → ST C の順です。'], solution: [{ op: 'LD', r: 0, m: 'A' }, { op: 'ADD', r: 0, m: 'B' }, { op: 'ST', r: 0, m: 'C' }], tests: [{ A: 2, B: 9, C: 0 }] },
  4: { title: '第2ライン', story: '掛け算の機械がない。シフトと足し算で、Aの5倍を棚Cに入れる。', mem: { A: 6, C: 0 }, goal: { cell: 'C', expr: 'A × 5', f: (m) => m.A * 5 }, ops: ['LD', 'ADD', 'ST', 'SHL', 'SHR'], regs: 1, max: 6, hint: ['5倍は、4倍と1倍の和です。', '左シフトを2回すると4倍。最後に棚Aを1回足します。'], solution: [{ op: 'LD', r: 0, m: 'A' }, { op: 'SHL', r: 0 }, { op: 'SHL', r: 0 }, { op: 'ADD', r: 0, m: 'A' }, { op: 'ST', r: 0, m: 'C' }], tests: [{ A: 3, C: 0 }] },
  6: { title: '炉心の入れ替え', story: '棚Aと棚Bの中身を入れ替える。レジスタは2つ使える。', mem: { A: 3, B: 8 }, goal: { cell: 'A', expr: 'AとBを交換', f: (m) => m.B }, ops: ['LD', 'ST'], regs: 2, max: 5, hint: ['片方だけを先に書き込むと、元の値が消えてしまいます。', 'AをGR0に、BをGR1に、両方運んでから戻します。'], solution: [{ op: 'LD', r: 0, m: 'A' }, { op: 'LD', r: 1, m: 'B' }, { op: 'ST', r: 0, m: 'B' }, { op: 'ST', r: 1, m: 'A' }], tests: [{ A: 1, B: 4 }] },
};
export interface CpuState { pc: number; gr: (number | null)[]; mem: Record<string, number>; phase: string; err?: string }
export function execute(prog: Ins[], mem: Record<string, number>): CpuState[] {
  const s: CpuState = { pc: 0, gr: [null, null], mem: { ...mem }, phase: '開始' };
  const out: CpuState[] = [{ ...s, gr: [...s.gr], mem: { ...s.mem } }];
  for (let i = 0; i < prog.length; i++) {
    const c = prog[i]; const v = s.gr[c.r]; let err: string | undefined;
    if (c.op === 'LD') s.gr[c.r] = s.mem[c.m];
    else if (v === null) err = `GR${c.r}が空のまま使おうとしました。先にLDで値を運びます。`;
    else if (c.op === 'ADD') s.gr[c.r] = v + s.mem[c.m]; else if (c.op === 'SUB') s.gr[c.r] = v - s.mem[c.m];
    else if (c.op === 'ST') s.mem[c.m] = v; else if (c.op === 'SHL') s.gr[c.r] = v * 2; else s.gr[c.r] = Math.floor(v / 2);
    s.pc = i + 1; out.push({ pc: i + 1, gr: [...s.gr], mem: { ...s.mem }, phase: insText(c), err });
    if (err) break;
  }
  return out;
}
export const insText = (c: Ins) => ('m' in c ? `${c.op} GR${c.r}, ${c.m}` : `${c.op} GR${c.r}, 1`);
export function cpuOk(l: CpuLevel, prog: Ins[]) {
  return [l.mem, ...l.tests].every((m) => { const e = execute(prog, m).at(-1)!; if (e.err) return false; if (l.goal.expr.includes('交換')) return e.mem.A === m.B && e.mem.B === m.A; return e.mem[l.goal.cell] === l.goal.f(m); });
}
