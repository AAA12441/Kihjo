import { describe, expect, it } from 'vitest';
import { BIT_LEVELS, applyTool, signed8, valueOf } from '../../src/games/logic/bits';
import { CIRCUIT_LEVELS, emptyCircuit, solved } from '../../src/games/logic/circuit';
import { ROBOT_LEVELS, cost, parseShort, simulate } from '../../src/games/logic/robot';
import { TRACE_LEVELS, buildTrace } from '../../src/games/logic/trace';
import { CPU_LEVELS, cpuOk } from '../../src/games/logic/cpu';
import { CACHE_LEVELS, faults } from '../../src/games/logic/cache';

describe('ビットスイッチ', () => {
  it('目標の文と値が一致する', () => {
    for (const l of Object.values(BIT_LEVELS)) for (const g of l.goals) {
      const v = valueOf(g.target, g.mode);
      const hex = /16進数 ([0-9A-F]+)/.exec(g.text), dec = /^([−\d.]+) を作る/.exec(g.text);
      if (hex) expect(g.target).toBe(parseInt(hex[1], 16));
      if (dec) expect(v).toBe(Number(dec[1].replace('−', '-')));
    }
  });
  it('補数・シフト・あふれ', () => {
    expect(signed8(applyTool(applyTool(6, 'not'), 'inc'))).toBe(-6);
    expect(applyTool(applyTool(applyTool(3, 'shl'), 'shl'), 'shl')).toBe(24);
    expect(signed8(applyTool(100, 'add', 50))).toBe(-106);
  });
});
describe('論理回路', () => { it.each(Object.entries(CIRCUIT_LEVELS))('レベル%sは解答例で解け、空では解けない', (_k, l) => { expect(solved(l, l.solution)).toBe(true); expect(solved(l, emptyCircuit(l))).toBe(false); expect(l.solution.gates.length).toBeLessThanOrEqual(l.slots); for (const g of l.solution.gates) expect(l.palette).toContain(g.kind); }); });
describe('ロボット', () => { it.each(Object.entries(ROBOT_LEVELS))('レベル%sは解答例で、制限内にゴールできる', (_k, l) => { const m = parseShort(l.solution), f = parseShort(l.fnSolution ?? ''); const r = simulate(l, m, f); expect(r.msg).toBe('ゴール'); expect(cost(m)).toBeLessThanOrEqual(l.max); if (l.fn) expect(cost(f)).toBeLessThanOrEqual(l.fn); for (const b of [...m, ...f]) if (b.op !== 'end' && b.op !== 'else') expect(l.ops).toContain(b.op); });
  it('終わらない命令を止める', () => { expect(simulate(ROBOT_LEVELS[8], parseShort('c'), parseShort('r c')).ok).toBe(false); }); });
describe('トレース', () => { it.each(Object.entries(TRACE_LEVELS))('レベル%sの出題が作れる', (_k, l) => { const { result, asks } = buildTrace(l); expect(result.error).toBeUndefined(); expect(asks.length).toBeGreaterThanOrEqual(2); for (const a of asks) { expect(a.options).toContain(a.answer); expect(new Set(a.options).size).toBe(a.options.length); expect(a.options.length).toBeGreaterThanOrEqual(3); } });
  it('合計は1,3,6,10と変わる', () => { expect(buildTrace(TRACE_LEVELS[1]).asks.map((a) => a.answer)).toEqual(['0'.length ? '1' : '', '3', '6', '10']); });
  it('再帰は1,2,6,24と戻る', () => { expect(buildTrace(TRACE_LEVELS[7]).asks.map((a) => a.answer)).toEqual(['2', '6', '24']); }); });
describe('CPU', () => { it.each(Object.entries(CPU_LEVELS))('レベル%sは解答例で解ける', (_k, l) => { expect(cpuOk(l, l.solution)).toBe(true); expect(l.solution.length).toBeLessThanOrEqual(l.max); expect(cpuOk(l, l.solution.slice(1))).toBe(false); }); });
describe('ページ置換え', () => { it('FIFOとLRUの回数', () => { expect(faults(CACHE_LEVELS[2])).toBe(6); expect(faults(CACHE_LEVELS[5])).toBeGreaterThan(3); }); });
