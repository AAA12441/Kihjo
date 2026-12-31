import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, expect: { timeout: 6_000 }, fullyParallel: true, workers: 4, reporter: 'list',
  use: { baseURL: 'http://localhost:4174/Kihjo/', viewport: { width: 390, height: 844 }, hasTouch: true, trace: 'off', actionTimeout: 6_000 },
  webServer: { command: 'node scripts/serve-sub.mjs', env: { PORT: '4174' }, url: 'http://localhost:4174/Kihjo/', reuseExistingServer: !process.env.CI },
});
