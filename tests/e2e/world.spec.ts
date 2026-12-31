import { test } from '@playwright/test';
import { AREAS } from '../../src/data/areas';
import { BARRIER_GAME } from '../../src/engine/battle';
import { GAMES_LIST } from './games-list';
import { clean, dismiss, expect, saved, seed, unlock } from './helpers';
import { hurry, playStage, solveGame } from './play';

/** 世界の最初から最後まで、画面のボタンだけで通せることを確かめる */
AREAS.forEach((a, i) => test(`${a.name}を最初から復旧まで通せる`, async ({ page }) => {
  test.setTimeout(150_000); const errs = clean(page); await hurry(page); await seed(page, (s) => { unlock(s, i); s.player.xp = 150 * i * (1 + i / 3); s.settings.motion = 'less'; s.story = AREAS.slice(0, i).flatMap((x) => ['intro', 'mid', 'boss', 'end'].map((k) => `${x.id}-${k}`)); });
  await page.goto(`./#/area/${a.id}`);
  for (let n = 1; n <= 7; n++) { await page.locator('.node').nth(n - 1).click(); await playStage(page, `${a.id}-${n}`, BARRIER_GAME[a.id] as [string, number]); await page.getByRole('button', { name: 'エリアに戻る' }).click(); await dismiss(page); }
  const s = await saved(page); expect(s.stages[`${a.id}-7`].clears).toBe(1); expect(s.claimed.filter((c) => c.startsWith(`${a.id}-`)).length).toBe(7); expect(errs).toEqual([]);
}));
const by = Object.groupBy(GAMES_LIST, ([g]) => g);
for (const [g, l] of Object.entries(by)) test(`訓練場「${g}」の全レベルが解ける`, async ({ page }) => {
  const errs = clean(page); await hurry(page); await seed(page, (s) => { unlock(s); s.settings.motion = 'less'; });
  for (const [, n] of l!) { await page.goto(`./#/training/${g}/${n}`); await solveGame(page, g, n); await expect(page.getByText('訓練おわり')).toBeVisible(); await dismiss(page); }
  expect(errs).toEqual([]);
});
