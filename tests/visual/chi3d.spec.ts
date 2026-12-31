import { test, expect, type Page } from '@playwright/test';

// «Chi sono» in 3D, three lenses, on the built site (spec docs/spec/CHI3D-timeline-3d.md): CHI3D-1 (same entries as
// the text timeline), CHI3D-2 (the lens wheel), CHI3D-3 (one defocus per lens; none with reduced motion), CHI3D-4/5
// (default from 20em × 26em with JS, RV31B-D1, remembered switch, text otherwise), CHI3D-6 (keys and list), CHI3D-7 (view pad).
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
// CHI7: on /chi/ the chronological list and the switch to the text open from the scene's menu.
const openList = async (page: Page) => { await page.locator('.cx-menu-toggle').click(); await page.locator('[data-cx-listopen]').click(); };

test('CHI3D-1 · every lens draws the confirmed entries of the text timeline, in time order', async ({ page }) => {
  await open(page);
  const textCount = await page.locator('.chi-tl-text .chi-segs > li').count();
  const model = await page.evaluate(() => JSON.parse(document.querySelector('.cx-data')!.textContent!).model.segments as { id: string; m0: number }[]);
  expect(model.length).toBe(textCount);
  expect(model.map((s) => s.m0)).toEqual([...model.map((s) => s.m0)].sort((a, b) => a - b));
  // CHI8 (author 2026-12-30): Orbite draws one planet per entry, not per role, and the diploma as one of its two suns.
  const { suns, orbits } = await page.evaluate(() => { const d = JSON.parse(document.querySelector('.cx-data')!.textContent!); return { suns: d.suns as string[], orbits: d.orbits.segments as { id: string; entry: string }[] }; });
  const entries = [...new Set(model.map((s) => (s as unknown as { entry: string }).entry))];
  expect([...orbits.map((s) => s.entry), 'diploma-tecnico'].sort()).toEqual([...entries].sort());
  for (const id of LENSES) {
    await page.locator(`.cx-lens[data-form="${id}"]`).click();
    await expect(page.locator(fig(id))).toBeVisible();
    const drawn = await page.evaluate((sel) => new Set([...document.querySelectorAll<SVGElement>(`${sel} .cx-svg [data-id]`)].map((e) => e.dataset.id).filter(Boolean)).size, fig(id));
    const list = await page.locator(`${fig(id)} .cx-list button`).evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.id));
    const want = id === 'elica' ? [...suns, ...orbits.map((s) => s.id)] : model.map((s) => s.id);
    expect(drawn, id).toBe(want.length);
    expect(list, id).toEqual(want);
  }
});

