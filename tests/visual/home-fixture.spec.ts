import { test, expect } from '@playwright/test';

// 7+ post fixture (F4c-4, F4c-21): `astro dev` on tests/fixtures/home-posts (8 synthetic posts, see playwright.config.ts).
test('F4c-4 · 7+ posts: 6 per page, arrows, full list for assistive tech', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const tiles = page.locator('.tile');
  const n = await tiles.count();
  expect(n, 'fixture needs at least 7 posts in dev').toBeGreaterThanOrEqual(7);
  // Every item stays in the accessibility tree whatever the page.
  await expect(page.locator('.tiles').getByRole('listitem')).toHaveCount(n);
  const shown = () => tiles.evaluateAll((els) => els.filter((e) => !e.classList.contains('off')).length);
  expect(await shown()).toBe(6);
  await expect(page.locator('[data-pager-prev]')).toBeHidden();
  await page.locator('[data-pager-next]').click();
  expect(await shown()).toBe(Math.min(6, n - 6));
  await expect(page.locator('[data-pager-prev]')).toBeVisible();
  expect(await page.locator('.tiles').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
  // Keyboard focus on an off-page item turns back to its page.
  await tiles.first().locator('a').focus();
  expect(await tiles.first().evaluate((e) => e.classList.contains('off'))).toBe(false);
});

test('F4c-21 · ghosts with the fixture = 49 − posts', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const posts = await page.locator('.h-cube').count();
  expect(posts).toBeGreaterThanOrEqual(7);
  await expect(page.locator('.x-ghost')).toHaveAttribute('data-count', String(49 - posts)); // one merged layer of tiles
  await expect(page.locator('.gh')).toHaveCount(49 - posts);
});

test('F4c-4 · no JS: all items shown, arrows hidden', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4330' });
  const page = await ctx.newPage();
  await page.goto('/');
  const tiles = page.locator('.tile');
  const n = await tiles.count();
  expect(n).toBeGreaterThanOrEqual(7);
  for (let i = 0; i < n; i++) await expect(tiles.nth(i)).toBeVisible();
  await expect(page.locator('[data-pager-next]')).toBeHidden();
  await ctx.close();
});
