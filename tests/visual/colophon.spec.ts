import { test, expect } from '@playwright/test';

// Author decision 2026-12-07: the colophon is never published automatically. On the built site (no
// COLOPHON_PREVIEW) it does not exist and no footer links to it, until COLOPHON_APPROVED is set to true.
test('F4-C · built site: no /colophon/ and no footer link while unapproved', async ({ page, request }) => {
  const res = await request.get('/colophon/');
  expect(res.status()).toBe(404);
  await page.goto('/');
  await expect(page.locator('a[href="/colophon/"]')).toHaveCount(0);
});
