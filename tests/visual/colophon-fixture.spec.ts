import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// F4-C2 on `astro dev` (the colophon is a draft until the author approves it, author decision 2026-12-07, so the built
// site does not have it; dev shows it like a draft post). Every theme at 320–1600 px: no horizontal scroll, axe clean,
// footer link present; references at 390 and 1280 px like the other pages (F4c-13). Since F4d the scrolling page is the
// reader's choice «Leggi come testo» from 47.5rem up, so it is chosen here; the layered view has its own spec.
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
const WIDTHS = [320, 390, 1280, 1600] as const;

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`F4-C2 · colophon · ${theme} · ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => {
        try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); localStorage.setItem('colophon-view', 'text'); } catch {}
      }, theme);
      await page.goto('/colophon/', { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('main h1')).toHaveText('Colophon');
      await expect(page.locator('footer.site a[href="/colophon/"]')).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
      const axe = await new AxeBuilder({ page }).exclude('astro-dev-toolbar').analyze();
      expect(axe.violations.map((v) => v.id)).toEqual([]);
      if (width === 390 || width === 1280) await expect(page).toHaveScreenshot(`colophon-${theme}-${width}.png`, { fullPage: true });
    });
  }
}
