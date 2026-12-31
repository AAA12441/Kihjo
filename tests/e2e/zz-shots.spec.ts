import { test } from '@playwright/test';
import { addDays, dayKey } from '../../src/engine/util';
import { dismiss, seed, unlock } from './helpers';
import { BANK, answer, hurry } from './play';
/** 進んだセーブでの見た目を撮る（SHOT=フォルダ を付けたときだけ動く） */
const D = process.env.SHOT;
for (const [w, h] of [[390, 844], [1366, 768]]) test(`見た目 ${w}`, async ({ page }) => {
  test.skip(!D); await page.setViewportSize({ width: w, height: h }); await hurry(page);
  await seed(page, (s) => { unlock(s, 6); s.player.xp = 4200; s.player.title = '頼れるエンジニア'; s.settings.examDate = addDays(dayKey(), 80); s.streak = { cur: 6, best: 9, last: dayKey() }; s.stats.firstSeen = 140; s.stats.firstOk = 88; s.seenTerms = ['2進数', 'CPU'];
    for (let d = 60; d >= 0; d--) { const k = addDays(dayKey(), -d), n = (d * 7) % 5 === 0 ? 0 : 4 + ((d * 13) % 24); if (n) s.days[k] = [n, Math.round(n * (0.5 + (60 - d) / 160)), n * 40000]; for (let i = 0; i < n; i++) { const q = BANK[(d * 31 + i * 7) % BANK.length]; s.log.push({ d: k, q: q.id, a: q.area, ok: (i * 7 + d) % 10 < 5 + (60 - d) / 16, first: true, hint: 0, ms: 40000, m: 'battle' }); s.srs[q.id] = { box: (i + d) % 6, due: addDays(dayKey(), (i % 9) - 1), last: k, seen: 2, ok: 1, lapses: i % 3 }; } }
    for (const e of ['bitbug', 'zerogeist']) s.foes[e] = 2; });
  const shot = async (n: string, full = false) => { await page.waitForTimeout(250); await page.screenshot({ path: `${D}/${w}-${n}.png`, fullPage: full }); };
  for (const [p, n] of [['home', '1home'], ['record', '2record'], ['review', '3review'], ['stage/network-7', '4boss']]) { await page.goto(`./#/${p}`); await page.waitForTimeout(250); await shot(n, n === '2record'); }
  await page.locator('.card').first().click(); await answer(page); await page.waitForTimeout(400); await shot('5explain', w === 390);
  await page.goto('./#/review?subject=B'); await page.locator('.stem').waitFor(); await shot('6b', true); if (await page.getByText('選択肢を開く').isVisible()) await page.getByText('選択肢を開く').click(); await answer(page); await page.goto('./#/dive'); await page.waitForTimeout(400); await shot('8ach'); await dismiss(page); await page.getByRole('button', { name: '潜る', exact: true }).click(); await dismiss(page); await shot('7dive');
});
