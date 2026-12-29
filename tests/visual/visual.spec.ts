import { test, expect } from '@playwright/test';

// Above-the-fold references: every page × theme × width (F4c-13). Motion is switched off so nothing moves.
const PAGES = [
  ['home', '/'],
  ['leggi', '/leggi/'],
  ['esplora', '/esplora/'],
  ['saggio', '/p/riemann-e-le-macchine/'],
  ['trucco', '/p/lo-stesso-fiume/'],
  ['404', '/404.html'],
  ['chi', '/chi/'], // CHI-13
  ['chi-oltre', '/chi/oltre/'], // CHI6-6
  ['contatti', '/contatti/'], // CON-9
] as const;
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
const WIDTHS = [390, 1280] as const;

for (const [name, path] of PAGES) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      test(`${name} · ${theme} · ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.addInitScript((t) => {
          try {
            localStorage.setItem('theme', t);
            localStorage.setItem('motion', 'off');
          } catch {}
        }, theme);
        await page.goto(path, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${name}-${theme}-${width}.png`);
      });
    }
  }
}

// CHI3D-12: each lens of «Il percorso» in 3D, 3 themes × 1280 px (the view exists from 47.5rem), stage in view.
for (const lens of ['elica', 'strati', 'sentiero'] as const) {
  for (const theme of THEMES) {
    test(`chi3d · ${lens} · ${theme} · 1280`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.addInitScript(([t, l]) => {
        try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); localStorage.setItem('chi-lente', l); } catch {}
      }, [theme, lens] as const);
      await page.goto('/chi/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const sec = page.locator('section[aria-labelledby="chi-tl"]');
      await sec.scrollIntoViewIfNeeded();
      await expect(sec).toHaveScreenshot(`chi3d-${lens}-${theme}-1280.png`);
    });
  }
}
