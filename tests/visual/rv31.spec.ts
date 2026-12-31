import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { FPS } from '../../src/lib/colophon';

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

// ---- RV31B (docs/spec/RV31B-small-screens-colophon.md): the 3D scenes on small screens, and the colophon.
const SMALL = [[360, 740], [390, 844], [700, 840], [840, 700]] as const;
const has = (page: Page, cls: string) => page.evaluate((c) => document.documentElement.classList.contains(c), cls);
const overflowX = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('RV31B-1 · phone and open foldable: both pages open in 3D, no horizontal overflow, no page error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const [w, h] of SMALL) {
    await go(page, '/colophon/', { w, h });
    expect(await has(page, 'c3d'), `colophon ${w}`).toBe(true);
    await expect(page.locator('.c3d-slab')).toHaveCount(7);
    // Every label whole, inside the stage and clear of the others.
    const labels = await page.evaluate(() => { const s = document.querySelector('.c3d-app')!.getBoundingClientRect(); return [...document.querySelectorAll('.c3d-layer')].map((e) => { const b = e.getBoundingClientRect(); return { t: b.top - s.top, b: b.bottom - s.top, l: b.left - s.left, r: b.right - s.left, H: s.height, W: s.width }; }); });
    labels.forEach((b, i) => {
      expect(b.t, `${w} label ${i}`).toBeGreaterThanOrEqual(-1); expect(b.b, `${w} label ${i}`).toBeLessThanOrEqual(b.H + 1);
      expect(b.l).toBeGreaterThanOrEqual(-1); expect(b.r).toBeLessThanOrEqual(b.W + 1);
      if (i) expect(b.t, `${w} labels ${i - 1}/${i}`).toBeGreaterThanOrEqual(labels[i - 1].b - 1);
    });
    expect(await overflowX(page), `colophon ${w}`).toBeLessThanOrEqual(0);
    await page.locator('.c3d-layer[data-layer="7"]').click();
    expect(await overflowX(page), `colophon open ${w}`).toBeLessThanOrEqual(0);
    await go(page, '/chi/', { w, h });
    expect(await has(page, 'cx3d'), `chi ${w}`).toBe(true);
    await expect(page.locator('figure[data-form="strati"] .cx-svg')).toBeVisible();
    expect(await overflowX(page), `chi ${w}`).toBeLessThanOrEqual(0);
    // RV31B-D2: the texts start minimized; one at a time opens, whole under the site header, and is remembered.
    await expect(page.locator('.chi-open-1')).toBeHidden();
    await expect(page.locator('.cx-lens-copy')).toBeHidden();
    for (const [k, text, other] of [['testa', '.chi-open-1', '.cx-lens-copy'], ['lente', '.cx-lens-copy', '.chi-open-1']]) {
      const b = page.locator(`[data-cx-fold="${k}"]`);
      await b.click();
      await expect(page.locator(text)).toBeVisible();
      await expect(page.locator(other)).toBeHidden();
      const r = await page.evaluate(() => ({ top: Math.min(...[...document.querySelectorAll('.cx-wheel, .chi-foto, .cx-lens-copy')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().top)), hdr: document.querySelector('header.site')!.getBoundingClientRect().bottom }));
      expect(r.top, `${w} ${k}`).toBeGreaterThanOrEqual(r.hdr);
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator(text)).toBeVisible();
      await b.click();
      await expect(page.locator(text)).toBeHidden();
    }
    await page.evaluate(() => { for (const k of ['testa', 'lente']) localStorage.removeItem(`chi-min-${k}`); });
  }
  expect(errors).toEqual([]);
});

