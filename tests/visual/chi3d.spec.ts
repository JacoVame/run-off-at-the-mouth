import { test, expect, type Page } from '@playwright/test';

// «Chi sono» in 3D, three lenses, on the built site (spec docs/spec/CHI3D-timeline-3d.md): CHI3D-1 (same entries as
// the text timeline), CHI3D-2 (the lens wheel), CHI3D-3 (one defocus per lens; none with reduced motion), CHI3D-4/5
// (default from 47.5rem × 32em with JS, remembered switch, text otherwise), CHI3D-6 (keys and list), CHI3D-7 (view pad).
// axe in the 3 themes runs in chi.spec.ts (CHI-9), where the 3D view is the default at 1280 px; fps in fps.spec.ts.
const PATH = '/chi/';
const LENSES = ['elica', 'strati', 'sentiero'] as const;
const NAMES = { elica: 'Orbite', strati: 'Strati', sentiero: 'Cammino' };

async function open(page: Page, { w = 1280, h = 900, motion = 'off', store = {} as Record<string, string> } = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([m, s]) => {
    try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', m as string); for (const [k, v] of Object.entries(s as Record<string, string>)) localStorage.setItem(k, v); } catch { /* none */ }
  }, [motion, store] as const);
  await page.goto(PATH, { waitUntil: 'networkidle' });
}
const isLens = (page: Page) => page.evaluate(() => document.documentElement.classList.contains('cx3d'));
const fig = (id: string) => `figure.cx-form[data-form="${id}"]`;

test('CHI3D-1 · every lens draws the confirmed entries of the text timeline, in time order', async ({ page }) => {
  await open(page);
  const textCount = await page.locator('.chi-tl-text .chi-segs > li').count();
  const model = await page.evaluate(() => JSON.parse(document.querySelector('.cx-data')!.textContent!).model.segments as { id: string; m0: number }[]);
  expect(model.length).toBe(textCount);
  expect(model.map((s) => s.m0)).toEqual([...model.map((s) => s.m0)].sort((a, b) => a - b));
  for (const id of LENSES) {
    await page.locator(`.cx-lens[data-form="${id}"]`).click();
    await expect(page.locator(fig(id))).toBeVisible();
    const drawn = await page.evaluate((sel) => new Set([...document.querySelectorAll<SVGElement>(`${sel} .cx-svg [data-id]`)].map((e) => e.dataset.id).filter(Boolean)).size, fig(id));
    const list = await page.locator(`${fig(id)} .cx-list button`).evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.id));
    expect(drawn, id).toBe(textCount);
    expect(list, id).toEqual(model.map((s) => s.id));
  }
});

test('CHI3D-2 · the lens wheel: a radio group of three, arrows turn it, texts follow, the lens is remembered', async ({ page }) => {
  await open(page);
  const radios = page.locator('.cx-wheel[role="radiogroup"] [role="radio"]');
  await expect(radios).toHaveCount(3);
  for (const r of await radios.all()) { const b = (await r.boundingBox())!; expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44); }
  // CHI4: the wheel sits bottom left of the first screen, over the scene (overlaps are checked in chi4.spec.ts).
  const wheel = (await page.locator('.cx-wheel').boundingBox())!, first = (await page.locator('.chi-first').boundingBox())!;
  expect(wheel.x).toBeLessThan(first.x + first.width / 3);
  expect(wheel.y + wheel.height).toBeLessThanOrEqual(first.y + first.height);
  expect(wheel.y).toBeGreaterThan(first.y + first.height / 2);
  await expect(page.locator('.cx-lens[aria-checked="true"]')).toHaveAttribute('data-form', 'strati');
  await page.locator('.cx-lens[aria-checked="true"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cx-lens[aria-checked="true"]')).toHaveAttribute('data-form', 'sentiero');
  await expect(page.locator('.cx-lens[aria-checked="true"]')).toBeFocused();
  await expect(page.locator('.cx-lens-name')).toHaveText(NAMES.sentiero);
  await expect(page.locator('.cx-lens-n')).toHaveText('3');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cx-lens-name')).toHaveText(NAMES.elica);
  await expect(page.locator('.cx-wheel-rot')).toHaveAttribute('style', /--turn:\s*-360deg/); // shortest way round
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('.cx-lens[aria-checked="true"]')).toHaveAttribute('data-form', 'elica');
  await expect(page.locator(fig('elica'))).toBeVisible();
});

