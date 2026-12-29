import { test, expect, type Page } from '@playwright/test';

// F4f (spec docs/spec/F4f-author-fixes-1211.md): the author's fix list of 2026-12-11, on the built site.

async function go(page: Page, path: string, w = 1280, h = 800, motion: 'on' | 'off' = 'off') {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((m) => { try { localStorage.setItem('motion', m); } catch { /* none */ } }, motion);
  await page.goto(path, { waitUntil: 'networkidle' });
}
const prevented = (page: Page, sel: string) => page.evaluate((s) => {
  const el = document.querySelector(s)!;
  const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  el.dispatchEvent(ev);
  return ev.defaultPrevented;
}, sel);

test('F4f-1 · the context menu is held back on the 3D scenes and the zoom picture only, never on text', async ({ page }) => {
  await go(page, '/');
  expect(await prevented(page, '.x3d-stage')).toBe(true);
  expect(await prevented(page, '.hero h1')).toBe(false);
  await go(page, '/leggi/');
  expect(await prevented(page, '.l3d-svg')).toBe(true);
  expect(await prevented(page, '.l3d-bar h1')).toBe(false);
  expect(await prevented(page, '.l3d-card')).toBe(false); // the card's text and link keep the menu
  await go(page, '/esplora/');
  expect(await prevented(page, '.x3d-svg')).toBe(true);
  await go(page, '/p/riemann-e-le-macchine/');
  expect(await prevented(page, '.prose p')).toBe(false);
  await page.locator('.fz-open').first().click();
  expect(await prevented(page, '.fz-view')).toBe(true);
  expect(await prevented(page, '.fz-cap')).toBe(false);
});

test('F4f-2 · Leggi and Esplora paint the scene shell first, never the list, even with a slow bundle', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route('**/_astro/*.js', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
  for (const [path, cls, list, app] of [['/leggi/', 'l3d', '.l3d-list', '.l3d-app'], ['/esplora/', 'x3d', '.explore', '.x3d-app']] as const) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const s = await page.evaluate(([c, l, a]) => ({
      cls: document.documentElement.classList.contains(c),
      list: getComputedStyle(document.querySelector(l)!).display,
      app: getComputedStyle(document.querySelector(a)!).display,
    }), [cls, list, app] as const);
    expect(s, path).toMatchObject({ cls: true, list: 'none' });
    expect(s.app, path).not.toBe('none');
  }
});

test('F4f-2 · without the scene (small window), the list shows as before', async ({ page }) => {
  await page.setViewportSize({ width: 300, height: 380 });
  await page.goto('/leggi/', { waitUntil: 'networkidle' });
  expect(await page.evaluate(() => document.documentElement.classList.contains('l3d'))).toBe(false);
  await expect(page.locator('.l3d-list')).toBeVisible();
});