test('RV31B-2 · on a phone a layer of the colophon opens over the lower part, turns its pages, and closing brings the stack back', async ({ page }) => {
  for (const [w, h] of [[360, 740], [390, 844], [700, 840]]) {
    await go(page, '/colophon/', { w, h });
    const panel = page.locator('#c3d-panel'), at = () => page.locator('.c3d-slab[data-layer="7"] .t').getAttribute('d'), before = await at();
    for (let n = 1; n <= 7; n++) {
      await page.locator(`.c3d-layer[data-layer="${n}"]`).evaluate((b: HTMLElement) => b.click()); // the panel can cover the lower labels
      await expect(panel).toBeVisible();
      if (n < 7) expect(await at(), 'the stack stays').toBe(before);
      const r = await page.evaluate(() => { const s = document.querySelector('.c3d-app')!.getBoundingClientRect(), p = document.querySelector('#c3d-panel')!.getBoundingClientRect(); return { t: p.top - s.top, b: s.bottom - p.bottom, l: p.left - s.left, r: s.right - p.right }; });
      expect(r.t).toBeGreaterThan(0); expect(Math.abs(r.b)).toBeLessThan(1.5); expect(Math.abs(r.l)).toBeLessThan(1.5); expect(Math.abs(r.r)).toBeLessThan(1.5);
      const leaf = page.locator('.c3d-panel .c3d-leaf'), total = Number(await leaf.getAttribute('data-pages'));
      for (let k = 0; k < total; k++) {
        await expect(leaf).toHaveAttribute('data-page', String(k));
        const cut = await page.locator('.c3d-page:not([hidden])').evaluate((p) => p.scrollHeight > p.clientHeight + 1 && getComputedStyle(p).overflowY !== 'auto');
        expect(cut, `${w} layer ${n} page ${k + 1}`).toBe(false);
        if (k < total - 1) await page.locator('[data-go="next"]').click();
      }
    }
    await page.locator('.c3d-close').click();
    await expect(panel).toBeHidden();
    await expect(page.locator('.c3d-slab:visible')).toHaveCount(7);
    expect(await at()).toBe(before);
    await expect(page.locator('.c3d-layer[data-layer="7"]')).toBeFocused();
  }
});