test('CHI3D-3 · each lens comes into focus with its own blur; none with reduced motion', async ({ page, browser }) => {
  await open(page, { motion: 'on' });
  const sample = async (id: string) => {
    await page.locator(`.cx-lens[data-form="${id}"]`).click();
    return page.evaluate(() => new Promise<number[]>((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
      done(document.getElementById('cx-blur-g')!.getAttribute('stdDeviation')!.split(' ').map(Number));
    }))));
  };
  const [ex, ey] = await sample('elica'), [sx, sy] = await sample('strati'), [cx, cy] = await sample('sentiero');
  expect(ex).toBeGreaterThan(0); expect(Math.abs(ex - ey)).toBeLessThan(0.01); // isotropic
  expect(sy).toBeGreaterThan(sx * 3); // vertical
  expect(cx).toBeGreaterThan(cy * 3); // horizontal
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const p2 = await ctx.newPage();
  await p2.goto(PATH, { waitUntil: 'networkidle' });
  await p2.locator('.cx-lens[data-form="elica"]').click();
  const r = await p2.evaluate((sel) => { const f = document.querySelector<HTMLElement>(sel)!; return { filter: f.style.filter, anims: f.getAnimations().length, turn: getComputedStyle(document.querySelector('.cx-wheel-rot')!).transitionDuration }; }, fig('elica'));
  expect(r.filter).toBe('');
  expect(r.anims).toBe(0);
  expect(parseFloat(r.turn)).toBeLessThan(0.01);
  await ctx.close();
});

test('CHI3D-4/5 · lenses by default from 47.5rem × 32em with JS; the switch is remembered; text below, text without JS', async ({ page, browser }) => {
  // CHI4: there are two switches, one in the scene (3D view) and one at the head of the text timeline (text view).
  const in3d = '.cx-root [data-cx-toggle]', inText = '.chi-tl-head [data-cx-toggle]';
  const bothHidden = async (p: Page) => { await expect(p.locator(in3d)).toBeHidden(); await expect(p.locator(inText)).toBeHidden(); };
  await open(page);
  expect(await isLens(page)).toBe(true);
  await expect(page.locator('.chi-tl-text')).toBeHidden();
  await expect(page.locator(in3d)).toHaveText('Leggi come testo');
  await page.locator(in3d).click();
  expect(await isLens(page)).toBe(false);
  await expect(page.locator('.chi-tl-text')).toBeVisible();
  await expect(page.locator(inText)).toHaveText('Vista a tre lenti');
  await expect(page.locator(inText)).toBeFocused();
  await page.reload({ waitUntil: 'networkidle' });
  expect(await isLens(page)).toBe(false);
  await page.locator(inText).click();
  expect(await isLens(page)).toBe(true);
  await expect(page.locator(in3d)).toBeFocused();
  for (const [w, h] of [[700, 900], [1280, 480]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    await p.goto(PATH, { waitUntil: 'networkidle' });
    expect(await isLens(p), `${w}×${h}`).toBe(false);
    await expect(p.locator('.chi-tl-text')).toBeVisible();
    await bothHidden(p);
    await expect(p.locator('.cx-root')).toBeHidden();
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(PATH);
  await expect(p.locator('.chi-tl-text')).toBeVisible();
  await expect(p.locator('.cx-root')).toBeHidden();
  await bothHidden(p);
  await ctx.close();
});

test('CHI3D-6 · on the stage, arrows step through the entries in time; the list selects too; Escape returns', async ({ page }) => {
  await open(page);
  const f = fig('strati');
  const labels = await page.locator(`${f} .cx-list button`).allTextContents();
  await page.locator(`${f} .cx-svg`).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator(`${f} .cx-info`)).toContainText(labels[0].split(' · ')[0]);
  await expect(page.locator(`${f} .cx-list button`).first()).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator(`${f} .cx-list button`).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator(`${f} .cx-info`)).toHaveText('');
  await page.locator(`${f} summary`).click();
  const last = page.locator(`${f} .cx-list button`).last();
  await last.focus();
  await page.keyboard.press('Enter');
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`${f} .cx-info`)).toContainText((await last.textContent())!.split(' · ')[0]);
});

test('CHI3D-7 · the view pad rotates and zooms without dragging', async ({ page }) => {
  await open(page);
  const f = fig('strati');
  const shape = () => page.locator(`${f} .cx-svg`).evaluate((s) => s.innerHTML);
  await page.locator(`${f} .x3d-pad-toggle`).click();
  for (const cam of ['zin', 'zout', 'rot+']) {
    const before = await shape();
    await page.locator(`${f} [data-cam="${cam}"]`).click();
    await expect.poll(shape, { message: cam }).not.toBe(before);
  }
});
