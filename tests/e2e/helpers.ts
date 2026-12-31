import { expect, type Page } from '@playwright/test';
import { newSave, type Save } from '../../src/store/schema';
import { AREAS } from '../../src/data/areas';
import { dayKey } from '../../src/engine/util';

export const clean = (page: Page) => { const errs: string[] = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); }); return errs; };
/** localStorage 経由でセーブを仕込む（正規の読み込み経路を通る） */
export async function seed(page: Page, f: (s: Save) => void = () => {}) {
  const s = newSave('テスト', 0); s.updatedAt = Date.now() + 1000; s.story = AREAS.flatMap((a) => ['intro', 'mid', 'boss', 'end'].map((k) => `${a.id}-${k}`)); s.lastBackup = Date.now(); f(s);
  await page.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('code-quest-save', x); } }, JSON.stringify(s)); return s;
}
export const unlock = (s: Save, upTo = 12) => { AREAS.slice(0, upTo).forEach((a) => { for (let i = 1; i <= 7; i++) { s.stages[`${a.id}-${i}`] = { clears: 1, stars: 3 }; s.claimed.push(`${a.id}-${i}`); } }); s.achievements = ['a_first', 'a_half', 'a_world']; };
export const today = dayKey();
export async function dismiss(page: Page) { for (let i = 0; i < 12; i++) { const b = page.locator('.fx .btn, .fx button[aria-label="宝箱を開ける"]').first(); if (!(await b.isVisible().catch(() => false))) return; await b.click(); await page.waitForTimeout(60); } }
/** 1問を解き終える。right: 正解の文を渡すと正解を選ぶ */
export async function solveOne(page: Page, scope = '') { for (let i = 0; i < 4; i++) { const c = page.locator(`${scope} .choice:not([disabled])`); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(30); } }
export async function saved(page: Page): Promise<Save> { await page.waitForTimeout(400); return page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('code-quest', 1); r.onsuccess = () => { const g = r.result.transaction('saves').objectStore('saves').get('main'); g.onsuccess = () => ok(g.result as never); }; })); }
export { expect };
