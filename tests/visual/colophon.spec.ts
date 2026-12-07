import { test, expect } from '@playwright/test';

// F4-C1: the colophon is approved (author 2026-12-07, COLOPHON_APPROVED in src/lib/colophon.ts). On the built site
// it exists and the footer links to it (check-dist rule 10 checks every page; this checks it in the browser).
test('F4-C1 · built site: /colophon/ exists and the footer links to it', async ({ page, request }) => {
  const res = await request.get('/colophon/');
  expect(res.status()).toBe(200);
  await page.goto('/');
  const link = page.locator('footer.site a[href="/colophon/"]');
  await expect(link).toHaveCount(1);
  await link.click();
  await expect(page.locator('main h1')).toHaveText('Colophon');
});
