import { test, expect } from '@playwright/test';
import { DOC_PAGES } from '../../src/lib/doc.ts';

// DOC-1, DOC-8 in `astro dev`, where the section is visible (spec docs/spec/DOC-how-its-done.md): the index lists the
// seven questions in order, each page has its question as title and links to the next one, the footer and the
// colophon lead to the section, and the header keeps one row.
test('DOC-1/DOC-8 · index, order, navigation and entry points', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('footer.site a[href="/come-e-fatto/"]').click();
  await expect(page).toHaveURL(/\/come-e-fatto\/$/);
  const links = page.locator('ol.doc-index a');
  await expect(links).toHaveText(DOC_PAGES.map((p) => p.question));
  for (const [i, p] of DOC_PAGES.entries()) {
    await page.goto(`/come-e-fatto/${p.slug}/`);
    await expect(page.locator('.doc h1')).toHaveText(p.question);
    const next = page.locator('.doc-nav a[rel="next"]');
    if (i < DOC_PAGES.length - 1) await expect(next).toHaveAttribute('href', `/come-e-fatto/${DOC_PAGES[i + 1].slug}/`);
    else await expect(next).toHaveCount(0);
    const h = await page.evaluate(() => document.querySelector('header')!.getBoundingClientRect().height);
    expect(h, p.slug).toBeLessThanOrEqual(80);
  }
  await page.goto('/colophon/');
  await expect(page.locator('[data-doc-link] a')).toHaveAttribute('href', '/come-e-fatto/');
});
