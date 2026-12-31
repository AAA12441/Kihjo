/** セーブデータを書き換える処理。すべて「前のセーブ → 新しいセーブ」の純粋関数にして、テストしやすくする。 */
import { BALANCE, levelFromXp } from '../config/balance';
import { ACHIEVEMENTS, areaTitle } from '../data/achievements';
import { AREAS, STAGE } from '../data/areas';
import { ABILITIES, CHEST_GEAR, COMPANIONS, COMPANION_BY, GEAR_BY, ITEM_BY, ITEMS, SKILLS } from '../data/items';
import type { AreaId, Question } from '../data/types';
import { addFx } from '../engine/battle';
import { nextSrs, type Answer } from '../engine/learning';
import { dailyQuests, progress, startCounters, WEEKLY, type Quest } from '../engine/quests';
import { addDays, dayKey, weekKey } from '../engine/util';
import type { ExamRec, LogEntry, Save } from './schema';

export type Gain = { kind: 'xp' | 'coin' | 'gear' | 'item' | 'companion' | 'title' | 'ability' | 'skill'; id?: string; n?: number; name: string };
export type Notice = { kind: 'level'; level: number } | { kind: 'ach'; id: string };
export interface Out { s: Save; gains: Gain[]; notices: Notice[] }
const clone = (s: Save): Save => structuredClone(s);

export const heroFx = (s: Save) => addFx(...Object.values(s.player.equip).map((id) => GEAR_BY[id]?.fx), COMPANION_BY[s.player.companion]?.fx, ...SKILLS.filter((k) => s.player.skills.includes(k.id)).map((k) => k.fx));
export const clearedAreas = (s: Save) => AREAS.filter((a) => s.stages[`${a.id}-7`]?.clears).length;
/** 次の2エリアまで選べる。最終ダンジョンは、ほかの11エリアすべてのクリアが条件 */
export const areaOpen = (s: Save, id: AreaId) => { const i = AREAS.findIndex((a) => a.id === id); if (id === 'final') return clearedAreas(s) >= 11; const before = AREAS.slice(0, i).filter((a) => !s.stages[`${a.id}-7`]?.clears).length; return i === 0 || (clearedAreas(s) > 0 && before <= 1) || !!s.stages[`${id}-1`]; };
export const areaLit = (s: Save, id: AreaId) => [1, 2, 3, 4, 5, 6, 7].filter((n) => s.stages[`${id}-${n}`]?.clears).length / 7;
export const stageOpen = (s: Save, id: string, hiddenReady: boolean) => { const st = STAGE[id]; if (!st || !areaOpen(s, st.area)) return false; if (st.kind === 'hidden') return hiddenReady && !!s.stages[`${st.area}-7`]?.clears; return st.index === 0 || !!s.stages[`${st.area}-${st.index}`]?.clears; };
export const abilitiesOf = (s: Save) => ABILITIES.filter((a) => s.stages[`${a.area}-7`]?.clears);
export const skillPoints = (s: Save) => levelFromXp(s.player.xp).level - 1 + clearedAreas(s) - SKILLS.filter((k) => s.player.skills.includes(k.id)).reduce((n, k) => n + k.cost, 0);
/** 次に進むステージ */
export function nextStage(s: Save): string { for (const a of AREAS) if (areaOpen(s, a.id)) for (let n = 1; n <= 7; n++) if (!s.stages[`${a.id}-${n}`]?.clears) return `${a.id}-${n}`; return 'final-7'; }

