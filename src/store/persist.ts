import { loadSave, type Save } from './schema';

/** IndexedDB に「最新」と「1日1回の控え」を保存する。使えない環境では localStorage に切り替える。 */
const DB = 'code-quest', STORE = 'saves', LS = 'code-quest-save';
let dbp: Promise<IDBDatabase> | null = null;
const open = () => (dbp ??= new Promise((ok, ng) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error);
}));
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((ok, ng) => { const t = db.transaction(STORE, mode); const q = f(t.objectStore(STORE)); t.oncomplete = () => ok(q.result); t.onerror = () => ng(t.error); t.onabort = () => ng(t.error); });
}
const lsGet = (k: string) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : undefined; } catch { return undefined; } };

export async function readSave(): Promise<{ save: Save | null; recovered: boolean }> {
  const get = async (k: string) => { try { return await tx('readonly', (s) => s.get(k)); } catch { return undefined; } };
  const cands: [unknown, boolean][] = [];
  const main = await get('main'), ls = lsGet(LS);
  // localStorage は IndexedDB が使えないときと、画面を閉じる直前の書き込みに使う。新しいほうを採用する
  const newer = [main, ls].filter(Boolean).sort((a, b) => (b?.updatedAt ?? 0) - (a?.updatedAt ?? 0));
  newer.forEach((x) => cands.push([x, false]));
  cands.push([await get('backup'), true]);
  let broken = false;
  for (const [c, bk] of cands) {
    if (!c) continue;
    try { return { save: loadSave(c), recovered: bk || broken }; } catch { broken = true; }
  }
  return { save: null, recovered: false };
}
export async function writeSave(s: Save) {
  try { await tx('readwrite', (st) => st.put(s, 'main')); try { localStorage.removeItem(LS); } catch { /* 使えない環境 */ } }
  catch { writeSync(s); }
}
/** ページを離れる直前用。IndexedDBは間に合わないことがあるため localStorage に書く */
export function writeSync(s: Save) { try { localStorage.setItem(LS, JSON.stringify(s)); } catch { /* 容量不足など */ } }
export async function writeBackup(s: Save) { try { await tx('readwrite', (st) => st.put(s, 'backup')); } catch { /* 控えが作れなくても続行 */ } }
export async function wipe() { try { await tx('readwrite', (s) => s.clear()); } catch { /* noop */ } try { localStorage.removeItem(LS); } catch { /* noop */ } }