test('CHI3D-2 · the lens wheel: a radio group of three, arrows turn it, texts follow, the lens is remembered', async ({ page }) => {
  await open(page);
  const radios = page.locator('.cx-wheel[role="radiogroup"] [role="radio"]');
  await expect(radios).toHaveCount(3);
  for (const r of await radios.all()) { const b = (await r.boundingBox())!; expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44); }
  // CHI4 (2026-12-26) moved the wheel over the scene, bottom left: it stays clear of the header over the scene
  // (pairwise boxes in chi4.spec.ts, CHI4-6) and inside the first screen.
  const wheel = (await page.locator('.cx-wheel').boundingBox())!, stage = (await page.locator(`${fig('strati')} .cx-stage`).boundingBox())!;
  expect(wheel.y).toBeGreaterThanOrEqual(stage.y);
  expect(wheel.y + wheel.height).toBeLessThanOrEqual(stage.y + stage.height);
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

test('CHI3D-3 (changed by CHI4-11) · on /chi/ each lens comes in with its own movement and no blur; none with reduced motion', async ({ page, browser }) => {
  // The author (2026-12-26) dropped the defocus blur on /chi/, where the scene fills the screen: each lens keeps its
  // entrance (spin, settle from above, step sideways) and fade. The blur stays on the preview-only examples page.
  await open(page, { motion: 'on' });
  const sample = async (id: string) => {
    await page.locator(`.cx-lens[data-form="${id}"]`).click();
    return page.evaluate((sel) => new Promise<{ anims: number; filter: string; from: string }>((done) => requestAnimationFrame(() => {
      const f = document.querySelector<HTMLElement>(sel)!, a = f.getAnimations()[0] as Animation | undefined;
      const k = (a?.effect as KeyframeEffect | undefined)?.getKeyframes()[0];
      done({ anims: f.getAnimations().length, filter: f.style.filter, from: String(k?.transform ?? '') });
    })), fig(id));
  };
  const seen = new Set<string>();
  for (const id of ['elica', 'strati', 'sentiero']) {
    const r = await sample(id);
    expect(r.anims, id).toBeGreaterThan(0);
    expect(r.filter, id).toBe('');
    seen.add(r.from);
  }
  expect(seen.size).toBe(3); // one movement per lens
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

test('CHI3D-4/5 · lenses by default from 20em × 26em with JS; the switch is remembered; text below, text without JS', async ({ page, browser }) => {
  await open(page);
  expect(await isLens(page)).toBe(true);
  await expect(page.locator('.chi-tl-text')).toBeHidden();
  // CHI7: in the 3D view the switch is an item of the scene's menu; in the text view the page's button comes back.
  await expect(page.locator('[data-cx-toggle]')).toBeHidden();
  await page.locator('.cx-menu-toggle').click();
  await expect(page.locator('[data-cx-totext]')).toHaveText('Leggi come testo');
  await page.locator('[data-cx-totext]').click();
  expect(await isLens(page)).toBe(false);
  await expect(page.locator('.chi-tl-text')).toBeVisible();
  await expect(page.locator('[data-cx-toggle]')).toHaveText('Vista a tre lenti');
  await page.reload({ waitUntil: 'networkidle' });
  expect(await isLens(page)).toBe(false);
  for (const [w, h] of [[300, 900], [1280, 400]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    await p.goto(PATH, { waitUntil: 'networkidle' });
    expect(await isLens(p), `${w}×${h}`).toBe(false);
    await expect(p.locator('.chi-tl-text')).toBeVisible();
    await expect(p.locator('[data-cx-toggle]')).toBeHidden();
    await expect(p.locator('.cx-root')).toBeHidden();
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(PATH);
  await expect(p.locator('.chi-tl-text')).toBeVisible();
  await expect(p.locator('.cx-root')).toBeHidden();
  await expect(p.locator('[data-cx-toggle]')).toBeHidden();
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
  await openList(page);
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

test('CHI5-1/4 · the block draws one body per entry and one layer per era; only entries still going crop out on top', async ({ page }) => {
  await open(page);
  const f = fig('strati');
  const model = await page.evaluate(() => JSON.parse(document.querySelector('.cx-data')!.textContent!).model as { segments: { id: string; end?: string }[]; eras: { id: string }[] });
  const ids = (sel: string, key: 'id' | 'era') => page.locator(`${f} ${sel}`).evaluateAll((es, k) => [...new Set(es.map((e) => (e as SVGElement).dataset[k]))], key);
  expect(await ids('.cx-entry', 'id')).toEqual(model.segments.map((s) => s.id));
  await expect(page.locator(`${f} .cx-entry`)).toHaveCount(model.segments.length);
  expect(await ids('.cx-band[data-era]', 'era')).toEqual(model.eras.map((e) => e.id));
  const open_ = await page.locator(`${f} .cx-crop`).evaluateAll((es) => es.map((e) => (e.closest('[data-id]') as SVGElement).dataset.id));
  expect(open_).toEqual(model.segments.filter((s) => s.end === 'oggi').map((s) => s.id));
});

test('CHI5-5 · entries, layers and scars are chosen with the mouse and with the keys', async ({ page }) => {
  await open(page);
  const f = fig('strati'), info = page.locator(`${f} .cx-info`);
  // A real click on the first painted point of an element (the header's text lies over part of the stage).
  const click = async (sel: string) => {
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // the view is redrawn on the next frame
    const pt = await page.evaluate((q) => {
      for (const e of document.querySelectorAll<SVGElement>(q)) {
        const r = e.getBoundingClientRect();
        for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) { const x = r.left + (r.width * i) / 30, y = r.top + (r.height * j) / 30; if (document.elementFromPoint(x, y) === e) return [x, y]; }
      }
      return null;
    }, `${f} ${sel}`);
    expect(pt, sel).not.toBeNull();
    await page.mouse.click(pt![0], pt![1]);
  };
  await click('.cx-band[data-era]');
  await expect(info).toContainText('Era «');
  await page.locator(`${f} .cx-svg`).focus();
  await page.keyboard.press('Escape');
  await click('.cx-scar-hit');
  await expect(info).toContainText('Cicatrice');
  await page.keyboard.press('Escape');
  await click('.cx-vein');
  await expect(page.locator('.cx-card')).toBeVisible();
  await page.keyboard.press('Escape');
  // Up walks the layers and the scars from the bottom; every one of them is reached.
  const seen: string[] = [];
  const total = await page.evaluate(() => { const d = JSON.parse(document.querySelector('.cx-data')!.textContent!); return d.model.eras.length + Object.keys(d.scars).length; });
  for (let k = 0; k < total; k++) { await page.keyboard.press('ArrowUp'); seen.push((await info.textContent())!); }
  expect(new Set(seen).size).toBe(total);
  expect(seen.filter((t) => t.startsWith('Cicatrice'))).toHaveLength(3);
  // Enter and Space on the list choose an entry too.
  await openList(page);
  for (const [k, key] of ['Enter', 'Space'].entries()) {
    const b = page.locator(`${f} .cx-list button`).nth(k);
    await b.focus();
    await page.keyboard.press(key);
    await expect(b).toHaveAttribute('aria-pressed', 'true');
  }
});