// One test per screen and lens, each on its own page: as a single test it took 22 to 27 s of its 30 on CI (RV31C-F9).
for (const [w, h] of [[360, 740], [390, 844]]) for (const lens of ['elica', 'strati', 'sentiero']) {
  test(`RV31B-3 · on a phone each lens shows its form in the stage, an entry opens its card whole, one finger scrolls the page or turns the scene · ${lens} · ${w} px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), page = await ctx.newPage();
    await page.addInitScript(() => { try { localStorage.setItem('motion', 'off'); } catch {} });
    await page.goto('/chi/', { waitUntil: 'networkidle' });
    const cdp = await ctx.newCDPSession(page);
    /** Fingers starting at `from`, moving together by (dx, dy): real touch events (a synthesised scroll gesture scrolls no page here). */
    const swipe = async (from: [number, number][], dx: number, dy: number) => {
      const at = (k: number) => from.map(([x, y], id) => ({ x: x + dx * k, y: y + dy * k, id }));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (let k = 1; k <= 12; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(k / 12) }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const f = `figure[data-form="${lens}"]`, what = `${lens} ${w}`;
    await page.locator(`.cx-lens[data-form="${lens}"]`).click();
    await expect(page.locator(`${f} .cx-svg`)).toBeVisible();
    const r = await page.evaluate((f) => {
      const s = document.querySelector(`${f} .cx-stage`)!.getBoundingClientRect();
      const marks = [...document.querySelectorAll(f + ' :is(.cx-or.planet, .cx-or.sun, .cx-edge, .x-cube)')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0);
      const wheel = document.querySelector('.cx-wheel')!.getBoundingClientRect();
      return { n: marks.length, l: Math.min(...marks.map((b) => b.left)) - s.left, t: Math.min(...marks.map((b) => b.top)) - s.top, r: s.right - Math.max(...marks.map((b) => b.right)), b: wheel.top - Math.max(...marks.map((b) => b.bottom)) };
    }, f);
    expect(r.n, what).toBeGreaterThan(0);
    expect(r.l, `${what} left`).toBeGreaterThanOrEqual(-1); expect(r.r, `${what} right`).toBeGreaterThanOrEqual(-1);
    expect(r.t, `${what} top`).toBeGreaterThanOrEqual(0); expect(r.b, `${what} above the wheel`).toBeGreaterThanOrEqual(-30);
    const entries = page.locator(`${f} .cx-list button`), n = await entries.count();
    for (let i = 0; i < n; i++) {
      await entries.nth(i).evaluate((b: HTMLElement) => b.click());
      const c = await page.evaluate(() => { const c = document.querySelector<HTMLElement>('.cx-card')!, b = c.getBoundingClientRect(); return { l: b.left, r: innerWidth - b.right, end: document.documentElement.scrollHeight - (b.bottom + scrollY), cut: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 }; });
      expect(c.cut, `${what} entry ${i}`).toBe(false);
      expect(c.l).toBeGreaterThanOrEqual(0); expect(c.r).toBeGreaterThanOrEqual(0); expect(c.end, `${what} entry ${i} reachable`).toBeGreaterThanOrEqual(0);
    }
    await page.locator('.cx-close').click();
    // One finger, on the scene: sideways turns it and leaves the page still; up and down scrolls the page.
    const shape = () => page.evaluate((f) => [...document.querySelectorAll(f + ' .cx-full path, ' + f + ' .x-cube path')].slice(0, 80).map((e) => `${e.getAttribute('d')}${e.getAttribute('transform')}`).join(), f);
    const before = await shape();
    await swipe([[w / 2 + 60, 300]], -120, 0);
    expect(await page.evaluate(() => scrollY), `${what} sideways`).toBe(0);
    expect(await shape(), `${what} turned`).not.toBe(before);
    const turned = await shape();
    await swipe([[w / 2 - 50, 400], [w / 2 + 50, 400]], 0, -120); // two fingers move the drawing, not the page
    expect(await page.evaluate(() => scrollY), `${what} two fingers`).toBe(0);
    expect(await shape(), `${what} moved`).not.toBe(turned);
    for (let k = 0; k < 4; k++) await swipe([[w / 2, 500]], 0, -300);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY), { message: `${what} to the end` }).toBeLessThanOrEqual(1);
    await expect(page.locator('footer.site')).toBeInViewport();
    await page.evaluate(() => scrollTo(0, 0));
    await ctx.close();
  });
}

test('RV31B-4 · «Leggi come testo» is there and remembered at every width', async ({ page }) => {
  for (const [w, h] of [[320, 700], ...SMALL, [1280, 800]]) {
    await go(page, '/colophon/', { w, h });
    await page.locator('[data-c3d-toggle]').click();
    await page.reload({ waitUntil: 'networkidle' });
    expect(await has(page, 'c3d'), `colophon ${w}`).toBe(false);
    await expect(page.locator('.csec').last()).toBeVisible();
    await page.locator('[data-c3d-toggle]').click(); // and back
    await page.reload({ waitUntil: 'networkidle' });
    expect(await has(page, 'c3d'), `colophon ${w} back`).toBe(true);
    await go(page, '/chi/', { w, h });
    await page.locator('.cx-menu-toggle').click();
    await page.locator('[data-cx-totext]').click();
    await page.reload({ waitUntil: 'networkidle' });
    expect(await has(page, 'cx3d'), `chi ${w}`).toBe(false);
    await expect(page.locator('.chi-tl-text')).toBeVisible();
    await page.locator('[data-cx-toggle]').click();
    await page.reload({ waitUntil: 'networkidle' });
    expect(await has(page, 'cx3d'), `chi ${w} back`).toBe(true);
  }
});

test('RV31B-5 · the frame rate the colophon states is the one CI asks for', async ({ page }) => {
  const src = readFileSync('tests/visual/fps-median.ts', 'utf8');
  expect({ min: Number(src.match(/MIN_FPS = (\d+)/)![1]), rate: Number(src.match(/\bRATE = (\d+)/)![1]) }).toEqual({ ...FPS });
  await go(page, '/colophon/');
  await expect(page.locator('[data-csec="2"]')).toContainText(`almeno ${FPS.min} fotogrammi al secondo`);
});

for (const theme of THEMES) {
  test(`RV31B-6 · axe at 390 px, closed and open · ${theme}`, async ({ page }) => {
    const clean = async (what: string) => { const axe = await new AxeBuilder({ page }).analyze(); expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), what).toEqual([]); };
    await go(page, '/colophon/', { w: 390, h: 844, theme });
    await clean('colophon');
    for (const n of [1, 5, 6]) { await page.locator(`.c3d-layer[data-layer="${n}"]`).evaluate((b: HTMLElement) => b.click()); await clean(`colophon, layer ${n}`); }
    await go(page, '/chi/', { w: 390, h: 844, theme });
    await clean('chi');
    for (const k of ['testa', 'lente']) { await page.locator(`[data-cx-fold="${k}"]`).click(); await clean(`chi, ${k} open`); }
    await page.locator('figure[data-form="strati"] .cx-list button').first().evaluate((b: HTMLElement) => b.click());
    await page.waitForTimeout(1800); // the texts come back from their fade
    await clean('chi, card open');
  });
}
