import type { Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import type { Question } from '../../src/data/types';
import { STAGE, STAGES } from '../../src/data/areas';
import { BIT_LEVELS } from '../../src/games/logic/bits';
import { CIRCUIT_LEVELS } from '../../src/games/logic/circuit';
import { ROBOT_LEVELS, parseShort, type Op } from '../../src/games/logic/robot';
import { TRACE_LEVELS, buildTrace } from '../../src/games/logic/trace';
import { CPU_LEVELS, insText } from '../../src/games/logic/cpu';
import { NET_LEVELS, startCfg } from '../../src/games/logic/net';
import { SQL_LEVELS } from '../../src/games/logic/sql';
import { CONTROLS, INCIDENT, MAILS, SEAL, SEAL_KEYS } from '../../src/games/logic/guard';
import { BUG_LEVELS } from '../../src/games/logic/bughunt';
import { CP_LEVELS, PJ_LEVELS, cpm, pjAuto, pjDone, pjStart, pjStep } from '../../src/games/logic/project';
import { AV_LEVELS, CATS, TICKETS, avCost, avail } from '../../src/games/logic/ops';
import { BEP_LEVELS, YEAR_LEVELS, demandAt, profit, quarter } from '../../src/games/logic/biz';
import { dismiss, expect } from './helpers';

const DIR = 'src/data/questions/';
export const BANK: Question[] = readdirSync(DIR).flatMap((f) => JSON.parse(readFileSync(DIR + f, 'utf8')));
/** 待ち時間だけを短くする。処理の順番は変えない */
export const hurry = (page: Page) => page.addInitScript(() => { const st = window.setTimeout.bind(window), si = window.setInterval.bind(window); window.setTimeout = ((f: () => void, t = 0) => st(f, t >= 300 ? t / 12 : t)) as never; window.setInterval = ((f: () => void, t = 0) => si(f, t < 1000 ? t / 6 : t)) as never; });
const chip = (p: Page, t: string | RegExp) => p.locator('.chip:not([disabled])').filter({ hasText: typeof t === 'string' ? new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) : t }).first();
const btn = (p: Page, n: string | RegExp) => p.getByRole('button', { name: n, exact: typeof n === 'string' }).first();
const range = (p: Page, i: number, v: number) => p.locator('input[type=range]').nth(i).fill(String(v));

