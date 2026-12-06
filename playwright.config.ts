// Visual regression (spec F4c, criterion F4c-13). Reference screenshots per page × theme × width.
// Run: npm run build && npm run test:visual   ·   Refresh references after an intended change: npm run test:visual -- --update-snapshots
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  reporter: [['list']],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled', caret: 'hide' } },
  use: { baseURL: 'http://localhost:4329', trace: 'off' },
  webServer: { command: 'npx astro preview --port 4329 --ignore-lock', url: 'http://localhost:4329/', reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
