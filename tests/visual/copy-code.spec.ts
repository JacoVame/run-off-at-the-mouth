import { test, expect } from '@playwright/test';

// Code-block «Copia» button contrast (found 2026-12-07 while measuring F1-4 on a KaTeX page): with `opacity: 0.85`
// its --muted text fell to 4.39:1 in ambra. The paged reader keeps code blocks off the first page, where Lighthouse
// and axe skip them, so the ratio is computed here from computed styles (text alpha × opacity composited on the
// button background), on a published essay that has code.
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

for (const theme of THEMES) {
  test(`copy-code · contrasto ≥ 4.5 · ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => {
      try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch {}
    }, theme);
    await page.goto('/p/lo-stesso-fiume/', { waitUntil: 'networkidle' });
    const buttons = page.locator('.copy-code');
    expect(await buttons.count()).toBeGreaterThan(0);
    const ratios = await buttons.evaluateAll((els) => {
      const rgba = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
      const lum = ([r, g, b]: number[]) => {
        const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      return els.map((el) => {
        const s = getComputedStyle(el);
        const bg = rgba(s.backgroundColor);
        const fg = rgba(s.color);
        const a = (fg[3] ?? 1) * Number(s.opacity) * (bg[3] === undefined || bg[3] === 1 ? 1 : NaN);
        const mixed = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
        const [hi, lo] = [lum(mixed), lum(bg)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      });
    });
    for (const r of ratios) expect(r).toBeGreaterThanOrEqual(4.5);
  });
}
