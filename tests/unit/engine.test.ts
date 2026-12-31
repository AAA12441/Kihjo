import { describe, expect, it } from 'vitest';
import { newSave, loadSave, SaveError, SAVE_VERSION, type Save } from '../../src/store/schema';
import { answer, areaOpen, buy, claimQuest, clearStage, endDive, finishExam, learnSkill, nextStage, rollDay, skillPoints, stageOpen, trainMini, visitor } from '../../src/store/actions';
import { BANK } from '../../src/data/bank';
import { AREAS, STAGES } from '../../src/data/areas';
import { ENEMIES } from '../../src/data/enemies';
import { GEAR, SKILLS } from '../../src/data/items';
import { BALANCE, levelFromXp } from '../../src/config/balance';
import { dueIds, nextSrs } from '../../src/engine/learning';
import { breakBarrier, deal, foeDamage, makeFoe, newBattle, noFx, resolve, revive, type Card } from '../../src/engine/battle';
import { choicesAt, newDive } from '../../src/engine/dive';
import { dailyQuests, progress } from '../../src/engine/quests';
import { rng } from '../../src/engine/util';

const D = '2027-03-01', good = { ok: true, tries: 1, hints: 0, ms: 1000 }, bad = { ok: false, tries: 2, hints: 1, ms: 1000 };
const fresh = () => rollDay(newSave('テスト', 0), D);