export async function solveGame(p: Page, game: string, level: number) {
  await p.locator('.game').waitFor();
  const G: Record<string, () => Promise<void>> = {
    async bits() {
      if (level === 0) { for (let i = 0; i < 3; i++) { const t = await p.locator('.mission').textContent(); const h = /16進数 ([0-9A-F]+)/.exec(t!), d = /：(−?\d+) を作る/.exec(t!); const v = (h ? parseInt(h[1], 16) : Number(d![1].replace('−', '-'))) & 255; for (let k = 0; k < 8; k++) if (((v >> (7 - k)) & 1) !== Number(await p.locator('.bit').nth(k).getAttribute('aria-pressed') === 'true')) await p.locator('.bit').nth(k).click(); await btn(p, /次の扉へ|扉を開ける/).click(); } return; }
      for (const g of BIT_LEVELS[level].goals) {
        if (g.only) { const n = g.tools!.includes('add') ? 1 : 3; for (let i = 0; i < n; i++) await btn(p, g.tools!.includes('add') ? '＋50' : '左へシフト').click(); }
        else if (g.tools?.includes('not')) { await btn(p, '反転').click(); await btn(p, '＋1').click(); }
        else for (let k = 0; k < 8; k++) if ((g.target ^ g.start) & (128 >> k)) await p.locator('.bit').nth(k).click();
        await btn(p, /次の扉へ|扉を開ける/).click();
      }
    },
    async circuit() {
      const L = CIRCUIT_LEVELS[level], src = (s: string) => (/^g\d/.test(s) ? `ゲート${Number(s.slice(1)) + 1}` : s), row = (l: string) => p.locator('.panel .row').filter({ hasText: new RegExp(`^${l}`) });
      for (const [i, g] of L.solution.gates.entries()) { await row('編集する場所').getByText(`枠${i + 1}`, { exact: true }).click(); await row('種類').locator('.chip').filter({ hasText: new RegExp(`^${g.kind}　`) }).click(); if (g.kind === 'NOT') await row('入力').getByText(src(g.in[0]!), { exact: true }).click(); else { await row('上の入力').getByText(src(g.in[0]!), { exact: true }).click(); await row('下の入力').getByText(src(g.in[1]!), { exact: true }).click(); } }
      for (const [i, o] of L.solution.outs.entries()) { await row('編集する場所').getByText(L.outs[i].name, { exact: true }).click(); await row('つなぐ信号').getByText(src(o!), { exact: true }).click(); }
      await btn(p, '通電テスト').click();
    },
    async cpu() { const L = CPU_LEVELS[level]; for (const i of L.solution) { if (L.regs === 2) await p.locator('.chip').getByText(`GR${i.r}`, { exact: true }).or(p.locator('.chip', { hasText: new RegExp(`^GR${i.r}$`) })).first().click(); await p.locator('.palette').getByText(insText(i), { exact: true }).click(); } await btn(p, '動かす').click(); },
    async cache() { for (let i = 0; i < 40; i++) { if (await p.getByText('できた！').isVisible()) return; const go = p.getByRole('button', { name: /棚から取り出す|棚に入れる/ }); if (await go.isVisible()) { await go.click(); continue; } const lru = /LRU/.test((await p.locator('.mission').textContent())!), bs = p.getByRole('button', { name: /追い出す/ }), t = await bs.allTextContents(); const v = t.map((x) => Number((lru ? /使った：(\d+)/ : /入った：(\d+)/).exec(x)![1])); await bs.nth(v.indexOf(Math.min(...v))).click(); } },
    async robot() {
      const L = ROBOT_LEVELS[level], N: Partial<Record<Op, string>> = { fwd: '前へ進む', left: '左を向く', right: '右を向く', loop: 'くり返す', while: '前が空いている間くり返す', if: 'もし前が空いていれば', call: '関数Fを呼ぶ' };
      const put = async (s: string) => { const bs = parseShort(s); for (const [i, b] of bs.entries()) { if (b.op === 'end' || b.op === 'else') await p.locator('button.blk').nth(i).click(); else { await p.locator('.palette').getByText(N[b.op]!, { exact: true }).click(); if (b.op === 'loop') for (let k = 3; k !== b.n; k += Math.sign(b.n! - 3)) await btn(p, b.n! > 3 ? '回数を増やす' : '回数を減らす').click(); } } };
      await put(L.solution); if (L.fnSolution) { await p.getByRole('tab', { name: '関数F' }).click(); await put(L.fnSolution); } await btn(p, '動かす').click();
    },
    async trace() { for (const a of buildTrace(TRACE_LEVELS[level]).asks) { const run = btn(p, /次の問いまで動かす/), o = p.locator('.palette').getByText(a.answer, { exact: true }); await run.or(o).first().waitFor(); if (await run.isVisible()) await run.click(); await o.click({ timeout: 15000 }); } const last = btn(p, /最後まで動かす/), fin = btn(p, '結果を確かめる'); await last.or(fin).first().waitFor(); if (await last.isVisible()) await last.click(); await fin.click({ timeout: 15000 }); },
    async net() {
      const L = NET_LEVELS[level], st = startCfg(L);
      for (const [k, v] of Object.entries(L.solution.set ?? {})) { if (st.set[k] === v) continue; const [id, key] = k.split('.'); await p.locator('.nd', { hasText: L.nodes.find((n) => n.id === id)!.name }).first().click(); const lab = L.fields.find((f) => f.node === id && f.key === key)!.label; await p.locator('.stack.tight', { hasText: `${lab}を選ぶ` }).last().getByText(String(v), { exact: true }).click(); }
      for (const [a, b] of L.solution.cables ?? []) { const n = (x: string) => L.nodes.find((q) => q.id === x)!.name, c = p.locator('.chip', { hasText: `${n(a)} ― ${n(b)}` }); if ((await c.getAttribute('aria-pressed')) !== 'true') await c.click(); }
      if (L.fw && L.solution.allow) { await p.locator('.nd', { hasText: L.nodes.find((n) => n.id === L.fw!.node)!.name }).first().click(); for (const x of L.fw.ports) { const c = p.locator('.chip', { hasText: x.label }), on = (await c.getAttribute('aria-pressed')) === 'true'; if (on !== L.solution.allow.includes(x.p)) await c.click(); } }
      await btn(p, '送ってみる').click();
    },
    async sql() {
      const L = SQL_LEVELS[level]; if (L.norm) { for (const c of L.norm.cols) { await chip(p, c.c).click(); await p.locator('button.panel', { hasText: `${L.norm.tables[c.t].name}表` }).click(); } await btn(p, 'この形で確かめる').click(); return; }
      for (const M of L.missions!) { for (const t of M.tokens) { await p.locator('.palette .chip:not([disabled])').getByText(t, { exact: true }).or(p.locator('.palette .chip:not([disabled])', { hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) })).first().click(); } await btn(p, '実行する').click(); await btn(p, /次の依頼へ|報告する/).click(); }
    },
    async guard() {
      if (level === 2) { let ids: string[] = []; for (let b = 0; b < 2 ** CONTROLS.length; b++) { const c = CONTROLS.filter((_, i) => b & (1 << i)); if (c.reduce((n, x) => n + x.cost, 0) <= 10 && new Set(c.flatMap((x) => x.stops)).size === 4) ids = c.map((x) => x.name); } for (const n of ids) await chip(p, `${n}（`).click(); await btn(p, '夜を迎える').click(); return; }
      if (level === 3) { for (const l of INCIDENT.log.filter((x) => x.bad)) await chip(p, l.t).click(); await btn(p, 'この行を報告する').click(); for (const s of INCIDENT.steps) await chip(p, s.t).click(); return; }
      if (level === 5) { for (const s of SEAL) await chip(p, SEAL_KEYS[s.ans]).click(); return; }
      for (const m of MAILS[level]) { await btn(p, m.bad ? 'あやしい' : '安全').click(); if (m.bad) await chip(p, m.body[m.clue!]).click(); await btn(p, /次の便り|見張りを終える/).click(); }
    },
    async bughunt() { const L = BUG_LEVELS[level]; for (const s of L.solution) { for (const [i, x] of L.inputs.entries()) if (x.bool) await p.locator('.chip').getByText(x.bool[s[i]], { exact: true }).click(); else await p.getByLabel(x.name, { exact: true }).fill(String(s[i])); await btn(p, /^検品する/).click(); if (await p.getByText('できた！').isVisible()) return; } },
    async project() {
      if (level % 2) { for (const id of cpm(CP_LEVELS[level].tasks).critical) await p.getByRole('button', { name: new RegExp(`^作業${id} `) }).click(); await btn(p, 'この道が最長').click(); return; }
      const L = PJ_LEVELS[level]; type C = [number, number[]]; const play = ([h, ev]: C) => { let s = pjStart(L); while (!pjDone(s) && s.week <= L.weeks) { s = pjStep(L, s, pjAuto(L, s, s.people + (s.week === 1 ? h : 0)), s.week === 1 ? h : 0); if (pjDone(s) || s.week > L.weeks) break; const e = L.events.findIndex((x) => x.week === s.week); if (e >= 0) { const c = L.events[e].choices[ev[e]], left = { ...s.left }; if (c.add) left[level === 2 ? 'D' : left.B > 0 ? 'B' : 'D'] += c.add; s = { ...s, left, cost: s.cost + (c.cost ?? 0), qual: Math.min(100, s.qual + (c.qual ?? 0)) }; } } return pjDone(s) && s.week - 1 <= L.weeks && s.cost <= L.budget && s.qual >= L.quality; };
      const all: C[] = [0, 1, 2, 3].filter((h) => L.people + h <= L.maxPeople).flatMap((h) => Array.from({ length: 2 ** L.events.length }, (_, b): C => [h, L.events.map((_, i) => (b >> i) & 1)])), win = all.find(play); if (!win) throw new Error('勝てる進め方がない');
      for (let i = 0; i < win[0]; i++) await btn(p, '人を増やす').click();
      for (let w = 0; w < 14; w++) { if (await p.getByText('できた！').isVisible()) return; const ev = p.getByText('できごと：'); if (await ev.isVisible()) { const t = (await p.locator('.hint', { hasText: 'できごと：' }).textContent())!, k = L.events.findIndex((e) => t.includes(e.text)); await btn(p, L.events[k].choices[win[1][k]].t).click(); } await btn(p, 'おまかせで割り当て').click(); await btn(p, '1週間進める').click(); }
    },
    async ops() {
      if (level % 2) { for (const t of TICKETS[level]) { await chip(p, CATS.find((c) => c.id === t.cat)!.name).click(); if (level === 3) await btn(p, `優先度${'高中低'[t.pr - 1]}`).click(); await btn(p, /次の依頼|当直を終える/).click(); } return; }
      const L = AV_LEVELS[level]; for (let k = 0; k < 27; k++) { const n = [1 + (k % 3), 1 + (Math.floor(k / 3) % 3), 1 + Math.floor(k / 9)]; if (avail(L, n) >= L.goal && avCost(L, n) <= L.budget) { for (const [i, x] of n.entries()) for (let j = 1; j < x; j++) await btn(p, `${L.parts[i].name}を増やす`).click(); break; } } await btn(p, 'この構成で動かす').click();
    },
    async biz() {
      if (level === 1) { const L = BEP_LEVELS[1]; for (let v = L.price[0]; v <= L.price[1]; v += L.price[2]) if (profit(v, L.vc, L.demand(v), L.fixed) >= L.goal) { await range(p, 0, v); break; } await btn(p, 'この値段で開店する').click(); return; }
      if (level === 3) { const L = BEP_LEVELS[3], f = L.plans!.map((x) => profit(L.price[0], x.vc, L.units!, x.fixed)); await chip(p, L.plans![f.indexOf(Math.max(...f))].name).click(); await btn(p, /に決める$/).click(); return; }
      const L = YEAR_LEVELS[level]; let s = { cash: L.cash, stock: 0, rep: 0 };
      for (let q = 0; q < 4; q++) { const c = L.events[q].choices.find((x) => x.good)!; await btn(p, c.t).click(); s = { ...s, cash: s.cash + c.cash, rep: s.rep + c.rep }; await btn(p, '仕入れを決める').click(); let best = { v: -1e9, price: 700, buy: 0 }; for (let pr = 400; pr <= 1200; pr += 20) { const d = Math.min(260, Math.max(0, Math.floor((demandAt(L, q, pr, s.rep) - s.stock) / 5) * 5)), r = quarter(L, q, s, pr, d); if (r.cash > best.v) best = { v: r.cash, price: pr, buy: d }; } await range(p, 0, best.price); await range(p, 1, best.buy); await btn(p, 'この計画で売る').click(); const r = quarter(L, q, s, best.price, best.buy); s = { ...s, cash: r.cash, stock: r.stock }; await btn(p, /次の期へ|決算を見る/).click(); }
    },
  };
  await G[game](); await expect(p.getByText('できた！')).toBeVisible({ timeout: 20000 }); await btn(p, '続ける').click();
}
const RIGHT = Object.fromEntries(BANK.map((q) => [q.q + (q.code ?? ''), q.choices[q.answer].t]));
const STEM = Object.fromEntries(BANK.map((q) => [q.q, 1]));
/** 表示中の問題に答える。用意した問題は正解を、生成問題は当たるまで選ぶ（2回まで） */
export async function answer(p: Page, right = true) {
  const recall = p.getByRole('button', { name: /思い出した|選択肢を見る/ }).first(); if (await recall.isVisible().catch(() => false)) await recall.click();
  await p.locator('.choice').first().waitFor();
  const stem = (await p.locator('.stem').first().evaluate((e) => e.textContent!)), want = BANK.find((q) => STEM[stem] && q.q === stem); const texts = await p.locator('.choice span:first-of-type').evaluateAll((e) => e.map((x) => x.textContent!));
  if (want) { const t = RIGHT[want.q + (want.code ?? '')], all = BANK.filter((q) => q.q === stem).map((q) => q.choices[q.answer].t); const i = texts.findIndex((x) => x === t || all.includes(x)); if (right && i >= 0) { await p.locator('.choice').nth(i).click(); return; } if (!right) { for (let k = 0, n = 0; k < 4 && n < 2; k++) if (k !== i) { await p.locator('.choice').nth(k).click(); n++; } return; } }
  for (let k = 0; k < 4; k++) { const c = p.locator('.choice').nth(k); if (await c.isDisabled()) { if (await btn(p, NEXT).isVisible()) return; continue; } await c.click(); if (await btn(p, NEXT).isVisible()) return; }
}
export const NEXT = /^(戦いに戻る|次の問題|結果を見る|話を終える|先へ進む|次へ)$/;
export async function fight(p: Page, area: string, gate: [string, number]) {
  for (let i = 0; i < 70; i++) {
    const card = p.locator('.card').first(), end = p.locator('.gold', { hasText: /クリア！|復旧した！/ }).or(p.locator('.talk')).or(p.getByRole('dialog', { name: '宝箱' })).or(p.getByText('道を選ぶ')).or(p.getByText('遺物を1つ選ぶ')).or(p.getByText('深層を踏破した！')).first();
    await card.or(end).or(p.getByText('再起動する')).first().waitFor({ timeout: 8000 });
    if (await end.isVisible()) return i;
    if (await p.getByText('再起動する').isVisible()) { await p.getByText('再起動する').click(); continue; }
    const g = p.getByRole('button', { name: /装置を直してバリアを破る/ }); if (await g.isVisible()) { await g.click(); await solveGame(p, ...gate); continue; }
    const atk = p.locator('.card.k-atk').first(); await ((await atk.count()) ? atk : card).click(); await answer(p); await btn(p, NEXT).click();
  }
  throw new Error(`${area}: 70手で終わらない`);
}
export async function playStage(p: Page, id: string, gate: [string, number]) {
  const st = STAGE[id]; const skip = p.getByRole('button', { name: '会話を飛ばす' });
  await p.locator('.talk, .battle, .game').first().waitFor(); if (await skip.isVisible()) await skip.click();
  if (st.mini) await solveGame(p, st.mini.game, st.mini.level); else await fight(p, st.area, gate);
  await p.waitForTimeout(80); await dismiss(p); if (await skip.isVisible()) await skip.click(); await dismiss(p);
  await expect(p.getByRole('heading', { name: '結果' })).toBeVisible();
}
export const stagesOf = (a: string) => STAGES.filter((s) => s.area === a);
