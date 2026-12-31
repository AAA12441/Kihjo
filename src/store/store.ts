import { useEffect } from 'react';
import { create } from 'zustand';
import { newSave, type Save, type Settings } from './schema';
import { readSave, wipe, writeBackup, writeSave, writeSync } from './persist';
import { dayKey } from '../engine/util';
import { rollDay, type Notice, type Out } from './actions';
import { se, setVolume } from '../audio/audio';

interface Game {
  ready: boolean; exists: boolean; recovered: boolean; save: Save; notices: Notice[]; term: string | null; toast: string; hold: number; memoOpen: boolean;
  load: () => Promise<void>;
  /** セーブを書き換える唯一の入口。Out を返す処理なら、通知も積む */
  set: (f: (s: Save) => Save | null) => boolean;
  run: <T extends Out>(f: (s: Save) => T | null) => T | null;
  begin: (name: string, avatar: number) => void;
  replace: (s: Save) => void;
  erase: () => Promise<void>;
  settings: (p: Partial<Settings>) => void;
  shiftNotice: () => void; openTerm: (t: string | null) => void; say: (t: string) => void;
}
let timer = 0, toastTimer = 0;
const persist = () => { clearTimeout(timer); timer = window.setTimeout(() => { const { save, exists } = useGame.getState(); if (exists) void writeSave(save); }, 250); };
/** たまったレベルアップは、いちばん新しい1つにまとめる */
const merge = (n: Notice[]) => { const lv = n.filter((x) => x.kind === 'level').at(-1); return n.filter((x) => x.kind !== 'level' || x === lv); };
export const useGame = create<Game>((set, get) => ({
  ready: false, exists: false, recovered: false, save: newSave(), notices: [], term: null, toast: '', hold: 0, memoOpen: false,
  load: async () => {
    const r = await readSave(); if (!r.save) { set({ ready: true }); return; }
    const save = rollDay(r.save); setVolume(save.settings); const today = dayKey();
    if (dayKey(save.lastBackup) !== today) { save.lastBackup = Date.now(); void writeBackup(structuredClone(save)); }
    set({ ready: true, exists: true, recovered: r.recovered, save });
  },
  set: (f) => { const n = f(get().save); if (!n) return false; set({ save: { ...n, updatedAt: Date.now() } }); persist(); return true; },
  run: (f) => { const o = f(get().save); if (!o) return null; set({ save: { ...o.s, updatedAt: Date.now() }, notices: merge([...get().notices, ...o.notices]) }); persist(); return o; },
  begin: (name, avatar) => { set({ exists: true, save: { ...rollDay(newSave(name, avatar)), memos: get().save.memos }, notices: [] }); setVolume(get().save.settings); persist(); },
  replace: (s) => { set({ exists: true, save: rollDay({ ...s, updatedAt: Date.now() }), notices: [] }); setVolume(s.settings); persist(); },
  erase: async () => { clearTimeout(timer); set({ exists: false, save: newSave(), notices: [] }); await wipe(); },
  settings: (p) => { get().set((s) => ({ ...s, settings: { ...s.settings, ...p } })); setVolume(get().save.settings); },
  shiftNotice: () => set({ notices: get().notices.slice(1) }),
  openTerm: (term) => { if (term) { se('tap'); get().set((s) => (s.seenTerms.includes(term) ? null : { ...s, seenTerms: [...s.seenTerms, term] })); } set({ term }); },
  say: (toast) => { clearTimeout(toastTimer); set({ toast }); toastTimer = window.setTimeout(() => set({ toast: '' }), 3200); },
}));
/** 画面を閉じる・隠すときに確実に残す */
export function guardSave() {
  const f = () => { const { save, exists } = useGame.getState(); if (exists) { writeSync(save); void writeSave(save); } };
  addEventListener('pagehide', f); document.addEventListener('visibilitychange', () => { if (document.hidden) f(); });
}
export const act = () => useGame.getState();
/** 会話・戦闘・問題のあいだは、レベルアップなどの演出を待たせる */
export function useHold() { useEffect(() => { useGame.setState((s) => ({ hold: s.hold + 1 })); return () => useGame.setState((s) => ({ hold: s.hold - 1 })); }, []); }
