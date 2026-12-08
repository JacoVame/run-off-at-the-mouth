import { test, expect, type Page } from '@playwright/test';

// F4c-19 (D2): the Movimento switch stops every continuous animation on every page type, and the choice survives a
// reload. The audio half of F4c-19 (silent until play, mute remembered) is in audio-fixture.spec.ts.

const PAGES = ['/', '/p/riemann-e-le-macchine/', '/esplora/', '/leggi/', '/404.html'];

// Continuous = infinite iterations; one-shot transitions are not continuous animations.
const continuous = (page: Page) => page.evaluate(() => document.getAnimations()
  .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
  .map((a) => (a as CSSAnimation).animationName ?? a.constructor.name));

for (const path of PAGES) {
  test(`F4c-19 · Movimento stops continuous animations and is remembered · ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('motion', 'on'); sessionStorage.setItem('seeded', '1'); } } catch {} });
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.locator('.motion-switch')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('.motion-switch')).toHaveAttribute('role', 'switch');
    await expect(page.locator('.motion-switch')).toHaveAccessibleName('Movimento');
    // On the home the camera drifts only once a cube is selected (F4c-51: a script loop, not a CSS animation, so it is
    // checked through the stage's data-drift): select one (keyboard) so there is something to stop.
    if (path === '/') {
      await page.locator('.h-cube').first().press('Enter');
      await expect(page.locator('[data-scene]')).toHaveAttribute('data-view', 'article');
      await expect(page.locator('[data-scene] .x3d-stage')).toHaveAttribute('data-drift', /./, { timeout: 3000 });
    }
    const before = await continuous(page);
    console.log(`F4c-19 ${path} continuous animations with Movimento on:`, before.length, JSON.stringify([...new Set(before)]));
    await page.locator('.motion-switch').click();
    await expect(page.locator('.motion-switch')).toHaveAttribute('aria-checked', 'false');
    await expect.poll(() => continuous(page), { timeout: 500 }).toEqual([]);
    if (path === '/') await expect(page.locator('[data-scene] .x3d-stage')).not.toHaveAttribute('data-drift', /./, { timeout: 500 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
    await expect(page.locator('.motion-switch')).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('.motion-switch')).toHaveAttribute('title', 'Movimento: no');
    expect(await continuous(page)).toEqual([]);
  });
}
