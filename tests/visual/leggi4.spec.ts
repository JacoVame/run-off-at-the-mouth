import { test, expect, type Page } from '@playwright/test';
import { manyArticles } from './many-articles';

// Spec LEGGI4: the outer shape with its lobes and sulci, the neurons, and the scene with 300 articles.
async function open(page: Page, w: number, h: number, n = 0, motion = 'off') {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((m) => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', m); } catch {} }, motion);
  if (n) await manyArticles(page, n);
  await page.goto('/leggi/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector<HTMLElement>('.l3d-stage')?.dataset.detail === 'full');
}

test('LEGGI4-2 · in profile: six lobes tinted in their colours, the outline around them, the sulci; none of it takes the pointer', async ({ page }) => {
  await open(page, 1280, 800);
  const s = await page.evaluate(() => {
    const st = document.querySelector<HTMLElement>('.l3d-stage')!, d = (q: string) => [...document.querySelectorAll(q)].map((e) => e.getAttribute('d') ?? '');
    return {
      az: st.dataset.az, tilt: st.dataset.tilt, lobes: [...document.querySelectorAll('.l3d-lobe')].filter((e) => (e.getAttribute('d') ?? '').length > 40).map((e) => e.getAttribute('fill')),
      edge: d('.l3d-edge')[0].split('M').length - 1, folds: d('.l3d-fold')[0].split('M').length - 1,
      pointer: [...document.querySelectorAll('.l3d-lobe, .l3d-edge, .l3d-fold, .l3d-wire')].every((e) => getComputedStyle(e).pointerEvents === 'none'),
      arms: document.querySelectorAll('.l3d-cell .l3d-arm[d^="M"]').length, somas: document.querySelectorAll('.l3d-cell .x-top').length, quads: document.querySelectorAll('.l3d-cell .x-quad').length,
    };
  });
  console.log('LEGGI4-2', JSON.stringify(s));
  expect([Number(s.az), Number(s.tilt)]).toEqual([-10, 70]);
  for (const l of [0, 1, 2, 3, 6, 7]) expect(s.lobes).toContain(`var(--brain${l})`);
  expect(s.edge).toBe(1);
  expect(s.folds).toBeGreaterThan(20);
  expect(s.pointer).toBe(true);
  expect(s.arms).toBe(s.somas * 3);
});

for (const [w, h] of [[1280, 800], [390, 844]] as const) {
  test(`LEGGI4-6 · 300 articles: all drawn, the nearest with dendrites, every visible body opens its own article; no overflow · ${w}`, async ({ page }) => {
    await open(page, w, h, 300);
    const s = await page.evaluate(() => {
      const st = document.querySelector<HTMLElement>('.l3d-stage')!.getBoundingClientRect(), pad = document.querySelector('.x3d-pad')?.getBoundingClientRect();
      const cells = [...document.querySelectorAll<SVGGElement>('.l3d-cell')].map((g) => ({ n: g.dataset.n!, x: Number(g.dataset.sx), y: Number(g.dataset.sy), arms: !!g.querySelector('.l3d-arm')?.getAttribute('d'), far: Number(g.style.getPropertyValue('--far')) }));
      return { left: st.left, top: st.top, cells, pad: pad && [pad.left - st.left, pad.top - st.top], ov: document.documentElement.scrollWidth - innerWidth };
    });
    expect(s.cells).toHaveLength(300);
    expect(s.ov).toBe(0);
    expect(s.cells.filter((c) => c.arms)).toHaveLength(90);
    expect(Math.min(...s.cells.filter((c) => c.arms).map((c) => c.far))).toBeGreaterThan(Math.max(...s.cells.filter((c) => !c.arms).map((c) => c.far)));
    // Children are painted far to near: the last ones are on top. A tap on one of the 20 nearest opens its article. A
    // choice turns the brain towards it, so the places are read again before each tap.
    let hit = 0;
    for (let i = 1; i <= 20; i++) {
      const c = await page.evaluate((k) => { const g = [...document.querySelectorAll<SVGGElement>('.l3d-cell')].at(-k)!; return { n: g.dataset.n!, x: Number(g.dataset.sx), y: Number(g.dataset.sy) }; }, i);
      await page.mouse.click(s.left + c.x, s.top + c.y);
      if (await page.locator(`.l-cube[data-n="${c.n}"]`).getAttribute('aria-pressed') === 'true') hit++;
      await page.keyboard.press('Escape');
      await expect(page.locator('.l3d-card')).toBeHidden();
      await page.waitForFunction(() => document.querySelector<HTMLElement>('.l3d-stage')?.dataset.detail === 'full');
      await page.waitForTimeout(200); // the rest drawing comes 160 ms after the last move
    }
    console.log(`LEGGI4-6 ${w}: ${hit}/20 taps on the nearest neurons opened their own article`);
    expect(hit).toBe(20);
  });
}

test('LEGGI4-6 · 300 articles: discs while the view moves, neurons again at rest', async ({ page }) => {
  await open(page, 1280, 800, 300);
  const b = (await page.locator('.l3d-stage').boundingBox())!;
  const discs = () => page.evaluate(() => [...document.querySelectorAll('.l3d-disc')].reduce((t, p) => t + ((p.getAttribute('d') ?? '').match(/M/g)?.length ?? 0), 0));
  expect(await discs()).toBe(0);
  await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.5);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(b.x + b.width * 0.2 + i * 10, b.y + b.height * 0.5);
  expect(await discs()).toBe(300);
  await page.mouse.up();
  await expect.poll(discs).toBe(0);
  await expect(page.locator('.l3d-cell').first()).toBeVisible();
});

test('LEGGI4-5 · choosing another neuron while the view moves leaves none behind', async ({ page }) => {
  await open(page, 1280, 800, 0, 'on');
  const s = await page.evaluate(async () => {
    const b = document.querySelectorAll<HTMLElement>('.l-cube'), out: { moving: string; alone: string[]; common: number; all: number; n: string }[] = [];
    for (const i of [2, 5, 7]) {
      b[i].click();
      await new Promise((r) => setTimeout(r, 200));
      const own = [...document.querySelectorAll<SVGGElement>('.l3d-svg .l3d-cell')].filter((g) => g.getClientRects().length);
      out.push({ moving: document.querySelector<HTMLElement>('.l3d-stage')!.dataset.detail!, alone: own.map((g) => g.dataset.n!), common: [...document.querySelectorAll('.l3d-disc')].reduce((t, e) => t + (e.getAttribute('d') ?? '').split('M').length - 1, 0), all: document.querySelectorAll('.l3d-svg .l3d-cell').length, n: b[i].dataset.n! });
    }
    return { out, total: b.length };
  });
  for (const o of s.out) { expect(o.moving).toBe('coarse'); expect(o.alone).toEqual([o.n]); expect(o.common, 'the chosen one is not drawn twice').toBe(s.total - 1); expect(o.all).toBe(s.total); }
});
