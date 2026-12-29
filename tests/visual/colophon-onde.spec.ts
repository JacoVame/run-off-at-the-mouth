import { test, expect, type Page } from '@playwright/test';

// CLW (docs/spec/CLW-colophon-onde.md): the colophon's layers as wavy meshes that flatten into the reading plane.
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, o: { theme?: string; motion?: 'on' | 'off' } = {}) {
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [o.theme ?? 'neon-viola', o.motion ?? 'off'] as const);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/colophon/', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-c3d]')).toHaveAttribute('data-ready', 'true');
}
const amp = (page: Page, n: number) => page.locator(`.c3d-slab[data-layer="${n}"]`).evaluate((e) => Number((e as SVGElement).dataset.amp));
const settle = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))).then(() => new Promise((r) => setTimeout(r, 120))));

test.describe('CLW-1 · seven wavy meshes, all different, in the 3 themes', () => {
  for (const theme of THEMES) {
    test(theme, async ({ page }) => {
      await open(page, { theme });
      // Each mesh: 10 × 10 quads. Its shape: the quads' first-vertex heights around their mean (a translation of
      // the same shape would give the same profile; a flat plane would give the plain grid's profile).
      const prof = await page.locator('.c3d-slab').evaluateAll((els) => els.map((e) => {
        const ys = [...e.querySelectorAll('.q')].map((q) => Number(q.getAttribute('d')!.match(/-?[\d.]+/g)![1]));
        const m = ys.reduce((a, b) => a + b, 0) / ys.length;
        return ys.map((y) => y - m);
      }));
      expect(prof).toHaveLength(7);
      for (const p of prof) expect(p).toHaveLength(100);
      const diff = (a: number[], b: number[]) => Math.max(...a.map((x, k) => Math.abs(x - b[k])));
      for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) expect(diff(prof[i], prof[j]), `layers ${i + 1} and ${j + 1}`).toBeGreaterThan(3);
    });
  }
});

test('CLW-2 · choosing a layer flattens its mesh during the move; closing makes it wave again', async ({ page }) => {
  await open(page, { motion: 'on' });
  expect(await amp(page, 4)).toBe(1);
  await page.locator('.c3d-layer[data-layer="4"]').click();
  // Sampled while it runs: the amplitude only falls, and the mesh is flat before the move is half done.
  const s = await page.evaluate(() => new Promise<{ t: number; a: number }[]>((done) => {
    const e = document.querySelector<SVGElement>('.c3d-slab[data-layer="4"]')!, out: { t: number; a: number }[] = [], t0 = performance.now();
    const tick = () => { out.push({ t: performance.now() - t0, a: Number(e.dataset.amp) }); if (performance.now() - t0 < 700) requestAnimationFrame(tick); else done(out); };
    requestAnimationFrame(tick);
  }));
  for (let i = 1; i < s.length; i++) expect(s[i].a).toBeLessThanOrEqual(s[i - 1].a + 1e-9);
  expect(s.some((p) => p.a > 0 && p.a < 1)).toBe(true);
  expect(s.filter((p) => p.t > 525).every((p) => p.a === 0)).toBe(true);
  await settle(page);
  await expect(page.locator('#c3d-panel')).toBeVisible();
  expect(await amp(page, 4)).toBe(0);
  // Choosing another layer: 4 comes back and waves again, 2 flattens.
  await page.locator('.c3d-layer[data-layer="2"]').click();
  await settle(page);
  await page.waitForTimeout(400);
  expect(await amp(page, 4)).toBe(1);
  await expect(page.locator('.c3d-slab[data-layer="4"]')).toBeVisible();
  expect(await amp(page, 2)).toBe(0);
  // Escape closes: 2 waves again; every mesh is back as it started.
  await page.keyboard.press('Escape');
  await settle(page);
  await page.waitForTimeout(400);
  expect(await page.locator('.c3d-slab').evaluateAll((els) => els.map((e) => (e as SVGElement).dataset.amp))).toEqual(Array(7).fill('1.000'));
  await expect(page.locator('.c3d-slab')).toHaveCount(7);
  for (const n of [1, 2, 3, 4, 5, 6, 7]) await expect(page.locator(`.c3d-slab[data-layer="${n}"]`)).toBeVisible();
});

