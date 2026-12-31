import { describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { NET_LEVELS, build, netSolved, startCfg } from '../../src/games/logic/net';
import { SCHEMA_SQL, SQL_LEVELS, sameTable } from '../../src/games/logic/sql';
import { CONTROLS, DEFEND, MAILS, THREATS, defend } from '../../src/games/logic/guard';
import { BUG_LEVELS, found } from '../../src/games/logic/bughunt';
import { CP_LEVELS, PJ_LEVELS, cpm, pjAuto, pjDone, pjStart, pjStep } from '../../src/games/logic/project';
import { AV_LEVELS, avCost, avail } from '../../src/games/logic/ops';
import { BEP_LEVELS, YEAR_LEVELS, demandAt, profit, quarter } from '../../src/games/logic/biz';
import { GEN_IDS, GENERATORS, genQuestion, newGenId } from '../../src/engine/generate';
import { rng } from '../../src/engine/util';

describe('ネットワーク', () => {
  it.each(Object.entries(NET_LEVELS))('レベル%sは初期状態では失敗し、解答で成功する', (_k, l) => {
    expect(netSolved(l, startCfg(l))).toBe(false);
    expect(netSolved(l, { set: { ...startCfg(l).set, ...l.solution.set }, cables: l.solution.cables ?? [], allow: l.solution.allow ?? startCfg(l).allow })).toBe(true);
  });
  it('失敗したら止まった場所と理由を返す', () => { const l = NET_LEVELS[3]; const r = build(l, { ...startCfg(l), set: { 'a.gw': '192.168.1.1', 'b.gw': '192.168.1.1' } }).send(l.tests[0]); expect(r.ok).toBe(false); expect(r.stop).toBe('b'); expect(r.reason).toContain('返事'); });
});
describe('SQL', async () => {
  const SQL = await initSqlJs();
  it.each(Object.entries(SQL_LEVELS).filter(([, l]) => l.missions))('レベル%sの模範解答が動き、部品だけで組み立てられる', (_k, l) => {
    for (const m of l.missions!) {
      const db = new SQL.Database(); db.run(SCHEMA_SQL); const res = db.exec(m.answer);
      const fromTokens = new SQL.Database(); fromTokens.run(SCHEMA_SQL); const r2 = fromTokens.exec(m.tokens.join(' '));
      if (m.probe) { const a = db.exec(m.probe)[0]; expect(a.values).toEqual([['A', 9], ['禁', 1]]); expect(sameTable(a, fromTokens.exec(m.probe)[0])).toBe(true); }
      else { expect(res[0].values.length).toBeGreaterThan(0); expect(sameTable(res[0], r2[0], m.ordered)).toBe(true); }
    }
  });
  it('物語の事実と一致する', () => { const db = new SQL.Database(); db.run(SCHEMA_SQL); expect(db.exec(SQL_LEVELS[6].missions![1].answer)[0].values).toEqual([[4]]); expect(db.exec(SQL_LEVELS[4].missions![1].answer)[0].values).toEqual([['クロウ']]); expect(db.exec(SQL_LEVELS[7].missions![0].answer)[0].values.flat()).toEqual(['星図', '航海記']); });
});
describe('防衛', () => {
  it('予算内で全脅威を防ぐ組合せは1つだけ', () => { let n = 0; for (let b = 0; b < 2 ** CONTROLS.length; b++) { const r = defend(CONTROLS.filter((_, i) => b & (1 << i)).map((c) => c.id)); if (r.cost <= DEFEND.budget && r.damage === 0) n++; } expect(n).toBe(1); expect(THREATS.length).toBe(4); });
  it('怪しいメールには手がかりがある', () => { for (const m of Object.values(MAILS).flat()) expect(m.bad ? m.clue !== null : m.clue === null).toBe(true); });
});
describe('検品', () => { it.each(Object.entries(BUG_LEVELS))('レベル%sは制限回数で全不良を見つけられる', (_k, l) => { const s = new Set(l.solution.flatMap((a) => found(l, a))); expect(s.size).toBe(l.bugs.length); expect(l.solution.length).toBeLessThanOrEqual(l.max); }); });
describe('工程', () => {
  it('クリティカルパス', () => { expect(cpm(CP_LEVELS[1].tasks)).toMatchObject({ total: 11, critical: ['A', 'B', 'D'] }); expect(cpm(CP_LEVELS[3].tasks)).toMatchObject({ total: 15, critical: ['B', 'E', 'F', 'G'] }); });
  it.each(Object.entries(PJ_LEVELS))('レベル%sは期限と予算の中で完成できる', (_k, l) => { let best: string | null = null; for (let h = 0; h <= l.maxPeople - l.people; h++) { let s = pjStart(l); let c = 0; while (!pjDone(s) && s.week <= l.weeks) { const hire = s.week === 1 ? h : 0; s = pjStep(l, s, pjAuto(l, s, s.people + hire), hire); } for (const e of l.events) c += e.choices[0].cost ?? 0; if (pjDone(s) && s.week - 1 <= l.weeks && s.cost + c <= l.budget) best = `増員${h} ${s.week - 1}週 費用${s.cost + c}`; } expect(best).not.toBeNull(); });
});
describe('稼働率', () => { it.each(Object.entries(AV_LEVELS))('レベル%sは予算内で目標に届く', (_k, l) => { let ok = 0; for (let a = 1; a < 4; a++) for (let b = 1; b < 4; b++) for (let c = 1; c < 4; c++) if (avail(l, [a, b, c]) >= l.goal && avCost(l, [a, b, c]) <= l.budget) ok++; expect(ok).toBeGreaterThan(0); expect(avail(l, [1, 1, 1])).toBeLessThan(l.goal); }); });
describe('経営', () => {
  it('小さな店は目標利益に届き、赤字にもなる', () => { const l = BEP_LEVELS[1]; const ps = Array.from({ length: 31 }, (_, i) => 100 + i * 10).map((p) => profit(p, l.vc, l.demand(p), l.fixed)); expect(Math.max(...ps)).toBeGreaterThanOrEqual(l.goal); expect(Math.min(...ps)).toBeLessThan(0); });
  it('新商品は小型の機械が最大ではなく、計算で1つに決まる', () => { const l = BEP_LEVELS[3]; const v = l.plans!.map((p) => profit(500, p.vc, 300, p.fixed)); expect(v).toEqual([20000, 35000, 24000]); });
  it.each(Object.entries(YEAR_LEVELS))('レベル%sは適切な判断で目標に届き、適当では届かない', (_k, l) => { const play = (price: number, good: boolean) => { let s = { cash: l.cash, stock: 0, rep: 0 }; for (let q = 0; q < 4; q++) { const c = l.events[q].choices[good ? 0 : 1]; s.cash += c.cash; s.rep += c.rep; const r = quarter(l, q, s, price, Math.max(0, demandAt(l, q, price, s.rep) - s.stock)); s = { ...s, cash: r.cash, stock: r.stock }; } return s.cash; }; const best = Math.max(...[600, 700, 800, 900, 1000].map((p) => play(p, true))); expect(best).toBeGreaterThanOrEqual(l.goal); expect(play(400, false)).toBeLessThan(l.goal); });
});
describe('自動生成問題', () => {
  it.each(GEN_IDS)('%s は300通り作っても選択肢が4つで重ならず、正解が1つ', (g) => { const r = rng(7); for (let i = 0; i < 300; i++) { const id = newGenId(g, r), q = genQuestion(id)!; expect(q.choices.length, q.q).toBe(4); expect(new Set(q.choices.map((c) => c.t)).size).toBe(4); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.choices.every((c) => !/NaN|undefined|Infinity/.test(c.t + c.why)), JSON.stringify(q)).toBe(true); expect(genQuestion(id)).toEqual(q); } expect(GENERATORS[g].goal).toBeTruthy(); });
});
