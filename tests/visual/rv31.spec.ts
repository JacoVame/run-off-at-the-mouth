import { test, expect, type Page } from '@playwright/test';

// RV31A (docs/spec/RV31A-fixes-home-leggi-chi.md): the author's review of 2026-12-31 on Home, Leggi and «Chi sono».

const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
async function go(page: Page, path: string, o: { w?: number; h?: number; motion?: 'on' | 'off'; theme?: string } = {}) {
  await page.setViewportSize({ width: o.w ?? 1280, height: o.h ?? 800 });
  await page.addInitScript(([m, t]) => { try { localStorage.setItem('motion', m); localStorage.setItem('theme', t); } catch {} }, [o.motion ?? 'off', o.theme ?? 'neon-viola']);
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}

test('RV31A-1/2 · home: the chosen cube shows its title over it, whole in the stage, and opens the same article as the card', async ({ page }) => {
  for (const [w, h] of [[390, 844], [700, 840], [1280, 800]]) {
    await go(page, '/', { w, h });
    const tip = page.locator('[data-h-tip]'), keys = page.locator('.h-keys button');
    await expect(tip).toBeHidden();
    const n = await keys.count();
    expect(n).toBeGreaterThan(3);
    for (let i = 0; i < n; i++) {
      await keys.nth(i).evaluate((b: HTMLElement) => b.click());
      const want = await keys.nth(i).evaluate((b: HTMLElement) => ({ t: b.dataset.title!, u: b.dataset.url!, n: b.dataset.n! }));
      await expect(tip).toBeVisible();
      await expect(tip.locator('.h-tip-t')).toHaveText(want.t);
      expect(await tip.getAttribute('href')).toBe(want.u);
      await page.waitForTimeout(80);
      expect(await page.locator('[data-f="link"]').getAttribute('href')).toBe(want.u);
      const r = await page.evaluate((k) => {
        const b = (e: Element) => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
        const e = document.querySelector('[data-h-tip]')!;
        return { tip: b(e), stage: b(document.querySelector('.scene .x3d-stage')!), top: b(document.querySelector(`.x-cube[data-n="${k}"] .x-top`)!), cut: e.scrollWidth > e.clientWidth + 1 };
      }, want.n);
      expect(r.cut).toBe(false);
      expect(r.tip.l).toBeGreaterThanOrEqual(r.stage.l - 0.5); expect(r.tip.r).toBeLessThanOrEqual(r.stage.r + 0.5);
      expect(r.tip.t).toBeGreaterThanOrEqual(r.stage.t - 0.5); expect(r.tip.b).toBeLessThanOrEqual(r.stage.b + 0.5);
      // Beside its cube: within 60 px of the top face, and not over its middle.
      const cx = (r.top.l + r.top.r) / 2, cy = (r.top.t + r.top.b) / 2;
      expect(cx).toBeGreaterThan(r.tip.l - 60); expect(cx).toBeLessThan(r.tip.r + 60);
      expect(cy > r.tip.b || cy < r.tip.t, `${want.t} @${w}`).toBe(true);
    }
    await keys.nth(n - 1).evaluate((b: HTMLElement) => b.click()); // the chosen one again: nothing chosen
    await expect(tip).toBeHidden();
  }
});

test('RV31A · home: after a resize the scene has the same size as on a page opened at that width', async ({ page }) => {
  const side = () => page.evaluate(() => document.querySelector('.x-cube .x-top')!.getBoundingClientRect().width);
  for (const [from, to] of [[1280, 390], [390, 1280]]) {
    await go(page, '/', { w: to, h: 844 });
    const want = await side();
    await go(page, '/', { w: from, h: 844 });
    expect(Math.abs((await side()) - want)).toBeGreaterThan(2);
    await page.setViewportSize({ width: to, height: 844 });
    await expect.poll(async () => Math.abs((await side()) - want), { message: `${from} → ${to}` }).toBeLessThan(0.5);
  }
});

test('RV31A-3 · Leggi: after any search, emptying the field brings every neuron back, also with the preview\'s addresses', async ({ page }) => {
  for (const preview of [false, true]) {
    // The author's preview rewrites «/p/x/» as «../p/x/index.html»: the neurons must not depend on the address.
    await page.unroute('**/leggi/').catch(() => {});
    if (preview) await page.route('**/leggi/', async (r) => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t.replace(/data-url="\/p\/([^"/]+)\/"/g, 'data-url="../p/$1/index.html"') }); });
    await go(page, '/leggi/');
    await expect(page.locator('.l3d-stage')).toHaveAttribute('data-brain', /^\d+$/);
    const off = () => page.locator('.l3d-cell.off').count(), all = await page.locator('.l3d-cell').count(), field = page.locator('#l-q');
    for (const q of ['tempo', 'zzzz', 'riemann']) {
      await field.fill(q);
      const found = Number(await page.locator('.l3d-stage').getAttribute('data-shown'));
      expect(await off(), `«${q}» preview=${preview}`).toBe(all - found);
      await field.fill('');
      expect(await off(), `after «${q}» preview=${preview}`).toBe(0);
      await expect(page.locator('.l3d-cell .x-top').first()).toBeVisible();
    }
  }
});

test('RV31A-4 · «Chi sono»: the heading is the pen name alone', async ({ page }) => {
  await go(page, '/chi/');
  await expect(page.locator('main h1')).toHaveText('Jacob Vame');
  await expect(page.locator('.chi-head')).not.toContainText('firmati');
});

test('RV31A-5 · Orbite: thin trails and orbits', async ({ page }) => {
  for (const theme of THEMES) {
    await go(page, '/chi/', { theme });
    await page.locator('.cx-lens[data-form="elica"]').click();
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      // A trail piece is a ribbon: its left edge, then its right edge backwards; the width is the distance across.
      const w: number[] = [];
      for (const e of document.querySelectorAll('figure[data-form="elica"] .cx-full .cx-or.tr')) for (const d of (e.getAttribute('d') ?? '').split('Z')) {
        const p = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
        for (let i = 0; i < p.length / 2; i++) { const a = p[i], b = p[p.length - 1 - i]; w.push(Math.hypot(a[0] - b[0], a[1] - b[1])); }
      }
      const rings = [...document.querySelectorAll('figure[data-form="elica"] .cx-full .cx-or.ring')].filter((e) => e.getAttribute('d')).map((e) => parseFloat(getComputedStyle(e).strokeWidth));
      return { n: w.length, max: Math.max(...w), ring: Math.max(...rings) };
    });
    expect(r.n).toBeGreaterThan(50);
    expect(r.max).toBeLessThanOrEqual(1.5);
    expect(r.ring).toBeLessThanOrEqual(0.6);
  }
});
