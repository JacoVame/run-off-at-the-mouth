import { test, expect, type Page } from '@playwright/test';

// «Chi sono», the author's review of 2026-12-28 (spec docs/spec/CHI7-chi-review.md): CHI7-1…6 on the built site.
const PATH = '/chi/';

async function open(page: Page, { w = 1440, h = 900, theme = 'neon-viola', lens = 'strati', js = true } = {}) {
  await page.setViewportSize({ width: w, height: h });
  if (js) await page.addInitScript(([t, l]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); localStorage.setItem('chi-lente', l); } catch { /* none */ } }, [theme, lens]);
  await page.goto(PATH, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
type Box = { x: number; y: number; width: number; height: number };
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;

test('CHI7-1 · the story stops at the stars; the dots and the photo open the rest in a panel; × and Escape close it', async ({ page }) => {
  await open(page);
  await expect(page.locator('.chi-open-1 p')).toContainText('Con lui ho cominciato a guardare le stelle a dieci anni.');
  const dots = page.locator('.chi-dots'), panel = page.locator('#chi-storia');
  await expect(dots).toBeVisible();
  await expect(panel).toBeHidden();
  await dots.click();
  await expect(panel).toBeVisible();
  await expect(dots).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeFocused();
  await expect(panel.locator('p')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(dots).toBeFocused();
  await page.locator('.chi-foto').click();
  await expect(panel).toBeVisible();
  await page.locator('.chi-storia-close').click();
  await expect(panel).toBeHidden();
  // The panel lies under the header and clear of the lens block.
  await dots.click();
  const p = await box(page, '#chi-storia'), l = await box(page, '.cx-lenses'), h = await box(page, '.chi-head');
  expect(p.y).toBeGreaterThanOrEqual(h.y + h.height - 1);
  expect(p.x + p.width).toBeLessThanOrEqual(l.x + 1);
});

test('CHI7-1 · without the 3D view the story reads in full and there are no dots', async ({ page, browser }) => {
  for (const ctx of [await browser.newContext({ viewport: { width: 700, height: 900 } }), await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false })]) {
    const p = await ctx.newPage();
    await p.goto(PATH, { waitUntil: 'networkidle' });
    await expect(p.locator('#chi-storia')).toBeVisible();
    await expect(p.locator('#chi-storia p')).toHaveCount(4);
    await expect(p.locator('.chi-dots')).toBeHidden();
    await expect(p.locator('.chi-storia-close')).toBeHidden();
    await ctx.close();
  }
});

test('CHI7-2 · «Leggi come testo» and «Voci in ordine di tempo» in a menu of their own', async ({ page }) => {
  await open(page);
  const btn = page.locator('.cx-menu-toggle'), items = page.locator('.cx-menu-items');
  await expect(btn).toBeVisible();
  await expect(items).toBeHidden();
  await expect(page.locator('.cx-list-wrap summary')).toHaveCount(3);
  for (const s of await page.locator('.cx-list-wrap summary').all()) await expect(s).toBeHidden();
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(items.locator('button')).toHaveText(['Leggi come testo', /^Voci in ordine di tempo \(\d+\)$/]);
  await page.keyboard.press('Escape');
  await expect(items).toBeHidden();
  await expect(btn).toBeFocused();
  await btn.click();
  await page.locator('[data-cx-listopen]').click();
  const list = page.locator('figure.cx-form[data-form="strati"] .cx-list');
  await expect(list).toBeVisible();
  await expect(list.locator('button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  // Both controls are at least 44 px.
  for (const b of [await box(page, '.cx-menu-toggle')]) { expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44); }
});

test('CHI7-3 · Strati: the block fades over a few pixels of its silhouette, no veil over its box', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => ({
    veil: document.querySelectorAll('.cx-veil').length,
    feather: [...document.querySelectorAll('.cx-feather')].map((e) => ({ w: parseFloat(getComputedStyle(e).strokeWidth), d: (e.getAttribute('d') ?? '').length })),
  }));
  expect(r.veil).toBe(0);
  expect(r.feather).toHaveLength(3);
  for (const f of r.feather) { expect(f.w).toBeLessThanOrEqual(8); expect(f.d).toBeGreaterThan(10); }
});

