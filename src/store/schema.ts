import { BALANCE } from '../config/balance';
import type { QArea } from '../data/types';

import { cleanMemos, type MemoPage } from '../engine/memo';
export const SAVE_VERSION = 4;
export interface SrsEntry { box: number; due: string; last: string; seen: number; ok: number; lapses: number }
export interface LogEntry { d: string; q: string; a: QArea; ok: boolean; first: boolean; hint: number; ms: number; m: 'battle' | 'review' | 'dive' | 'exam' | 'gen' }
export interface StageRec { clears: number; stars: number }
export interface ExamAnswer { q: string; sel: number; ms: number; flag: boolean }
export interface ExamRec { id: string; date: string; mode: string; total: number; correct: number; ms: number; areas: Record<string, [number, number]>; answers: { q: string; ok: boolean; ms: number }[]; sel?: number[] }
export interface ExamRun { mode: string; section: number; answers: ExamAnswer[][]; left: number; cur: number }
export interface DiveRun { seed: number; floor: number; hp: number; maxHp: number; relics: string[]; path: string[]; coins: number; done?: 'clear' | 'out' }
export interface QuestState { day: string; base: Record<string, number>; claimed: string[] }
export interface Settings { bgm: number; se: number; mute: boolean; motion: 'auto' | 'full' | 'less'; fontScale: number; goalMin: number; examDate: string; sqlMode: 'block' | 'type' }

export interface Save {
  version: number; createdAt: number; updatedAt: number; lastBackup: number; lastExport: number;
  player: { name: string; avatar: number; xp: number; coins: number; title: string; equip: { tool: string; body: string; chip: string }; companion: string; skills: string[] };
  inventory: { gear: string[]; companions: string[]; items: Record<string, number>; titles: string[] };
  stages: Record<string, StageRec>;
  claimed: string[];
  story: string[];
  srs: Record<string, SrsEntry>;
  log: LogEntry[];
  /** 日ごとの集計 [解答数, 正解数, 学習ミリ秒]。logを間引いても残る */
  days: Record<string, [number, number, number]>;
  areaStats: Record<string, { n: number; ok: number; mini: number }>;
  stats: { correct: number; answered: number; firstSeen: number; firstOk: number; combo: number; bestCombo: number; reviewCorrect: number; miniClears: number; diveClears: number; cleanBoss: number; comebacks: number; stageClears: number };
  streak: { cur: number; best: number; last: string };
  daily: QuestState; weekly: QuestState;
  achievements: string[];
  seenTerms: string[];
  foes: Record<string, number>;
  exams: ExamRec[];
  examRun: ExamRun | null;
  dive: DiveRun | null;
  lastStage: string;
  memos: MemoPage[];
  settings: Settings;
}

export function newSave(name = '', avatar = 0): Save {
  const now = Date.now();
  return {
    version: SAVE_VERSION, createdAt: now, updatedAt: now, lastBackup: 0, lastExport: 0,
    player: { name, avatar, xp: 0, coins: 50, title: '', equip: { tool: 'g_wrench', body: 'g_coverall', chip: '' }, companion: 'c_pico', skills: [] },
    inventory: { gear: ['g_wrench', 'g_coverall'], companions: ['c_pico'], items: { i_patch: 1 }, titles: [] },
    stages: {}, claimed: [], story: [], srs: {}, log: [], days: {}, areaStats: {},
    stats: { correct: 0, answered: 0, firstSeen: 0, firstOk: 0, combo: 0, bestCombo: 0, reviewCorrect: 0, miniClears: 0, diveClears: 0, cleanBoss: 0, comebacks: 0, stageClears: 0 },
    streak: { cur: 0, best: 0, last: '' },
    daily: { day: '', base: {}, claimed: [] }, weekly: { day: '', base: {}, claimed: [] },
    achievements: [], seenTerms: [], foes: {}, exams: [], examRun: null, dive: null, lastStage: 'binary-1', memos: [],
    settings: { bgm: 0.4, se: 0.7, mute: false, motion: 'auto', fontScale: 1, goalMin: BALANCE.dailyGoalMin, examDate: '', sqlMode: 'block' },
  };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 旧バージョンからの移行。1段ずつ順に適用する。 */
const MIGRATIONS: Record<number, (s: Obj) => Obj> = {
  // v1 → v2: 称号を所持品に追加
  1: (s) => { const inv = isObj(s.inventory) ? s.inventory : {}; return { ...s, inventory: { ...inv, titles: Array.isArray(inv.titles) ? inv.titles : [] } }; },
  // v2 → v3: 日ごとの集計を追加（logから復元）
  2: (s) => {
    if (isObj(s.days)) return s;
    const days: Record<string, [number, number, number]> = {};
    if (Array.isArray(s.log)) for (const l of s.log) if (isObj(l) && typeof l.d === 'string') { const x = (days[l.d] ??= [0, 0, 0]); x[0]++; if (l.ok) x[1]++; x[2] += Number(l.ms) || 0; }
    return { ...s, days };
  },
  // v3 → v4: 手書きメモを追加
  3: (s) => ({ ...s, memos: Array.isArray(s.memos) ? s.memos : [] }),
};

/** 型の合わない値を既定値に置き換えながら読み込む。壊れたデータや細工されたデータで落ちないようにする。 */
function conform<T>(def: T, v: unknown): T {
  if (Array.isArray(def)) return (Array.isArray(v) ? v : def) as T;
  if (isObj(def)) {
    if (!isObj(v)) return def;
    const keys = Object.keys(def);
    if (keys.length === 0) return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__' && k !== 'constructor')) as T;
    return Object.fromEntries(keys.map((k) => [k, conform((def as Obj)[k], v[k])])) as T;
  }
  if (typeof def === 'number') return (typeof v === 'number' && Number.isFinite(v) ? v : def) as T;
  if (typeof def === 'string') return (typeof v === 'string' ? v.slice(0, 200) : def) as T;
  if (typeof def === 'boolean') return (typeof v === 'boolean' ? v : def) as T;
  return (v ?? def) as T;
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const strs = (a: unknown[]) => [...new Set(a.filter((x): x is string => typeof x === 'string'))];
const mapObj = <T,>(o: Record<string, unknown>, f: (v: unknown) => T | null) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)] as const).filter((x): x is [string, T] => x[1] !== null));
const nn = (v: unknown, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);

