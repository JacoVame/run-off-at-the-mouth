import { test, expect, type Page } from '@playwright/test';

// «Chi sono», Orbite legible and clickable, with two suns (spec docs/spec/CHI8-orbite-due-soli.md) on the built site.
const LENSES = ['elica', 'strati', 'sentiero'] as const;
type Lens = (typeof LENSES)[number];
const fig = (l: Lens) => `figure.cx-form[data-form="${l}"]`;

async function open(page: Page, { w = 1440, h = 900, lens = 'strati' as Lens, motion = true } = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await page.addInitScript((l) => { try { if (!localStorage.getItem('chi-lente')) localStorage.setItem('chi-lente', l); } catch { /* none */ } }, lens);
  await page.goto('/chi/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
const toLens = (page: Page, l: Lens) => page.locator(`.cx-lens[data-form="${l}"]`).click();

for (const motion of [true, false]) {
  test(`CHI8-1 · after any lens change the scene is measured at rest, motion ${motion ? 'on' : 'off'}`, async ({ page }) => {
    await open(page, { motion });
    for (const l of ['elica', 'sentiero', 'strati', 'sentiero', 'elica', 'strati'] as Lens[]) { // the six ordered pairs
      await toLens(page, l);
      await page.waitForTimeout(motion ? 900 : 100); // the entrance lasts 650 ms
      const r = await page.evaluate((f) => {
        const svg = document.querySelector<SVGSVGElement>(`${f} .cx-svg`)!, b = svg.getBoundingClientRect();
        return { vb: svg.getAttribute('viewBox')!.split(' ').map(Number), size: [b.width, b.height] };
      }, fig(l));
      expect(Math.abs(r.vb[2] - r.size[0]), `${l} width`).toBeLessThanOrEqual(0.1);
      expect(Math.abs(r.vb[3] - r.size[1]), `${l} height`).toBeLessThanOrEqual(0.1);
    }
  });
}
