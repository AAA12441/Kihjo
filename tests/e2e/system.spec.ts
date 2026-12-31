import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { addDays, dayKey } from '../../src/engine/util';
import { clean, dismiss, expect, saved, seed, solveOne, unlock } from './helpers';
import { BANK, NEXT, answer, fight, hurry, solveGame } from './play';
import { BARRIER_GAME } from '../../src/engine/battle';

const menu = (p: Page, n: string) => p.getByRole('navigation', { name: 'メインメニュー' }).getByText(n);
test('初回起動から30秒以内に最初のゲームが始まり、XPと報酬が入り、再読み込みしても残る', async ({ page }) => {
  const errs = clean(page), t = Date.now(); await page.goto('./'); await page.getByText('冒険をはじめる').click(); await page.getByText('この姿で出発する').click(); await page.locator('.talk').waitFor();
  for (let i = 0; i < 12 && await page.locator('.talk').isVisible(); i++) { await page.locator('.talk .btn', { hasText: /次へ|はじめる|進む/ }).last().click(); await page.waitForTimeout(250); }
  await expect(page.locator('.bits')).toBeVisible(); expect(Date.now() - t).toBeLessThan(30_000);
  await solveGame(page, 'bits', 1); await dismiss(page); await expect(page.getByText('クリア！')).toBeVisible();
  const a = await saved(page); expect(a.player.xp).toBeGreaterThan(0); expect(a.stages['binary-1'].clears).toBe(1);
  await page.reload(); await page.goto('./#/home'); await expect(page.getByText('冒険を続ける').first()).toBeVisible(); const b = await saved(page); expect(b.player.xp).toBe(a.player.xp); expect(b.claimed).toEqual(a.claimed); expect(errs).toEqual([]);
});
test('誤答では答えを見せずにヒントが出て、2回目の誤答で解説と類似問題が出る。まちがいは復習に入る', async ({ page }) => {
  const errs = clean(page); await hurry(page); await seed(page, (s) => { unlock(s, 1); }); await page.goto('./#/review?area=binary'); const first = await page.locator('.stem').textContent(); const q = BANK.find((x) => x.q === first);
  await page.locator('.choice').first().waitFor();
  if (q) { await answer(page, false); await expect(page.getByText(/不正解。ここで覚えれば/)).toBeVisible(); await expect(page.locator('.choice .m', { hasText: '正解' })).toHaveCount(1); await page.waitForTimeout(700); expect((await saved(page)).srs[q.id].due).toBe(dayKey()); }
  else await solveOne(page);
  await page.getByRole('button', { name: NEXT }).click(); expect(errs).toEqual([]);
});
test('1回目の誤答では正解の印が出ない', async ({ page }) => {
  await seed(page, (s) => { unlock(s, 1); }); await page.goto('./#/review?area=binary'); await page.locator('.choice').first().waitFor(); const stem = await page.locator('.stem').textContent(), q = BANK.find((x) => x.q === stem), t = await page.locator('.choice span:first-of-type').allTextContents(); const i = q ? t.findIndex((x) => x !== q.choices[q.answer].t) : -1; test.skip(i < 0, '生成問題が出たため'); await page.locator('.choice').nth(i).click(); await expect(page.getByText('おしい。ヒントを見て')).toBeVisible(); await expect(page.locator('.choice .m', { hasText: '正解' })).toHaveCount(0); await expect(page.locator('.hint').first()).toBeVisible();
});
test('期限の来た問題が「再発した障害」として出て、正解すると次の復習日が先へ延びる', async ({ page }) => {
  const errs = clean(page); await hurry(page); const ids = BANK.filter((q) => q.area === 'network').slice(0, 3).map((q) => q.id), y = addDays(dayKey(), -3);
  await seed(page, (s) => { unlock(s, 5); for (const id of ids) s.srs[id] = { box: 2, due: y, last: y, seen: 2, ok: 2, lapses: 0 }; }); await page.goto('./#/home'); await page.getByText('再発した障害 3件').click(); await page.getByRole('button', { name: /まとめて修復する/ }).click();
  for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: '選択肢を開く' }).click(); await answer(page); await page.getByRole('button', { name: NEXT }).click(); }
  await expect(page.getByText('3/3 を自力で修復')).toBeVisible(); const s = await saved(page); for (const id of ids) { expect(s.srs[id].box).toBe(3); expect(s.srs[id].due).toBe(addDays(dayKey(), 7)); } expect(errs).toEqual([]);
});
test('書き出したセーブを、消去したあとに読み込んで復元できる。壊れたファイルは断る', async ({ page }) => {
  const errs = clean(page); await seed(page, (s) => { unlock(s, 3); s.player.coins = 777; }); await page.goto('./#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByText('セーブデータを書き出す').click()]); const f = await dl.path(); expect(JSON.parse(readFileSync(f, 'utf8')).player.coins).toBe(777);
  await page.getByText('すべて消してはじめに戻る').click(); await page.getByRole('button', { name: 'すべて消す', exact: true }).click(); await expect(page.getByText('冒険をはじめる')).toBeVisible();
  await page.getByText('セーブデータを読み込む').click(); const input = page.locator('input[type=file]');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{こわれた') }); await expect(page.getByRole('alert')).toContainText('読み取れません');
  await input.setInputFiles({ name: 'y.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await expect(page.getByRole('alert')).toContainText('セーブデータではありません');
  await input.setInputFiles({ name: 'z.json', mimeType: 'application/json', buffer: readFileSync(f) }); await page.getByRole('button', { name: '読み込む', exact: true }).click(); await expect(page.getByText('冒険を続ける').first()).toBeVisible(); expect((await saved(page)).player.coins).toBe(777); expect(errs).toEqual([]);
});
test('確認なしに進み具合が消えない', async ({ page }) => { await seed(page, (s) => { unlock(s, 2); }); await page.goto('./'); await page.getByText('はじめから遊ぶ').click(); await expect(page.getByRole('dialog')).toBeVisible(); await page.getByRole('button', { name: 'やめておく' }).click(); await page.goto('./#/create'); await page.getByText('この姿で出発する').click(); await expect(page.getByRole('dialog')).toBeVisible(); expect(Object.keys((await saved(page))?.stages ?? {}).length).not.toBe(1); });
test('模試: 見直し印・一覧・中断と再開・採点・まちがい直しまで動く', async ({ page }) => {
  const errs = clean(page); await hurry(page); await seed(page, (s) => { unlock(s, 11); }); await page.goto('./#/exam'); await page.getByText('科目A ショート').click(); await page.getByRole('button', { name: '試験を始める' }).click();
  const pickBy = async (right: boolean) => { const stem = await page.locator('.stem').textContent(), qs = BANK.filter((x) => x.q === stem), t = await page.locator('.choice span:first-of-type').allTextContents(); await page.locator('.choice').nth(t.findIndex((x) => qs.some((q) => q.choices[q.answer].t === x) === right)).click(); };
  await pickBy(false); await page.getByText('あとで見直す印をつける').click(); await expect(page.locator('.hint')).toHaveCount(0); await page.getByRole('button', { name: '次へ' }).click(); await pickBy(true); await expect(page.locator('.choice.sel')).toHaveCount(1);
  await page.waitForTimeout(700); await page.reload(); await expect(page.getByText('科目A　2/10')).toBeVisible(); await expect(page.locator('.choice.sel')).toHaveCount(1);
  for (let i = 2; i < 10; i++) { await page.getByRole('button', { name: '次へ' }).click(); await expect(page.getByText(`科目A　${i + 1}/10`)).toBeVisible(); if (i < 9) await pickBy(true); }
  await page.getByRole('button', { name: '問題一覧' }).click(); await expect(page.getByText('未解答 1問　見直し 1問')).toBeVisible(); await page.getByRole('button', { name: '科目Aを提出する' }).click(); await expect(page.getByText(/1問あります/)).toBeVisible(); await page.getByRole('button', { name: '提出する', exact: true }).last().click();
  await dismiss(page); await expect(page.getByText('正答率 80%').first()).toBeVisible(); await expect(page.getByText('公式の評価点').first()).toBeVisible(); const s = await saved(page); expect(s.exams.length).toBe(1); expect(s.examRun).toBeNull(); expect(s.exams[0].total).toBe(10);
  await page.locator('.item', { hasText: '1．' }).first().click(); await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await page.getByText('まちがえた問題に再挑戦する').click(); await expect(page.getByText('模試のまちがい直し　1/2')).toBeVisible(); expect(errs).toEqual([]);
});
test('通し模試は本番と同じ問題数・分野構成になる', async ({ page }) => {
  await seed(page, (s) => { unlock(s, 11); }); await page.goto('./#/exam'); await page.getByText('通し模試').click(); await page.getByRole('button', { name: '試験を始める' }).click(); await expect(page.getByText('科目A　1/60')).toBeVisible(); const s = await saved(page), a = s.examRun!.answers; expect(a.map((x) => x.length)).toEqual([60, 20]); expect(new Set(a.flat().map((x) => x.q)).size).toBe(80);
});
test('時間切れになると自動で提出される', async ({ page }) => {
  const ids = (k: string, n: number) => BANK.filter((q) => q.subject === k).slice(0, n).map((q) => ({ q: q.id, sel: -1, ms: 0, flag: false })); await seed(page, (s) => { unlock(s, 11); s.examRun = { mode: 'full', section: 0, cur: 0, left: 3, answers: [ids('A', 60), ids('B', 20)] }; }); await page.goto('./#/exam/run'); await expect(page.getByText('科目A　1/60')).toBeVisible(); await expect(page.getByText('科目B　1/20')).toBeVisible({ timeout: 9000 }); await expect(page.getByRole('timer')).toContainText(/残り (100:00|99:)/);
});
test('深層ダイブを最後まで潜れて、途中で閉じても続きから始められる', async ({ page }) => {
  test.setTimeout(110_000); const errs = clean(page); await hurry(page); await seed(page, (s) => { unlock(s, 4); s.player.xp = 6000; s.settings.motion = 'less'; }); await page.goto('./#/dive'); await page.getByRole('button', { name: '潜る', exact: true }).click(); let re = false;
  for (let i = 0; i < 40; i++) {
    await dismiss(page); if (await page.getByText(/深層を踏破した！|地上に戻った/).isVisible()) break;
    if (await page.getByText('遺物を1つ選ぶ').isVisible()) { await page.locator('.card').first().click(); await page.waitForTimeout(50); continue; }
    if (await page.getByRole('button', { name: '先へ進む' }).isVisible()) { await page.getByRole('button', { name: '先へ進む' }).click(); await page.waitForTimeout(50); continue; }
    if (await page.getByText('道を選ぶ').isVisible()) { if (!re && i > 2) { re = true; const h = await page.locator('h1').textContent(); await page.waitForTimeout(700); await page.reload(); await expect(page.locator('h1')).toHaveText(h!); } await page.locator('.card').first().click(); await page.waitForTimeout(80); if (await page.locator('.battle').isVisible()) await fight(page, 'dive', BARRIER_GAME.binary as [string, number]); continue; }
    if (await page.locator('.choice').first().isVisible()) { await answer(page); await page.getByRole('button', { name: NEXT }).click(); continue; }
    const c = page.locator('main .btn.wide').first(); if (await c.isVisible()) await c.click(); await page.waitForTimeout(80);
  }
  await expect(page.getByText(/深層を踏破した！|地上に戻った/)).toBeVisible(); expect((await saved(page)).dive).toBeNull(); expect(errs).toEqual([]);
});
test('オフラインでも起動し、SQLを含む全ゲームが開く', async ({ page, context }) => {
  await seed(page, (s) => { unlock(s); }); await page.goto('./'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => !!navigator.serviceWorker.controller || caches.keys().then((k) => k.length > 0)); await page.reload(); await page.waitForFunction(() => !!navigator.serviceWorker.controller); await page.waitForTimeout(800);
  expect(await page.evaluate(() => navigator.serviceWorker.ready.then((r) => new URL(r.scope).pathname))).toBe('/Kihjo/');
  const errs = clean(page); await context.setOffline(true); await page.reload(); await expect(page.getByText('つづきから')).toBeVisible(); for (const g of ['sql/1', 'net/1', 'circuit/1', 'biz/1']) { await page.goto(`./#/training/${g}`); await expect(page.locator('.game')).toBeVisible(); } await page.goto('./#/map'); await expect(page.locator('.world canvas')).toBeVisible(); expect(await page.evaluate(() => document.fonts.check('16px "DotGothic16"'))).toBe(true); expect(errs).toEqual([]);
});
test('買い物・装備・スキル・クエスト・来訪者が反映される', async ({ page }) => {
  const errs = clean(page); await hurry(page); await seed(page, (s) => { unlock(s, 3); s.player.coins = 5000; s.player.xp = 900; }); await page.goto('./#/shop'); await page.getByRole('button', { name: /修復パッチ.*40コイン/ }).click(); await page.getByRole('tab', { name: '装備' }).click(); await page.locator('.item .btn:not([disabled])').first().click(); let s = await saved(page); expect(s.inventory.items.i_patch).toBe(2); expect(s.inventory.gear.length).toBe(3);
  await page.goto('./#/skills'); await page.locator('.node.open').first().click(); s = await saved(page); expect(s.player.skills.length).toBe(1);
  await page.goto('./#/char'); await page.getByText('姿と称号を変える').click(); await page.getByLabel(/名前/).fill('ハル'); await page.getByText('この姿にする').click(); expect((await saved(page)).player.name).toBe('ハル');
  await page.goto('./#/home'); await page.getByRole('button', { name: /話を聞く/ }).click(); await answer(page); await page.getByRole('button', { name: NEXT }).click(); await expect(page.getByText(/助かったよ/).or(page.getByText(/もう一度たずねて/)).first()).toBeVisible(); expect(errs).toEqual([]);
});
test('キーボードだけで戦える', async ({ page }) => { await hurry(page); await seed(page, (s) => { unlock(s, 0); s.stages['binary-1'] = { clears: 1, stars: 3 }; }); await page.goto('./#/stage/binary-2'); await page.locator('.card').first().focus(); await page.keyboard.press('Enter'); await page.locator('.choice').first().waitFor(); await page.keyboard.press('h'); await expect(page.locator('.hint').first()).toBeVisible(); await page.keyboard.press('1'); await page.waitForTimeout(80); for (const k of ['2', '3', '4']) { if (await page.locator('.verdict').isVisible()) break; await page.keyboard.press(k); await page.waitForTimeout(80); } await page.keyboard.press('n'); await expect(page.locator('.card').first()).toBeVisible(); });
test('用語を押すと意味が出て図鑑に入る。下部ナビで移動できる', async ({ page }) => { await seed(page, (s) => { unlock(s, 1); }); await page.goto('./#/codex'); await page.locator('.item').first().click(); await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); expect((await saved(page)).seenTerms.length).toBe(1); for (const [n, h] of [['世界地図', '世界地図'], ['復習', '復習'], ['メニュー', 'メニュー'], ['拠点', '拠点']] as const) { await menu(page, n).click(); await expect(page.locator('h1')).toContainText(h); } });
test('途中の模試の問題が更新でなくなっていたら、理由を伝えて片付ける', async ({ page }) => {
  await seed(page, (s) => { unlock(s, 11); s.examRun = { mode: 'a-short', section: 0, cur: 0, left: 800, answers: [['A-BIN-001', 'A-GONE-001'].map((q) => ({ q, sel: -1, flag: false, ms: 0 }))] } as never; });
  await page.goto('./#/exam/run'); await expect(page.getByText(/途中の模試は続けられません/)).toBeVisible(); await expect(page.getByText('科目A ショート')).toBeVisible(); expect((await saved(page)).examRun).toBeNull();
});