/** 日付が変わったときの処理。日・週のクエストを入れ替える。 */
export function rollDay(s0: Save, today = dayKey()): Save {
  const wk = weekKey(today); if (s0.daily.day === today && s0.weekly.day === wk) return s0;
  const s = clone(s0);
  if (s.daily.day !== today) s.daily = { day: today, base: startCounters(s, today), claimed: [] };
  if (s.weekly.day !== wk) s.weekly = { day: wk, base: startCounters(s, today), claimed: [] };
  return s;
}
function touch(s: Save, today: string) {
  if (s.streak.last === today) return;
  s.streak.cur = s.streak.last === addDays(today, -1) ? s.streak.cur + 1 : 1;
  s.streak.last = today; s.streak.best = Math.max(s.streak.best, s.streak.cur);
}
/** 経験値とコインを足し、レベルアップと実績を調べて返す */
function settle(s: Save, before: number, gains: Gain[]): Out {
  const notices: Notice[] = []; const lv = levelFromXp(s.player.xp).level;
  if (lv > before) notices.push({ kind: 'level', level: lv });
  for (const a of ACHIEVEMENTS) if (!s.achievements.includes(a.id) && a.value(s) >= a.goal) {
    s.achievements.push(a.id); s.player.coins += a.coin; notices.push({ kind: 'ach', id: a.id });
    if (a.title && !s.inventory.titles.includes(a.title)) { s.inventory.titles.push(a.title); if (!s.player.title) s.player.title = a.title; }
  }
  return { s, gains, notices };
}
const lvOf = (s: Save) => levelFromXp(s.player.xp).level;
const addXp = (s: Save, n: number, g: Gain[]) => { const v = Math.round(n * (1 + heroFx(s).xp)); s.player.xp += v; if (v) g.push({ kind: 'xp', n: v, name: `経験値 ${v}` }); return v; };
const addCoin = (s: Save, n: number, g: Gain[]) => { const v = Math.round(n * (1 + heroFx(s).coin)); s.player.coins += v; if (v) g.push({ kind: 'coin', n: v, name: `${v}コイン` }); };

export function answer(s0: Save, q: Question, a: Answer, mode: LogEntry['m'], today = dayKey()): Out & { xp: number } {
  const s = clone(rollDay(s0, today)), before = lvOf(s), prev = s.srs[q.id], X = BALANCE.xp, gains: Gain[] = [];
  const ms = Math.min(a.ms, 10 * 60000), first = !prev && !s.log.some((l) => l.q === q.id);
  const wasDue = prev ? prev.due <= today : true;
  if (!q.generated || !a.ok || prev) { const e = nextSrs(prev, a, today); if (q.generated && e.box >= 3) delete s.srs[q.id]; else s.srs[q.id] = e; }
  s.log.push({ d: today, q: q.id, a: q.area, ok: a.ok && a.tries === 1, first, hint: a.hints, ms, m: mode });
  if (s.log.length > BALANCE.maxLog) s.log.splice(0, s.log.length - BALANCE.maxLog);
  const d = (s.days[today] ??= [0, 0, 0]); d[0]++; if (a.ok && a.tries === 1) d[1]++; d[2] += ms;
  const st = (s.areaStats[q.area] ??= { n: 0, ok: 0, mini: 0 }); st.n++; if (a.ok && a.tries === 1) st.ok++;
  s.stats.answered++; if (first) { s.stats.firstSeen++; if (a.ok && a.tries === 1) s.stats.firstOk++; }
  if (a.ok) { s.stats.correct++; if (mode === 'review') s.stats.reviewCorrect++; }
  s.stats.combo = a.ok && a.tries === 1 ? s.stats.combo + 1 : 0; s.stats.bestCombo = Math.max(s.stats.bestCombo, s.stats.combo);
  for (const t of q.terms) if (!s.seenTerms.includes(t)) s.seenTerms.push(t);
  let xp: number = X.retry;
  if (mode === 'exam') xp = a.ok ? X.exam : 1;
  else if (a.ok) xp = (X.correct + X.perDifficulty * q.diff) * (a.hints ? X.hintPenalty : 1) * (a.tries > 1 ? X.secondTry : 1) * (wasDue ? 1 : 0.5) + (first ? X.firstSeenBonus : 0);
  const got = addXp(s, xp, gains); touch(s, today);
  return { ...settle(s, before, gains), xp: got };
}