export class SaveError extends Error {}
export function loadSave(raw: unknown): Save {
  if (!isObj(raw)) throw new SaveError('セーブデータの形式ではありません。');
  if (typeof raw.version !== 'number' || !isObj(raw.player)) throw new SaveError('CODE QUEST のセーブデータではありません。');
  if (raw.version > SAVE_VERSION) throw new SaveError('このゲームより新しいバージョンのセーブデータです。ページを再読み込みして、ゲームを更新してください。');
  let s: Obj = raw;
  for (let v = Math.max(1, Math.floor(raw.version)); v < SAVE_VERSION; v++) s = MIGRATIONS[v]?.(s) ?? s;
  const o = conform(newSave(), s);
  o.version = SAVE_VERSION;
  o.player.name = o.player.name.slice(0, 12);
  o.player.xp = nn(o.player.xp); o.player.coins = Math.floor(nn(o.player.coins)); o.player.avatar = Math.floor(nn(o.player.avatar, 5));
  o.player.skills = strs(o.player.skills);
  o.inventory.gear = strs(o.inventory.gear); o.inventory.companions = strs(o.inventory.companions); o.inventory.titles = strs(o.inventory.titles);
  o.inventory.items = mapObj(o.inventory.items, (v) => Math.floor(nn(v, 99)));
  o.claimed = strs(o.claimed); o.story = strs(o.story); o.achievements = strs(o.achievements); o.seenTerms = strs(o.seenTerms);
  o.stages = mapObj(o.stages, (v) => (isObj(v) ? { clears: nn(v.clears), stars: nn(v.stars, 3) } : null));
  o.srs = mapObj(o.srs, (v) => (isObj(v) && typeof v.due === 'string' && DAY.test(v.due) ? { box: Math.floor(nn(v.box, BALANCE.srsIntervals.length - 1)), due: v.due, last: typeof v.last === 'string' ? v.last : v.due, seen: nn(v.seen), ok: nn(v.ok), lapses: nn(v.lapses) } : null));
  o.days = mapObj(o.days, (v) => (Array.isArray(v) && v.length === 3 ? ([nn(v[0]), nn(v[1]), nn(v[2])] as [number, number, number]) : null));
  o.areaStats = mapObj(o.areaStats, (v) => (isObj(v) ? { n: nn(v.n), ok: nn(v.ok), mini: nn(v.mini) } : null));
  o.memos = cleanMemos(o.memos);
  o.foes = mapObj(o.foes, (v) => nn(v));
  o.log = o.log.filter((l) => isObj(l) && typeof l.q === 'string' && typeof l.d === 'string' && typeof l.a === 'string').slice(-BALANCE.maxLog);
  o.exams = o.exams.filter((e) => isObj(e) && typeof e.total === 'number' && typeof e.correct === 'number' && isObj(e.areas) && Array.isArray(e.answers));
  if (!(isObj(o.examRun) && Array.isArray((o.examRun as ExamRun).answers) && typeof (o.examRun as ExamRun).mode === 'string')) o.examRun = null;
  if (!(isObj(o.dive) && typeof (o.dive as DiveRun).seed === 'number' && Array.isArray((o.dive as DiveRun).relics) && Array.isArray((o.dive as DiveRun).path))) o.dive = null;
  o.settings.bgm = nn(o.settings.bgm, 1); o.settings.se = nn(o.settings.se, 1);
  o.settings.fontScale = Math.min(1.3, Math.max(0.9, o.settings.fontScale)); o.settings.goalMin = Math.min(180, Math.max(1, o.settings.goalMin));
  if (!['auto', 'full', 'less'].includes(o.settings.motion)) o.settings.motion = 'auto';
  if (!['block', 'type'].includes(o.settings.sqlMode)) o.settings.sqlMode = 'block';
  if (o.settings.examDate && !DAY.test(o.settings.examDate)) o.settings.examDate = '';
  return o;
}
