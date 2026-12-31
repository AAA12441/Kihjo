import { test } from '@playwright/test';
import { clean, expect, seed, unlock } from './helpers';
import { GAMES_LIST } from './games-list';
test.setTimeout(90_000);

export const SIZES = [[375, 667], [390, 844], [430, 932], [768, 1024], [1366, 768], [1920, 1080]] as const;
const SCREENS = ['/', '/home', '/map', '/area/binary', '/area/final', '/review', '/codex', '/codex?tab=how', '/codex?tab=foe', '/char', '/skills', '/shop', '/ach', '/record', '/exam', '/menu', '/training', '/guide', '/settings', '/dive', '/stage/binary-2', '/no-such-page', '/create', ...GAMES_LIST.map(([g, n]) => `/training/${g}/${n}`)];
for (const [w, h] of SIZES) test(`はみ出し・小さすぎるボタン・エラーがない ${w}x${h}`, async ({ page }) => {
  const errs = clean(page); await page.setViewportSize({ width: w, height: h }); await seed(page, (s) => { unlock(s); s.settings.motion = 'less'; });
  const bad: string[] = [];
  for (const path of SCREENS) {
    await page.goto(`./#${path}`); await expect(page.locator('h1, .logo, .choices, .talk, .battle').first()).toBeVisible(); await expect(page.getByText(/起動しています|書庫を開いています|読み込んでいます/)).toHaveCount(0); await page.waitForTimeout(60);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${w}${path.replace(/[^a-z0-9]/g, '_')}.png` });
    bad.push(...await page.evaluate(([p, w]) => {
      const out: string[] = [], vw = document.documentElement.clientWidth; if (document.documentElement.scrollWidth > vw + 1) out.push(`${p} 横はみ出し ${document.documentElement.scrollWidth}`);
      document.querySelectorAll('button,a.btn,a.item,input,select').forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.sr, .scroll') || e.classList.contains('sr')) return; if (r.right > vw + 1 || r.left < -1) out.push(`${p} 画面外 ${e.textContent?.slice(0, 16)} ${Math.round(r.left)}-${Math.round(r.right)}`); if ((w as number) < 700 && (r.height < 34 || r.width < 30) && !e.classList.contains('term')) out.push(`${p} 小さい ${e.tagName}.${e.className} ${e.textContent?.slice(0, 12)} ${Math.round(r.width)}x${Math.round(r.height)}`); });
      return out;
    }, [path, w] as const));
  }
  expect(bad).toEqual([]); expect(errs).toEqual([]);
});
