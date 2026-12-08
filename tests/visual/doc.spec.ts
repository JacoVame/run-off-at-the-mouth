import { test, expect } from '@playwright/test';

// DOC-2 on the built site (spec docs/spec/DOC-how-its-done.md): until the author approves the copy, the section is not
// published and nothing links to it.
test('DOC-2 · «Come è fatto» is not published and not linked before the author approves it', async ({ page }) => {
  for (const path of ['/', '/colophon/']) {
    await page.goto(path);
    await expect(page.locator('a[href^="/come-e-fatto/"]'), path).toHaveCount(0);
  }
  const res = await page.goto('/come-e-fatto/');
  expect(res?.status()).toBe(404);
});