test('CHI7-4 · the lens block lies bottom right, the wheel above its justified text, aligned to the right', async ({ page }) => {
  for (const [w, h] of [[1280, 800], [1440, 900], [1600, 1000]]) {
    await open(page, { w, h });
    const st = await box(page, 'figure.cx-form[data-form="strati"] .cx-stage'), l = await box(page, '.cx-lenses'), wh = await box(page, '.cx-wheel'), tx = await box(page, '.cx-lens-copy'), hd = await box(page, '.chi-head');
    expect(l.x + l.width / 2, `${w}`).toBeGreaterThan(st.x + st.width / 2);
    expect(l.y + l.height / 2, `${w}`).toBeGreaterThan(st.y + st.height / 2);
    expect(wh.y + wh.height, `${w}`).toBeLessThanOrEqual(tx.y);
    expect(Math.abs(wh.x + wh.width - (tx.x + tx.width)), `${w}`).toBeLessThanOrEqual(2);
    expect(l.x > hd.x + hd.width || l.y > hd.y + hd.height, `${w} clear of the header`).toBe(true);
    const al = await page.locator('.cx-lens-frase').evaluate((e) => getComputedStyle(e).textAlign);
    expect(al).toBe('justify');
  }
});

test('CHI7-5 · the signature reads «I testi sono firmati Jacob Vame», on one line', async ({ page }) => {
  for (const [w, h] of [[1280, 800], [1440, 900]]) {
    await open(page, { w, h });
    const lede = page.locator('.chi-head .lede');
    await expect(lede).toHaveText('I testi sono firmati Jacob Vame');
    const lines = await lede.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size; });
    expect(lines, `${w}`).toBe(1);
  }
});

test('CHI7-8 · Orbite is a solar system: one planet per entry, chosen with the mouse; Up and Down walk the orbits', async ({ page }) => {
  await open(page, { lens: 'elica' });
  const f = 'figure.cx-form[data-form="elica"]', info = page.locator(`${f} .cx-info`);
  const model = await page.evaluate(() => JSON.parse(document.querySelector('.cx-data')!.textContent!).model as { segments: { id: string }[]; eras: { id: string; title: string }[] });
  const planets = await page.locator(`${f} .cx-full .cx-or.pl`).evaluateAll((es) => es.map((e) => (e as SVGElement).dataset.id).filter(Boolean));
  expect([...planets].sort()).toEqual(model.segments.map((s) => s.id).sort());
  await expect(page.locator(`${f} .cx-or-tag`)).toHaveCount(model.eras.length);
  await expect(page.locator(`${f} .cx-full .cx-or.sun`)).toHaveCount(1);
  // The orbit numbers keep clear of the header and of the lens block in the opening view.
  const texts = [await box(page, '.chi-head .chi-open-1'), await box(page, '.cx-lens-copy'), await box(page, '.cx-wheel')];
  for (const t of await page.locator(`${f} .cx-or-tag`).all()) {
    const b = (await t.boundingBox())!;
    for (const o of texts) expect(b.x + b.width <= o.x || o.x + o.width <= b.x || b.y + b.height <= o.y || o.y + o.height <= b.y).toBe(true);
  }
  // A click near a planet that no text covers opens its card.
  const spot = await page.evaluate((sel) => {
    const svg = document.querySelector(`${sel} .cx-svg`)!;
    for (const e of document.querySelectorAll<SVGElement>(`${sel} .cx-full .cx-or.pl`)) {
      if (!e.dataset.id) continue;
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (svg.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  }, f);
  expect(spot).not.toBeNull();
  await page.mouse.click(spot!.x + 3, spot!.y + 3);
  await expect(page.locator('.cx-card')).toBeVisible();
  await page.locator(`${f} .cx-svg`).focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('.cx-card')).toBeHidden();
  for (const [k, e] of model.eras.entries()) {
    await page.keyboard.press('ArrowUp');
    await expect(info).toContainText(`Era ${k + 1} «${e.title}»`);
  }
  // Whichever entry is chosen, its planet stands clear of the page's texts.
  await page.keyboard.press('Escape');
  for (const s of model.segments) {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.cx-card')).toHaveAttribute('data-id', s.id);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const b = await box(page, `${f} .cx-ring`);
    for (const o of texts) expect(b.x + b.width <= o.x || o.x + o.width <= b.x || b.y + b.height <= o.y || o.y + o.height <= b.y, s.id).toBe(true);
  }
});