test('CLW-3 · Movimento off and reduced motion: flat and waved again at once, nothing animated', async ({ browser }) => {
  for (const mode of ['off', 'reduce'] as const) {
    const ctx = await browser.newContext(mode === 'reduce' ? { reducedMotion: 'reduce' } : {});
    const page = await ctx.newPage();
    await open(page, { motion: mode === 'off' ? 'off' : 'on' });
    await page.locator('.c3d-layer[data-layer="6"]').click();
    expect(await amp(page, 6), mode).toBe(0);
    expect(await page.evaluate(() => document.getAnimations().length), mode).toBe(0);
    await page.keyboard.press('Escape');
    expect(await amp(page, 6), mode).toBe(1);
    await expect(page.locator('.c3d-slab[data-layer="6"]')).toBeVisible();
    // No continuous motion: the meshes do not change while nothing is chosen.
    const a = await page.locator('.c3d-svg').innerHTML();
    await page.waitForTimeout(500);
    expect(await page.locator('.c3d-svg').innerHTML(), mode).toBe(a);
    await ctx.close();
  }
});

test('CLW-4 · with nothing chosen the scene is still: no frame is drawn', async ({ page }) => {
  await open(page, { motion: 'on' });
  const a = await page.locator('.c3d-svg').innerHTML();
  await page.waitForTimeout(800);
  expect(await page.locator('.c3d-svg').innerHTML()).toBe(a);
});

test('CLW-8 · every mesh has the same wave height, measured on its drawn vertices', async ({ page }) => {
  await open(page);
  // Screen y of vertex (a, b) = c + (a + b) · s / (2G) − z, with s the slab side (bbox width = 2 cos30° · s): z, up to
  // a constant, is c + (a + b) · k − y, and its peak to peak must be 2 · AMP · s for every layer (AMP = 0.03).
  const r = await page.locator('.c3d-slab').evaluateAll((els) => els.map((e) => {
    const s = (e as SVGGraphicsElement).getBBox().width / (2 * Math.cos(Math.PI / 6)), G = 10, k = s / (2 * G);
    const z: number[] = [];
    for (const q of e.querySelectorAll<SVGPathElement>('.q')) {
      const n = q.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number), a = +q.dataset.a!, b = +q.dataset.b!;
      [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].forEach(([i, j], m) => z.push((i + j) * k - n[2 * m + 1]));
    }
    return { s, ptp: Math.max(...z) - Math.min(...z) };
  }));
  expect(r).toHaveLength(7);
  for (const [i, x] of r.entries()) expect(Math.abs(x.ptp - 2 * 0.03 * x.s), `layer ${i + 1}`).toBeLessThan(0.6);
});

test('CLW-9 · the rising plane starts on the mesh as drawn, not on a flat plane', async ({ page }) => {
  await open(page, { motion: 'on' });
  // Layer 7 (dune): its rim is waved on every edge (layer 5's crossed waves are flat along the edges).
  const rim = await page.locator('.c3d-slab[data-layer="7"] .t').evaluate((e) => {
    const n = e.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number), out: number[][] = [];
    for (let i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]);
    return out;
  });
  await page.locator('.c3d-layer[data-layer="7"]').click();
  const first = await page.evaluate(() => {
    const gh = document.querySelector<HTMLElement>('.c3d-ghost')!, kf = gh.getAnimations()[0].effect!.getKeyframes()[0];
    return [...String(kf.clipPath).matchAll(/([-\d.]+)px ([-\d.]+)px/g)].map((m) => [+m[1], +m[2]]);
  });
  expect(first).toHaveLength(40);
  // The SVG and the ghost share the stage's coordinates (the SVG's viewBox is the stage in pixels).
  for (const p of first) expect(Math.min(...rim.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))), `${p}`).toBeLessThan(1);
});