export interface ClearInfo { stars: number; ms: number; clean?: boolean; comeback?: boolean; foe?: string; mini?: boolean }
export function clearStage(s0: Save, id: string, i: ClearInfo, today = dayKey()): Out {
  const s = clone(rollDay(s0, today)), before = lvOf(s), st = STAGE[id], gains: Gain[] = [], first = !s.claimed.includes(id), C = BALANCE.coin, X = BALANCE.xp;
  const rec = s.stages[id] ?? { clears: 0, stars: 0 }; s.stages[id] = { clears: rec.clears + 1, stars: Math.max(rec.stars, i.stars) };
  s.stats.stageClears++; if (i.foe) s.foes[i.foe] = (s.foes[i.foe] ?? 0) + 1; if (i.comeback) s.stats.comebacks++;
  if (i.mini) { mini(s, st.area, i.ms, today); }
  const boss = st.kind === 'boss', k = first ? 1 : C.replayRate;
  addXp(s, ((boss ? X.bossClear : X.stageClear) + (i.mini ? X.mini : 0)) * k, gains);
  addCoin(s, (boss ? C.boss : C.stage) * k, gains);
  if (boss && i.clean) s.stats.cleanBoss++;
  if (first) {
    s.claimed.push(id);
    if (st.kind === 'chest') { addCoin(s, C.chest, gains); const g = GEAR_BY[CHEST_GEAR[st.area]]; if (!s.inventory.gear.includes(g.id)) { s.inventory.gear.push(g.id); gains.push({ kind: 'gear', id: g.id, name: g.name }); } }
    if (st.kind === 'mid') item(s, ITEMS[Math.abs(st.area.length) % ITEMS.length].id, gains);
    if (st.kind === 'hidden') { addCoin(s, 120, gains); ITEMS.forEach((x) => item(s, x.id, gains)); }
    if (boss) {
      const ab = ABILITIES.find((x) => x.area === st.area); if (ab) gains.push({ kind: 'ability', id: ab.id, name: `アビリティ「${ab.name}」` });
      const t = areaTitle(st.area); if (t && !s.inventory.titles.includes(t)) { s.inventory.titles.push(t); gains.push({ kind: 'title', name: `称号「${t}」` }); }
      const cid = ({ binary: 'c_lumen', cpu: 'c_volt', network: 'c_gull', security: 'c_aegis' } as Record<string, string>)[st.area]; if (cid) buddy(s, cid, gains);
      gains.push({ kind: 'skill', n: 1, name: 'スキルポイント 1' });
    }
  }
  touch(s, today); const nx = nextStage(s); s.lastStage = nx;
  return settle(s, before, gains);
}
function mini(s: Save, area: AreaId, ms: number, today: string) { s.stats.miniClears++; const a = (s.areaStats[area] ??= { n: 0, ok: 0, mini: 0 }); a.mini++; const d = (s.days[today] ??= [0, 0, 0]); d[2] += Math.min(ms, 15 * 60000); }
function item(s: Save, id: string, g: Gain[]) { s.inventory.items[id] = Math.min(99, (s.inventory.items[id] ?? 0) + 1); g.push({ kind: 'item', id, name: ITEM_BY[id].name }); }
function buddy(s: Save, id: string, g: Gain[]) { if (!s.inventory.companions.includes(id)) { s.inventory.companions.push(id); g.push({ kind: 'companion', id, name: `仲間「${COMPANION_BY[id].name}」` }); } }

