import { test, expect } from '@playwright/test';
import { searchCases, shownIds } from './search-helpers';

// F4-S1 on the 8-post fixture (`astro dev` on tests/fixtures/home-posts, see playwright.config.ts).
test('F4-S1 · search on the 8-post fixture: every field type, no match, clear', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'off'); } catch {} });
  await page.goto('/leggi/', { waitUntil: 'networkidle' });
  const { idx, search, cases } = await searchCases(page);
  expect(idx.length).toBeGreaterThanOrEqual(7);
  const q = page.locator('#l-q');
  for (const [kind, text] of cases) {
    const want = search(idx, text).sort();
    await q.fill(text);
    const { list, keys } = await shownIds(page);
    console.log(`F4-S1 fixture ${kind} «${text}» → ${want.length}`);
    if (kind !== 'no match') expect(want.length, kind).toBeGreaterThan(0); else expect(want).toEqual([]);
    expect(list).toEqual(want);
    expect(keys).toEqual(want);
  }
  await q.fill('');
  await expect(page.locator('.l3d-list .l-item')).toHaveCount(idx.length);
  expect(await page.locator('.l-cube:not([hidden])').count()).toBe(idx.length);
});
