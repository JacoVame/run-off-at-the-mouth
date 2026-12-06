// Playwright: visual regression (F4c-13) and home behaviour (F4c-b) on the built site; a second project
// runs the home against `astro dev` on tests/fixtures/home-posts (8 synthetic posts) (F4c-4, F4c-21) and with the
// audio test track switched on (AUDIO_FIXTURE=1, F4c-e).
// Run: npm run build && npm run test:visual. References are generated on CI (workflow "Update visual references").
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  reporter: [['list']],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled', caret: 'hide' } },
  use: { trace: 'off' },
  projects: [
    { name: 'built', testIgnore: /fixture\.spec/, use: { baseURL: 'http://localhost:4329' } },
    { name: 'dev-fixture', testMatch: /fixture\.spec/, use: { baseURL: 'http://localhost:4330' } },
  ],
  webServer: [
    { command: 'npx astro preview --port 4329 --ignore-lock', url: 'http://localhost:4329/', reuseExistingServer: !process.env.CI, timeout: 60_000 },
    { command: 'npx astro dev --port 4330 --ignore-lock', env: { POSTS_DIR: 'tests/fixtures/home-posts', AUDIO_FIXTURE: '1' }, url: 'http://localhost:4330/', reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});