/** 訓練場でのミニゲーム */
export function trainMini(s0: Save, area: AreaId, ms: number, key: string, today = dayKey()): Out {
  const s = clone(rollDay(s0, today)), before = lvOf(s), gains: Gain[] = [], first = !s.claimed.includes(key); mini(s, area, ms, today);
  addXp(s, BALANCE.xp.mini * (first ? 1 : 0.4), gains); if (first) { s.claimed.push(key); addCoin(s, 15, gains); } touch(s, today); return settle(s, before, gains);
}
export function claimQuest(s0: Save, q: Quest, kind: 'daily' | 'weekly', today = dayKey()): Out | null {
  const s = clone(rollDay(s0, today)), st = s[kind], before = lvOf(s);
  const list = kind === 'daily' ? dailyQuests(today, s) : WEEKLY; if (!list.some((x) => x.id === q.id) || st.claimed.includes(q.id) || progress(q, s, st.base, today) < q.goal) return null;
  st.claimed.push(q.id); const g: Gain[] = []; addCoin(s, BALANCE.coin[kind], g); if (kind === 'weekly') item(s, ITEMS[Number(q.id.slice(1)) % 3].id, g); return settle(s, before, g);
}
export function visitor(s0: Save, itemId: string, today = dayKey()): Out | null { const key = `visit:${today}`; if (s0.claimed.includes(key)) return null; const s = clone(rollDay(s0, today)), g: Gain[] = []; s.claimed = [...s.claimed.filter((x) => !x.startsWith('visit:')), key]; item(s, itemId, g); return settle(s, lvOf(s), g); }
export function buy(s0: Save, kind: 'gear' | 'item' | 'companion', id: string): Save | null {
  const s = clone(s0), price = kind === 'gear' ? GEAR_BY[id]?.price : kind === 'item' ? ITEM_BY[id]?.price : COMPANIONS.find((c) => c.id === id)?.price;
  if (!price || s.player.coins < price) return null;
  if (kind === 'gear') { if (s.inventory.gear.includes(id)) return null; s.inventory.gear.push(id); } else if (kind === 'companion') { if (s.inventory.companions.includes(id)) return null; s.inventory.companions.push(id); } else { if ((s.inventory.items[id] ?? 0) >= 99) return null; s.inventory.items[id] = (s.inventory.items[id] ?? 0) + 1; }
  s.player.coins -= price; return s;
}
export function learnSkill(s0: Save, id: string): Save | null { const k = SKILLS.find((x) => x.id === id); if (!k || s0.player.skills.includes(id) || skillPoints(s0) < k.cost || (k.need && !s0.player.skills.includes(k.need))) return null; const s = clone(s0); s.player.skills.push(id); return s; }
export function endDive(s0: Save, clear: boolean, today = dayKey()): Out {
  const s = clone(rollDay(s0, today)), before = lvOf(s), g: Gain[] = [], d = s.dive; if (!d) return { s, gains: g, notices: [] };
  addCoin(s, d.coins + d.floor * BALANCE.dungeon.coinPerFloor, g); addXp(s, d.floor * BALANCE.dungeon.xpPerFloor + (clear ? 60 : 0), g);
  if (clear) { s.stats.diveClears++; if (!s.inventory.gear.includes('g_dive')) { s.inventory.gear.push('g_dive'); g.push({ kind: 'gear', id: 'g_dive', name: GEAR_BY.g_dive.name }); } else item(s, ITEMS[s.stats.diveClears % 3].id, g); }
  s.dive = null; touch(s, today); return settle(s, before, g);
}
export function finishExam(s0: Save, rec: ExamRec, qs: Question[]): Out {
  // 全問の記録をまとめて反映する。セーブの複製は1回で済ませる
  let s = s0; const notices: Notice[] = [], gains: Gain[] = []; let xp = 0;
  rec.answers.forEach((a, i) => { const o = answer(s, qs[i], { ok: a.ok, tries: 1, hints: 0, ms: a.ms }, 'exam', rec.date); s = o.s; notices.push(...o.notices); xp += o.xp; });
  const c = clone(s), before = lvOf(c); c.exams.push(rec); if (c.exams.length > 60) c.exams.shift(); c.examRun = null; const o = settle(c, before, gains); gains.push({ kind: 'xp', n: xp, name: `経験値 ${xp}` });
  return { s: o.s, gains, notices: [...notices, ...o.notices] };
}