describe('セーブデータ', () => {
  it('書き出して読み込むと同じ内容に戻る', () => { let s = fresh(); s = answer(s, BANK[0], good, 'battle', D).s; s = clearStage(s, 'binary-1', { stars: 3, ms: 1 }, D).s; expect(loadSave(JSON.parse(JSON.stringify(s)))).toEqual(s); });
  it.each([null, 3, 'x', [], {}, { version: 1 }, { version: 'a', player: {} }])('形式のちがうデータを断る: %j', (x) => { expect(() => loadSave(x)).toThrow(SaveError); });
  it('新しすぎるバージョンを断る', () => { expect(() => loadSave({ ...newSave(), version: SAVE_VERSION + 1 })).toThrow('新しいバージョン'); });
  it('古いバージョンを移行し、記録から日ごとの集計を復元する', () => { const s = newSave('旧', 1) as unknown as Record<string, unknown>; delete s.days; delete (s.inventory as Record<string, unknown>).titles; s.version = 1; s.log = [{ d: D, q: 'x', a: 'binary', ok: true, first: true, hint: 0, ms: 5, m: 'battle' }]; const r = loadSave(s); expect(r.version).toBe(SAVE_VERSION); expect(r.days[D]).toEqual([1, 1, 5]); expect(r.inventory.titles).toEqual([]); });
  it('壊れた値を安全な値に直す', () => { const s = JSON.parse(JSON.stringify(newSave('長い名前'.repeat(9), 0))); Object.assign(s.player, { xp: -5, coins: 'たくさん', avatar: 99 }); s.srs = { a: { box: 99, due: 'いつか' }, b: { box: 99, due: D } }; s.settings.fontScale = 40; s.stages = { x: null }; s.exams = [1, {}]; s.dive = 'x'; const r = loadSave(s); expect(r.player).toMatchObject({ xp: 0, coins: 50, avatar: 5 }); expect(r.player.name.length).toBe(12); expect(r.srs).toEqual({ b: { box: 5, due: D, last: D, seen: 0, ok: 0, lapses: 0 } }); expect(r.settings.fontScale).toBe(1.3); expect(r.exams).toEqual([]); expect(r.dive).toBeNull(); });
  it('プロトタイプを汚さない', () => { loadSave(JSON.parse('{"version":3,"player":{"__proto__":{"x":1}},"stages":{"__proto__":{"y":1}}}')); expect(({} as Record<string, unknown>).x ?? ({} as Record<string, unknown>).y).toBeUndefined(); });
});
describe('間隔反復', () => {
  it('正解で 当日→1→3→7→14→30日 と広がる', () => { let e, day = D; const gaps: number[] = []; for (let i = 0; i < 6; i++) { e = nextSrs(e, good, day); gaps.push(Math.round((Date.parse(e.due) - Date.parse(day)) / 864e5)); day = e.due > day ? e.due : day; } expect([...gaps].sort((a, b) => a - b)).toEqual(gaps); expect(gaps.at(-1)).toBe(30); expect(gaps).toEqual(expect.arrayContaining([1, 3, 7, 14, 30].slice(gaps.includes(1) ? 0 : 1))); });
  it('まちがえると当日に戻り、ヒントを使うと伸びが小さい', () => { const e = nextSrs(undefined, bad, D); expect(e.due).toBe(D); expect(e.lapses).toBe(1); const p = { box: 3, due: D, last: '2027-02-20', seen: 3, ok: 3, lapses: 0 }; expect(nextSrs(p, { ...good, hints: 1 }, D).box).toBeLessThan(nextSrs(p, good, D).box); });
  it('まちがえた問題が復習の一覧に入る', () => { const s = answer(fresh(), BANK[3], bad, 'battle', D).s; expect(dueIds(s, D)).toContain(BANK[3].id); });
});
describe('報酬', () => {
  const st = (id: string, s: Save) => clearStage(s, id, { stars: 3, ms: 1 }, D);
  it('同じステージの2回目は少なく、一度きりの報酬は重複しない', () => { let s = fresh(); for (let i = 1; i < 4; i++) s = st(`binary-${i}`, s).s; const a = st('binary-4', s), b = st('binary-4', a.s); const c = (o: typeof a) => o.gains.filter((g) => g.kind === 'coin').reduce((n, g) => n + (g.n ?? 0), 0); expect(c(b)).toBeLessThan(c(a)); expect(b.gains.some((g) => ['gear', 'companion'].includes(g.kind))).toBe(false); expect(new Set(b.s.inventory.gear).size).toBe(b.s.inventory.gear.length); });
  it('クエスト・来訪者・訓練の初回報酬は1回だけ', () => { let s = fresh(); const q = dailyQuests(D, s)[0]; expect(claimQuest(s, q, 'daily', D)).toBeNull(); s = structuredClone(s); s.stats.correct += 99; s.stats.miniClears += 9; s.stats.stageClears += 9; s.stats.reviewCorrect += 99; s.days[D] = [99, 99, 9e6]; if (progress(q, s, s.daily.base, D) >= q.goal) { const o = claimQuest(s, q, 'daily', D)!; expect(o).not.toBeNull(); expect(claimQuest(o.s, q, 'daily', D)).toBeNull(); } const v = visitor(s, 'i_patch', D)!; expect(visitor(v.s, 'i_patch', D)).toBeNull(); const t1 = trainMini(s, 'binary', 1, 'k', D), t2 = trainMini(t1.s, 'binary', 1, 'k', D); expect(t2.s.player.coins - t1.s.player.coins).toBeLessThan(t1.s.player.coins - s.player.coins); });
  it('お金やポイントが足りないと買えない・覚えられない', () => { const s = fresh(); const g = GEAR.find((x) => (x.price ?? 0) > 50)!; expect(buy(s, 'gear', g.id)).toBeNull(); expect(learnSkill(s, SKILLS[0].id)).toBeNull(); expect(skillPoints(s)).toBe(0); });
  it('元のセーブを書き換えない', () => { const s = fresh(), c = JSON.stringify(s); answer(s, BANK[0], good, 'battle', D); clearStage(s, 'binary-1', { stars: 3, ms: 1 }, D); endDive({ ...s, dive: newDive(1, 40) }, true, D); expect(JSON.stringify(s)).toBe(c); });
  it('模試は一度だけ記録され、まちがいが復習に入る', () => { const qs = BANK.slice(0, 2), rec = { id: '1', date: D, mode: 'a-short', total: 2, correct: 1, ms: 9, areas: { binary: [1, 2] as [number, number] }, answers: [{ q: qs[0].id, ok: true, ms: 4 }, { q: qs[1].id, ok: false, ms: 5 }] }; const o = finishExam(fresh(), rec, qs); expect(o.s.exams.length).toBe(1); expect(o.s.examRun).toBeNull(); expect(o.s.srs[qs[1].id].lapses).toBe(1); });
});
describe('進行', () => {
  it('順番に進めると、全84ステージが途切れずに開く', () => { let s = fresh(); const seen: string[] = []; for (let i = 0; i < 84; i++) { const id = nextStage(s); expect(stageOpen(s, id, false), id).toBe(true); seen.push(id); s = clearStage(s, id, { stars: 1, ms: 1 }, D).s; } expect(new Set(seen).size).toBe(84); expect(s.achievements).toContain('a_world'); });
  it('最初は1エリアだけ、最終エリアは11エリア復旧後', () => { const s = fresh(); expect(AREAS.filter((a) => areaOpen(s, a.id)).map((a) => a.id)).toEqual(['binary']); expect(areaOpen(s, 'final')).toBe(false); });
  it('連続日数は、翌日で増え、間があくと1に戻る', () => { let s = answer(fresh(), BANK[0], good, 'battle', D).s; s = answer(s, BANK[1], good, 'battle', '2027-03-02').s; expect(s.streak.cur).toBe(2); s = answer(s, BANK[2], good, 'battle', '2027-03-09').s; expect(s.streak).toMatchObject({ cur: 1, best: 2 }); });
});
/** atk は装備とスキルの成長分。初級者（1回目60%、2回目65%）が、意図を見て行動した場合の戦い */
export function simulate(id: string, order: number, level: number, p: number, r: () => number, atk = 0) {
  let b = newBattle(makeFoe(id, order), level, { ...noFx(), atk }); const q = (d: number) => ({ ...BANK[0], concept: r() < 0.5 ? ENEMIES.find((e) => e.id === id)!.weak[0] : 'x', diff: d }) as typeof BANK[0];
  for (let t = 1; t < 200; t++) {
    b = deal(b, [q(2), q(2), q(2)], r); const def = b.hand.find((c) => c.kind === 'def'), fix = b.hand.find((c) => c.kind === 'fix'), atk = b.hand.find((c) => c.kind === 'atk')!;
    if (b.foe.barrier) b = breakBarrier(b)[0];
    const c: Card = b.foe.wait <= 1 && def && b.shield < foeDamage(b.foe) ? def : b.hp < b.max * 0.4 && fix ? fix : atk;
    const one = r() < p, two = r() < 0.65, [n, rep] = resolve(b, c, { ok: one || two, tries: one ? 1 : 2, hints: one ? 0 : 1 }); b = n;
    if (rep.win) return { t, revived: b.revived }; if (rep.down) b = revive(b);
  }
  return { t: 999, revived: b.revived };
}
describe('戦闘バランス', () => {
  const r = rng(5), rows = STAGES.filter((s) => s.enemy).map((s) => { const o = AREAS.find((a) => a.id === s.area)!.order, lv = Math.max(1, o * 2 - 1), N = 200, x = Array.from({ length: N }, () => simulate(s.enemy!, o, lv, 0.6, r, 1 + Math.floor(o / 2))); return { id: s.id, tier: ENEMIES.find((e) => e.id === s.enemy)!.tier, turns: x.reduce((n, y) => n + y.t, 0) / N, down: x.filter((y) => y.revived).length / N }; });
  it('雑魚は3〜8問、中ボスは6〜14問、ボスは7〜21問で終わる', () => { if (process.env.SHOW) console.table(rows); for (const x of rows) { expect(x.turns, x.id).toBeGreaterThan({ mob: 3, mid: 6, boss: 7 }[x.tier]); expect(x.turns, x.id).toBeLessThan({ mob: 8, mid: 14, boss: 21 }[x.tier]); } });
  it('正解しないと1点も減らせない', () => { const b = deal(newBattle(makeFoe('bitbug', 1), 99, { ...noFx(), atk: 99 }), [BANK[0], BANK[0], BANK[0]], r); expect(resolve(b, b.hand.find((c) => c.kind === 'atk')!, { ok: false, tries: 2, hints: 0 })[0].foe.hp).toBe(b.foe.hp); });
  it('苦手な人（正答率35%）でも、再起動を使えば必ず終わる', () => { for (const x of rows) for (let i = 0; i < 5; i++) { const s = STAGES.find((y) => y.id === x.id)!; expect(simulate(s.enemy!, AREAS.find((a) => a.id === s.area)!.order, AREAS.find((a) => a.id === s.area)!.order, 0.35, r).t).toBeLessThan(120); } });
  it('レベルは、全エリアを1周する間に20前後まで上がる計算になる', () => { expect(levelFromXp(84 * 60 + 400 * 12).level).toBeGreaterThan(15); expect(BALANCE.maxLevel).toBe(99); });
});
describe('深層ダイブ', () => { it('どの種でも、各階に選べる道があり、最深部は大物になる', () => { for (let seed = 1; seed < 200; seed++) { const d = newDive(seed, 40); for (let f = 0; f < BALANCE.dungeon.floors; f++) { const c = choicesAt({ ...d, floor: f }, [...AREAS[0].mob, AREAS[0].mid]); expect(c.length).toBeGreaterThan(0); for (const n of c) if (['battle', 'elite', 'core'].includes(n.kind)) expect(n.foe).toBeTruthy(); if (f === BALANCE.dungeon.floors - 1) expect(c.every((n) => n.kind === 'core')).toBe(true); } } }); });