test('F4f-3 · Esplora: every panel starts closed, and opens on request', async ({ page }) => {
  for (const w of [390, 1280]) {
    await go(page, '/esplora/', w, 800);
    await expect(page.locator('.x3d-panels'), `${w}`).toBeHidden();
    await expect(page.locator('.x3d-levers'), `${w}`).toHaveClass(/closed/);
    await expect(page.locator('.x3d-pad'), `${w}`).toHaveClass(/closed/);
    // Author 2026-12-28: no «Pannelli» button; choosing a cube is the request.
    await page.locator('.x-key').first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.x3d-panels'), `${w}`).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.x3d-panels'), `${w}`).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}`).toBe(0);
  }
});

const tether = async (page: Page) => (await page.locator('.l3d-stage').getAttribute('data-tether'))!.split(' ').map(Number);

test('F4f-5 · Leggi sphere: a line joins the chosen cube to the card, and follows the card when dragged', async ({ page }) => {
  await go(page, '/leggi/', 1280, 800);
  await page.locator('.l-cube').nth(3).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.l3d-card')).toBeVisible();
  await expect(page.locator('.l3d-tether')).toHaveClass(/on/);
  const edge = async () => page.evaluate(() => {
    const s = document.querySelector('.l3d-stage')!.getBoundingClientRect(), b = document.querySelector('.l3d-card')!.getBoundingClientRect();
    return { l: b.left - s.left, t: b.top - s.top, r: b.right - s.left, b: b.bottom - s.top };
  });
  const onEdge = (p: number[], e: { l: number; t: number; r: number; b: number }) =>
    (Math.abs(p[2] - e.l) < 2 || Math.abs(p[2] - e.r) < 2) ? p[3] >= e.t - 2 && p[3] <= e.b + 2 : (Math.abs(p[3] - e.t) < 2 || Math.abs(p[3] - e.b) < 2) && p[2] >= e.l - 2 && p[2] <= e.r + 2;
  const before = await tether(page);
  expect(onEdge(before, await edge())).toBe(true);
  // Drag by the card's top, away from its link and button.
  const cb = (await page.locator('.l3d-card').boundingBox())!;
  await page.mouse.move(cb.x + cb.width / 2, cb.y + 10);
  await page.mouse.down();
  await page.mouse.move(cb.x + cb.width / 2 - 220, cb.y + 160, { steps: 10 });
  await page.mouse.up();
  const cb2 = (await page.locator('.l3d-card').boundingBox())!;
  expect(Math.abs(cb2.x - (cb.x - 220))).toBeLessThan(3);
  const after = await tether(page);
  expect(after.slice(2)).not.toEqual(before.slice(2));
  expect(onEdge(after, await edge())).toBe(true);
  // The card stays inside the stage, and the line follows a rotation of the scene.
  const st = (await page.locator('.l3d-stage').boundingBox())!;
  expect(cb2.x).toBeGreaterThanOrEqual(st.x - 1);
  expect(cb2.x + cb2.width).toBeLessThanOrEqual(st.x + st.width + 1);
  await page.locator('.x3d-pad-toggle').click();
  await page.locator('[data-cam="rot+"]').click();
  await expect.poll(async () => (await tether(page)).slice(0, 2)).not.toEqual(after.slice(0, 2));
  // Keyboard alternative (as on the other panels): Alt+arrows move the card.
  const x0 = (await page.locator('.l3d-card').boundingBox())!.x;
  await page.locator('.l3d-close').focus();
  await page.keyboard.press('Alt+ArrowLeft');
  expect((await page.locator('.l3d-card').boundingBox())!.x).toBeLessThan(x0 - 10);
});

test('F4f-6 · Leggi brain: the stage takes the full width; the outer shape whole; no overflow', async ({ page }) => {
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800], [1600, 900]]) {
    await go(page, '/leggi/', w, h);
    await page.waitForFunction(() => document.querySelector<HTMLElement>('.l3d-stage')?.dataset.bounds);
    const r = await page.evaluate(() => {
      const st = document.querySelector('.l3d-stage')!.getBoundingClientRect();
      // LEGGI4: the brain fills the stage, so its drawn outline is measured, not the bounding sphere.
      const [x0, y0, x1, y1] = (document.querySelector<HTMLElement>('.l3d-stage')!.dataset.bounds ?? '').split(' ').map(Number);
      return { left: st.left, width: st.width, vw: innerWidth, inside: x0 >= -1 && x1 <= st.width + 1 && y0 >= -1 && y1 <= st.height + 1, ov: document.documentElement.scrollWidth - innerWidth };
    });
    expect(r.left, `${w}`).toBe(0);
    expect(r.width, `${w}`).toBe(r.vw);
    expect(r.inside, `${w}`).toBe(true);
    expect(r.ov, `${w}`).toBe(0);
  }
});

test('F4f-8 · home: main has no padding', async ({ page }) => {
  await go(page, '/', 1280, 800);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')!).padding)).toBe('0px');
});

test('F4f-10 · Leggi: title and search keep size and place between sphere and list', async ({ page }) => {
  for (const w of [390, 1280]) {
    await go(page, '/leggi/', w, 800);
    const box = async () => ({ h1: await page.locator('.l3d-bar h1').boundingBox(), q: await page.locator('#l-q').boundingBox() });
    const a = await box();
    await page.locator('[data-l3d-mode]').click();
    await expect(page.locator('.l3d-list')).toBeVisible();
    const b = await box();
    for (const k of ['h1', 'q'] as const) for (const d of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(a[k]![d] - b[k]![d]), `${w} ${k}.${d}`).toBeLessThanOrEqual(1);
  }
});

test('F4f-9 · colophon: the section-to-plane move is one continuous curve, about a second long', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'on'); } catch { /* none */ } });
  await page.goto('/colophon/', { waitUntil: 'networkidle' });
  // Sample the moving slab's first vertex on every frame while the move runs.
  const run = page.evaluate(() => new Promise<{ t: number; q: number[] }[]>((done) => {
    const out: { t: number; q: number[] }[] = [];
    const t0 = performance.now();
    const tick = () => {
      const gh = document.querySelector<HTMLElement>('.c3d-ghost');
      // Time from the animation itself, not from the frame clock: on a loaded runner frames come irregularly, and the
      // computed style always matches the animation's own currentTime.
      const an = gh?.getAnimations()[0];
      if (gh && an && an.currentTime !== null) {
        const q = [...getComputedStyle(gh).clipPath.matchAll(/([-\d.]+)px/g)].map((m) => +m[1]);
        const t = Number(an.currentTime);
        if (q.length >= 8 && (!out.length || t > out[out.length - 1].t + 1)) out.push({ t, q });
      }
      if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else done(out);
    };
    requestAnimationFrame(tick);
  }));
  await page.locator('.c3d-layer[data-layer="5"]').click();
  const s = await run;
  expect(s.length).toBeGreaterThan(20);
  const span = s[s.length - 1].t - s[0].t;
  expect(span).toBeGreaterThan(900);
  // Speed of the whole slab per frame (all its vertices, px/ms), smoothed over 3 frames: it rises to one peak and
  // then falls (10% of the peak allowed for frame noise). The old two-leg move halted at its middle keyframe and
  // started again: a second rise after a fall.
  const v = s.slice(1).map((p, i) => p.q.reduce((a, x, k) => (k % 2 ? a + Math.hypot(x - s[i].q[k], p.q[k - 1] - s[i].q[k - 1]) : a), 0) / Math.max(1, p.t - s[i].t));
  const sv = v.map((_, i) => (v[Math.max(0, i - 1)] + v[i] + v[Math.min(v.length - 1, i + 1)]) / 3);
  const peak = Math.max(...sv), top = sv.indexOf(peak), bad = [];
  for (let i = 0; i < sv.length - 1; i++) {
    if (i < top && sv[i + 1] < sv[i] - 0.1 * peak) bad.push(i);
    if (i >= top && sv[i + 1] > sv[i] + 0.1 * peak) bad.push(i);
  }
  expect(bad).toEqual([]);
});
