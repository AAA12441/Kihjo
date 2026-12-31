import { expect, test } from 'vitest';
import { genQuestion } from '../../src/engine/generate';
import { TRACE_LEVELS, buildTrace } from '../../src/games/logic/trace';
import { NET_LEVELS, build, netSolved, startCfg } from '../../src/games/logic/net';

test('ビット演算の選択肢は、どれも4桁の2進数になる', () => {
  for (let i = 1; i <= 3000; i++) for (const c of genQuestion(`G-bitop-${i}`)!.choices) expect(c.t).toMatch(/^[01]{4}$/);
});
test('ブロードキャストアドレスを機器に付けると通らない', () => {
  const l = NET_LEVELS[5], c = startCfg(l), ok = { ...c, set: { ...c.set, ...l.solution.set } };
  expect(netSolved(l, ok)).toBe(true);
  expect(netSolved(l, { ...ok, set: { ...ok.set, 'a.ip': '172.16.0.127' } })).toBe(false);
});
test('スタックは後入れ先出し、キューは先入れ先出し、探索は半分ずつ進む', () => {
  const a = (n: number) => buildTrace(TRACE_LEVELS[n]).asks.map((x) => x.answer);
  expect(a(9)).toEqual(['2', '8', '5']); expect(a(10)).toEqual(['5', '8', '2']); expect(a(11)).toEqual(['4', '6']); expect(a(12)).toEqual(['1', '2', '5']);
});
test('DHCP: 番号が重なると止まり、借りた設定で届く', () => {
  const l = NET_LEVELS[2], c = startCfg(l), at = (set: Record<string, string>) => build(l, { ...c, set: { ...c.set, ...set } }).send(l.tests[0]);
  expect(at({}).reason).toContain('同じIPアドレス'); expect(at({ 'a.ip': '自動取得' }).ok).toBe(false);
  const r = at({ 'a.ip': '自動取得', 'h.gw': '192.168.5.1' }); expect(r.ok).toBe(true); expect(r.hops[0].msg).toContain('DHCP');
});
