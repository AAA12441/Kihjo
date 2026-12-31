import { test, type Page } from '@playwright/test';
import { clean, dismiss, expect, saved, seed, unlock } from './helpers';
const SHOT = process.env.SHOT;
const openMemo = (p: Page) => p.locator('.memobtn:visible').click();
async function line(p: Page, x1: number, y1: number, x2: number, y2: number) { const b = (await p.locator('.memo canvas').boundingBox())!; await p.mouse.move(b.x + b.width * x1, b.y + b.height * y1); await p.mouse.down(); await p.mouse.move(b.x + b.width * x2, b.y + b.height * y2, { steps: 12 }); await p.mouse.up(); }

for (const [w, h] of [[375, 667], [1366, 768]]) test(`どの画面にもメモのボタンが1つあり、ほかの物に隠れない ${w}`, async ({ page }) => {
  const errs = clean(page); await page.setViewportSize({ width: w, height: h }); await seed(page, (s) => { unlock(s); s.settings.motion = 'less'; });
  for (const path of ['/', '/create', '/home', '/map', '/area/binary', '/stage/binary-1', '/stage/binary-2', '/review', '/codex', '/char', '/skills', '/shop', '/ach', '/record', '/exam', '/menu', '/training', '/training/bits/1', '/training/sql/1', '/guide', '/settings', '/dive', '/no-such-page']) {
    await page.goto(`./#${path}`); await expect(page.locator('h1, .logo, .talk, .battle').first()).toBeVisible(); await page.waitForTimeout(80); await dismiss(page);
    const b = page.locator('.memobtn:visible'); await expect(b, path).toHaveCount(1); await b.click({ trial: true });
    const hit = await b.evaluate((e) => { const r = e.getBoundingClientRect(); return [...document.querySelectorAll('button,a')].filter((o) => { if (o === e) return false; const q = o.getBoundingClientRect(); return q.width > 0 && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1; }).map((o) => o.textContent); });
    expect(hit, `${path} で重なる`).toEqual([]);
  }
  expect(errs).toEqual([]);
});
test('書く・消す・戻す・ページを増やすができ、画面を移っても読み込み直しても残る', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await seed(page, (s) => { unlock(s); }); await page.goto('./#/home'); await openMemo(page);
  await line(page, 0.1, 0.2, 0.8, 0.2); await page.getByRole('button', { name: '赤のペン' }).click(); await line(page, 0.1, 0.5, 0.8, 0.6);
  const m = (await saved(page)).memos; expect(m[0].s.map((x) => x.c)).toEqual([0, 1]); expect(m[0].s[0].p.length).toBeGreaterThan(10);
  await page.getByRole('button', { name: '消しゴム' }).click(); await line(page, 0.4, 0.1, 0.4, 0.3); expect((await saved(page)).memos[0].s.map((x) => x.c)).toEqual([1]);
  await page.getByRole('button', { name: '1つ前に戻す' }).click(); expect((await saved(page)).memos[0].s).toHaveLength(2);
  await page.getByRole('button', { name: '戻した操作をやり直す' }).click(); expect((await saved(page)).memos[0].s).toHaveLength(1);
  await page.getByRole('button', { name: '新しいページ' }).click(); await page.getByRole('button', { name: '黒のペン' }).click(); await line(page, 0.2, 0.2, 0.6, 0.6); await expect(page.getByText('2/2')).toBeVisible();
  await page.goto('./#/codex'); await expect(page.locator('.memo')).toBeVisible(); await page.getByRole('button', { name: 'メモを閉じる' }).click(); await expect(page.locator('.memo')).toHaveCount(0);
  await page.reload(); await openMemo(page); await expect(page.getByText('2/2')).toBeVisible(); await expect(page.getByRole('img', { name: '手書き 1本の線' })).toBeVisible(); await page.getByRole('button', { name: '前のページ' }).click(); await expect(page.getByText('1/2')).toBeVisible(); await expect(page.getByRole('img', { name: '手書き 1本の線' })).toBeVisible();
  await page.getByRole('button', { name: 'このページを捨てる' }).click(); await page.getByText('やめておく').click(); await expect(page.getByText('1/2')).toBeVisible();
  await page.getByRole('button', { name: 'このページを捨てる' }).click(); await page.getByRole('dialog').getByRole('button', { name: '捨てる', exact: true }).click(); expect((await saved(page)).memos).toHaveLength(1);
});
test('縮めた紙の下のほうに書いた線は、広げても同じ位置にある', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await seed(page, (s) => { unlock(s); }); await page.goto('./#/home'); await openMemo(page);
  for (let i = 0; i < 4 && await page.getByRole('button', { name: '紙の下のほうを見る' }).isEnabled(); i++) await page.getByRole('button', { name: '紙の下のほうを見る' }).click();
  await line(page, 0.1, 0.3, 0.5, 0.3); const p = (await saved(page)).memos[0].s[0].p; expect(p[1]).toBeGreaterThan(700); await page.getByRole('button', { name: '広げる' }).click(); expect((await saved(page)).memos[0].s[0].p).toEqual(p);
});
test('問題を見ながら書けて、文字メモの入力が解答のキー操作にならない', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await seed(page, (s) => { unlock(s); }); await page.goto('./#/stage/binary-2'); await page.locator('.card').first().click(); await page.locator('.choice').first().waitFor(); await openMemo(page);
  await line(page, 0.2, 0.2, 0.3, 0.6); await line(page, 0.3, 0.6, 0.5, 0.2); if (SHOT) await page.screenshot({ path: `${SHOT}/memo-390.png` });
  await expect(page.locator('.stem')).toBeInViewport(); await page.getByRole('button', { name: 'キーボードで文字を書く' }).click(); await page.getByLabel('文字のメモ').fill(''); await page.getByLabel('文字のメモ').pressSequentially('1234h'); expect((await saved(page)).memos[0].t).toBe('1234h'); await expect(page.locator('.verdict, .hint')).toHaveCount(0);
  await page.locator('.choice').last().scrollIntoViewIfNeeded(); await page.locator('.choice').last().click(); await expect(page.locator('.verdict, .hint').first()).toBeAttached();
});
test('PCでは右下に出る', async ({ page }) => { await page.setViewportSize({ width: 1366, height: 768 }); await seed(page, (s) => { unlock(s); }); await page.goto('./#/training/bits/1'); await openMemo(page); await line(page, 0.2, 0.2, 0.7, 0.5); if (SHOT) await page.screenshot({ path: `${SHOT}/memo-1366.png` }); expect((await saved(page)).memos[0].s).toHaveLength(1); });
test.describe('指', () => { test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); test('指でなぞると線になり、画面は動かない', async ({ page }) => {
  await seed(page, (s) => { unlock(s); }); await page.goto('./#/codex'); await page.locator('.memobtn:visible').tap(); const b = (await page.locator('.memo canvas').boundingBox())!, c = await page.context().newCDPSession(page), t = (type: string, x: number, y: number) => c.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: type === 'touchEnd' ? [] : [{ x: b.x + x, y: b.y + y }] });
  await t('touchStart', 60, 200); for (let i = 1; i <= 10; i++) await t('touchMove', 60 + i * 12, 200 - i * 14); await t('touchEnd', 0, 0);
  const m = (await saved(page)).memos; expect(m[0].s).toHaveLength(1); expect(m[0].s[0].p.length).toBeGreaterThan(10); expect(await page.evaluate(() => scrollY)).toBe(0);
}); });
