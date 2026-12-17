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
