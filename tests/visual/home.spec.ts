import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Home behaviour on the built site (spec F4c-b): F4c-1, F4c-2, F4c-4 (≤ 6 posts), F4c-20, F4c-21; since F4c-51 the scene
// is drawn by the shared engine (`.h-cube` = article, `.x-ghost` = watermark).
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, theme: string, width = 1280, motion = 'on') {
  await page.setViewportSize({ width, height: 1000 });
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [theme, motion]);
  await page.goto('/', { waitUntil: 'networkidle' });
}
const camOf = (page: Page) => page.locator('[data-scene] .x3d-stage').getAttribute('data-cam') as Promise<string>;
const viewOf = (page: Page) => page.locator('[data-scene]').getAttribute('data-view');
/** A point where this cube is painted and can be pressed, the farthest from an edge; null if it is covered. */
const pointOn = (c: Locator) => {
  return c.evaluate((el) => {
    // The painted cube of this button (F4c-51: the buttons carry focus and state, the SVG cubes are graphics).
    const g = document.querySelector(`.x-cube[data-n="${(el as HTMLElement).dataset.n}"]`)!;
    const r = g.querySelector('.x-top')!.getBoundingClientRect();
    const on = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('.x-cube') === g;
    const margin = (x: number, y: number) => { let m = 0; while (m < 12 && on(x + m, y) && on(x - m, y) && on(x, y + m) && on(x, y - m)) m++; return m; };
    let best: { x: number; y: number } | null = null, most = 0;
    for (let fy = 0.5; fy < 1; fy += 0.1) for (const fy2 of [fy, 1 - fy]) for (let fx = 0.5; fx < 1; fx += 0.1) for (const fx2 of [fx, 1 - fx]) {
      const x = r.left + r.width * fx2, y = r.top + r.height * fy2;
      const m = margin(x, y);
      if (m > most) { most = m; best = { x, y }; }
    }
    return best;
  });
};

// The camera takes 1.2 s for each cube, so the time grows with the articles: one test took 27.6 s of its 30 on CI. Three
// tests per theme, each on a run of consecutive cubes: the camera of the cube before decides how much of the next one shows,
// and out of order some show only a sliver. The count of cameras over all of them is a test of its own.
const PARTS = 3;
for (const theme of THEMES) {
  for (let part = 0; part < PARTS; part++) test(`F4c-1 · cubes select by click and keyboard · ${theme} · ${part + 1} of ${PARTS}`, async ({ page }) => {
    await open(page, theme);
    const cubes = page.locator('.h-cube');
    const n = await cubes.count();
    expect(n).toBeGreaterThanOrEqual(PARTS * 2);
    const views = new Set<string>();
    const from = Math.floor((n * part) / PARTS), to = Math.floor((n * (part + 1)) / PARTS);
    for (let i = from; i < to; i++) {
      const c = cubes.nth(i);
      // Even cubes by mouse, odd ones by keyboard. The mouse clicks a point where the cube is actually visible
      // (its bounding-box centre may sit behind a taller neighbour), as a reader would; of those, the one farthest from
      // an edge, because the camera keeps swaying slowly between the choice of the point and the click.
      if (i % 2 === 0) {
        let pt = await pointOn(c);
        if (!pt) { // covered by a neighbour or by the title beside the chosen cube: a reader goes back to the overview
          console.log(`F4c-1 cube ${i}: covered, reached from «Vista d'insieme»`);
          await page.locator('[data-scene-reset]').click();
          await page.waitForTimeout(1300);
          pt = await pointOn(c);
        }
        expect(pt, `cube ${i} has no visible point`).not.toBeNull();
        await page.mouse.click(pt!.x, pt!.y);
      }
      else await c.press('Enter'); // focus + Enter
      await expect(c).toHaveAttribute('aria-pressed', 'true');
      expect(await viewOf(page)).toBe('article');
      await expect(page.locator('[data-f="link"]')).toHaveText((await c.getAttribute('data-title'))!);
      await page.waitForTimeout(1300); // camera transition 1.2 s
      views.add(await camOf(page));
      // Faces render in 3D: a top and at least one visible side, the column at its reading time.
      expect(await c.evaluate((el) => {
        const g = document.querySelector(`.x-cube[data-n="${(el as HTMLElement).dataset.n}"]`)!;
        return g.classList.contains('hot') && !!g.querySelector('.x-top')!.getAttribute('d') && [...g.querySelectorAll<SVGElement>('.x-side')].some((s) => s.style.display !== 'none');
      })).toBe(true);
    }
    expect(views.size).toBe(to - from); // one camera per article
    await page.locator('[data-scene-reset]').click();
    expect(await viewOf(page)).toBe('iso');
  });
  test(`F4c-1 · from the overview every cube can be pressed · ${theme}`, async ({ page }) => {
    await open(page, theme, 1280, 'off');
    const cubes = page.locator('.h-cube'), n = await cubes.count();
    for (let i = 0; i < n; i++) expect(await pointOn(cubes.nth(i)), `cube ${i} is covered in the overview`).not.toBeNull();
  });
  test(`F4c-1 · one camera per article, over all of them · ${theme}`, async ({ page }) => {
    await open(page, theme, 1280, 'off'); // no flight to wait for
    const cubes = page.locator('.h-cube'), n = await cubes.count(), views = new Set<string>();
    for (let i = 0; i < n; i++) {
      await cubes.nth(i).press('Enter');
      await expect(cubes.nth(i)).toHaveAttribute('aria-pressed', 'true');
      await page.waitForTimeout(60);
      views.add(await camOf(page));
    }
    expect(n).toBeGreaterThan(0);
    expect(views.size).toBe(n);
  });
}

test('F4c-2 · card keeps its styling; content swap ≤ 2000 ms', async ({ page }) => {
  await open(page, 'neon-viola');
  const styleOf = () => page.locator('[data-feature]').evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.borderTopColor, s.borderTopWidth, s.borderRadius, s.paddingTop, s.paddingLeft, s.marginTop].join('|');
  });
  const before = await styleOf();
  const target = page.locator('.h-cube').nth(2);
  const title = (await target.getAttribute('data-title'))!;
  const ms = await page.evaluate(async () => {
    const body = document.querySelector('.feature-body')!;
    const t0 = performance.now();
    (document.querySelectorAll<HTMLButtonElement>('.h-cube')[2]).click();
    // Wait until the swap sequence is over: no running animation left on the card body.
    for (;;) {
      await new Promise((r) => requestAnimationFrame(r));
      if (body.getAnimations().length === 0 && performance.now() - t0 > 50) return performance.now() - t0;
      if (performance.now() - t0 > 5000) return Infinity;
    }
  });
  expect(ms).toBeLessThanOrEqual(2000);
  await expect(page.locator('[data-f="link"]')).toHaveText(title);
  expect(await page.locator('.feature-body').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await styleOf()).toBe(before);
});

test('F4c-4 · up to 6 posts: one page, no arrows, no inner scrollbar, axe clean', async ({ page }) => {
  await open(page, 'neon-viola');
  const items = page.getByRole('list').filter({ has: page.locator('.tile') }).getByRole('listitem');
  const n = await items.count();
  test.skip(n > 6, 'covered by the dev fixture');
  await expect(page.locator('[data-pager-next]')).toBeHidden();
  await expect(page.locator('[data-pager-prev]')).toBeHidden();
  const ov = await page.locator('.tiles').evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(ov).toBeLessThanOrEqual(0);
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

for (const width of [390, 820, 1280]) {
  test(`F4c-20 · order title → scene → card at ${width}px`, async ({ page }) => {
    await open(page, 'neon-viola', width);
    const t = (await page.locator('.hero-text').boundingBox())!;
    const s = (await page.locator('[data-scene]').boundingBox())!;
    const c = (await page.locator('[data-feature]').boundingBox())!;
    if (width >= 1008) { // 56rem at 18px root: scene beside the title block
      expect(s.x).toBeGreaterThanOrEqual(t.x + t.width - 1);
      expect(s.y).toBeLessThan(t.y + t.height); // vertical overlap = side by side
    } else {
      expect(s.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
    }
    expect(c.y).toBeGreaterThanOrEqual(s.y + s.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('F4c-21/51 · watermark ghost cubes = 49 − posts, inert, hidden from assistive tech', async ({ page }) => {
  await open(page, 'neon-viola');
  const posts = await page.locator('.h-cube').count();
  await expect(page.locator('.x-ghost')).toHaveAttribute('data-count', String(49 - posts)); // one merged layer of tiles
  expect(await page.locator('.x-ghost').evaluateAll((els) => els.every((e) => e.closest('[aria-hidden="true"]') && !e.querySelector('[tabindex], [role]') && !e.hasAttribute('tabindex') && !e.hasAttribute('role')))).toBe(true);
  // No-JS picture: the CSS lattice keeps the same count, hidden.
  await expect(page.locator('.gh')).toHaveCount(49 - posts);
  expect(await page.locator('.decor').getAttribute('aria-hidden')).toBe('true');
  await expect(page.locator('.cam')).toBeHidden();
});

test('no JS: scene is decoration, all posts listed, no arrows', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4329' });
  const page = await ctx.newPage();
  await page.goto('/');
  expect(await page.locator('[data-scene]').getAttribute('aria-hidden')).toBe('true');
  expect(await page.locator('.cube').evaluateAll((els) => els.every((e) => (e as HTMLElement).tabIndex === -1))).toBe(true);
  const tiles = page.locator('.tile');
  for (let i = 0; i < (await tiles.count()); i++) await expect(tiles.nth(i)).toBeVisible();
  await ctx.close();
});

// F4c-38 (author 2026-12-07): with a column selected, the walls of the other columns no longer sink into the background
// in any theme. Contrast against the page background, read from the rendered colours: ≥ 1.5:1 (before: 1.12–1.25 on the
// dark themes, lightened; 1.26 on ambra, darkened).
const lum = (c: number[]) => { const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const theme of THEMES) {
  test(`F4c-38/42 · unselected columns keep visible walls · ${theme}`, async ({ page }) => {
    await open(page, theme);
    await page.locator('.h-cube').nth(1).press('Enter');
    await expect(page.locator('[data-scene]')).toHaveAttribute('data-view', 'article');
    await page.waitForTimeout(1400); // camera flight 1.2 s
    const r = await page.evaluate(() => {
      // Resolve any CSS colour to sRGB 0..1 through a canvas.
      const cx = document.createElement('canvas').getContext('2d')!;
      const rgb = (c: string) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255); };
      const bg = rgb(getComputedStyle(document.body).backgroundColor);
      const walls = [...document.querySelectorAll<SVGElement>('.scene .x-cube:not(.hot) .x-side')]
        .filter((w) => w.style.display !== 'none').map((w) => rgb(getComputedStyle(w).fill));
      return { bg, walls };
    });
    expect(r.walls.length).toBeGreaterThan(0);
    const min = Math.min(...r.walls.map((w) => ratio(w, r.bg)));
    console.log(`F4c-38 ${theme} min wall contrast vs background:`, min.toFixed(2), `(${r.walls.length} walls)`);
    expect(min).toBeGreaterThanOrEqual(1.5);
  });
}

// F4c-51 (author 2026-12-07): the home scene runs on the shared engine; one finger and the wheel stay with the page.
const stageCam = (page: Page) => page.locator('[data-scene] .x3d-stage').evaluate((s: HTMLElement) => ({
  az: Number(s.dataset.az), tilt: Number(s.dataset.tilt), zoom: Number(s.dataset.zoom), pan: s.dataset.pan!.split(' ').map(Number),
}));
test('F4c-51 · engine scene: relief floor, level tops, no links; mouse drag pans, wheel scrolls the page, Ctrl+wheel zooms, pad steps', async ({ page }) => {
  await open(page, 'neon-viola');
  const info = await page.evaluate(() => ({
    quads: document.querySelectorAll('[data-scene] .x-floor .x-quad').length,
    lines: document.querySelectorAll('[data-scene] .x-floor .x-line').length,
    links: document.querySelectorAll('[data-scene] .x-links > *').length,
    tops: [...document.querySelectorAll<HTMLElement>('.h-cube')].map((b) => [b.dataset.lv, document.querySelector<SVGGElement>(`.x-cube[data-n="${b.dataset.n}"]`)!.style.getPropertyValue('--top')]),
  }));
  console.log('F4c-51 scene:', JSON.stringify(info));
  expect(info.quads).toBeGreaterThan(3);
  expect(info.lines).toBeGreaterThan(3);
  expect(info.links).toBe(0);
  const face = { 'per-chiunque': 'var(--face1)', tecnico: 'var(--face2)', scavare: 'var(--face3)' } as Record<string, string>;
  for (const [lv, top] of info.tops) expect(top).toBe(face[lv!]);
  const box = (await page.locator('[data-scene]').boundingBox())!;
  const x = box.x + box.width * 0.5, y = box.y + box.height * 0.85;
  const c0 = await stageCam(page);
  // Wheel without Ctrl: the page scrolls, the camera does not move.
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await stageCam(page)).toEqual(c0);
  await page.evaluate(() => scrollTo(0, 0));
  // Ctrl+wheel: zoom.
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -200); await page.keyboard.up('Control');
  const c1 = await stageCam(page);
  expect(c1.zoom).toBeGreaterThan(c0.zoom);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // Left drag on the floor: pan.
  const p = (await page.locator('[data-scene]').boundingBox())!;
  const px = p.x + p.width * 0.15, py = p.y + p.height * 0.5;
  await page.mouse.move(px, py); await page.mouse.down(); await page.mouse.move(px + 50, py - 20, { steps: 6 }); await page.mouse.up();
  const c2 = await stageCam(page);
  expect(c2.pan[0] - c1.pan[0]).toBeCloseTo(50, 0);
  expect(c2.pan[1] - c1.pan[1]).toBeCloseTo(-20, 0);
  await expect(page.locator('.h-cube[aria-pressed="true"]')).toHaveCount(0);
  // View pad: open, rotate 15°, tilt +5°.
  await page.click('[data-scene] .x3d-pad-toggle');
  await page.click('[data-scene] [data-cam="rot+"]'); await page.click('[data-scene] [data-cam="tilt+"]');
  const c3 = await stageCam(page);
  expect(c3.az).toBeCloseTo(c2.az + 15, 2);
  expect(c3.tilt).toBeCloseTo(c2.tilt + 5, 2);
  // Vista d'insieme resets the view.
  await page.click('[data-scene-reset]');
  expect(await stageCam(page)).toEqual({ az: 45, tilt: c0.tilt, zoom: 1, pan: [0, 0] });
});

test('F4c-51 · touch: one finger leaves the scene alone (the page scrolls), two fingers twist, tilt and pinch; a tap selects', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://localhost:4329', hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'off'); } catch {} });
  await page.goto('/', { waitUntil: 'networkidle' });
  const cdp = await ctx.newCDPSession(page);
  const touch = async (frames: { x: number; y: number }[][]) => {
    const tp = (f: { x: number; y: number }[]) => f.map((p, i) => ({ ...p, id: i + 1 }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(frames[0]) });
    for (const f of frames.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(f) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const steps = (n: number, f: (k: number) => { x: number; y: number }[]) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  await page.locator('[data-scene]').scrollIntoViewIfNeeded();
  const b = (await page.locator('[data-scene]').boundingBox())!;
  const mx = b.x + b.width / 2, my = b.y + b.height / 2;
  const c0 = await stageCam(page), s0 = await page.evaluate(() => scrollY);
  // One finger up by 120 px over the scene: the page scrolls, the camera stays.
  await touch(steps(10, (k) => [{ x: mx, y: my + 60 - 120 * k }]));
  await page.waitForTimeout(300);
  const s1 = await page.evaluate(() => scrollY);
  console.log('F4c-51 one finger: scroll', s0, '→', s1);
  expect(s1).toBeGreaterThan(s0 + 40);
  expect(await stageCam(page)).toEqual(c0);
  // Two fingers twist 30°: rotate; then move down together: tilt; then spread: zoom.
  const b2 = (await page.locator('[data-scene]').boundingBox())!;
  const cx = b2.x + b2.width / 2, cy = b2.y + b2.height / 2, R = 60;
  await touch(steps(10, (k) => { const a = (k * 30 * Math.PI) / 180; return [{ x: cx - R * Math.cos(a), y: cy - R * Math.sin(a) }, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }]; }));
  const c1 = await stageCam(page);
  expect(c1.az).toBeCloseTo(c0.az - 30, 0);
  const s2 = await page.evaluate(() => scrollY);
  await touch(steps(8, (k) => [{ x: cx - R, y: cy - 20 + 40 * k }, { x: cx + R, y: cy - 20 + 40 * k }]));
  const c2 = await stageCam(page);
  expect(c2.tilt).toBeCloseTo(c1.tilt + 10, 0);
  expect(await page.evaluate(() => scrollY)).toBe(s2); // two fingers do not scroll the page
  await touch(steps(8, (k) => [{ x: cx - 40 - 40 * k, y: cy }, { x: cx + 40 + 40 * k, y: cy }]));
  const c3 = await stageCam(page);
  console.log('F4c-51 touch:', JSON.stringify([c0, c1, c2, c3]));
  expect(c3.zoom).toBeCloseTo(c2.zoom * 2, 1);
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
  await expect(page.locator('.h-cube[aria-pressed="true"]')).toHaveCount(0);
  // A tap on a cube still selects it.
  await page.click('[data-scene-reset]');
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // the engine redraws on the next frame
  const pt = await page.evaluate(() => {
    for (const g of document.querySelectorAll('[data-scene] .x-cube')) {
      const r = g.querySelector('.x-top')!.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (document.elementFromPoint(x, y)?.closest('.x-cube') === g) return { x, y };
    }
    return null;
  });
  expect(pt).not.toBeNull();
  await page.touchscreen.tap(pt!.x, pt!.y);
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-view', 'article');
  await ctx.close();
});

test('F4c-51 · Tab order stays newest first whatever the camera does; focus shows on the painted cube', async ({ page }) => {
  await open(page, 'neon-viola');
  const order = () => page.locator('.h-cube').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.iso));
  const o0 = await order();
  expect(o0).toEqual([...o0].sort().reverse());
  await page.click('[data-scene] .x3d-pad-toggle');
  for (let i = 0; i < 6; i++) await page.click('[data-scene] [data-cam="rot+"]'); // 90°: the depth order changes
  await page.waitForTimeout(1300);
  expect(await order()).toEqual(o0);
  await page.locator('.h-cube').first().focus();
  const n = await page.locator('.h-cube').first().getAttribute('data-n');
  await expect(page.locator(`.x-cube[data-n="${n}"]`)).toHaveClass(/kfocus/);
  await expect(page.locator('.x-cube.kfocus')).toHaveCount(1);
  // The painted cubes are graphics: no role, no focus, hidden from assistive tech.
  expect(await page.locator('.x-cube').evaluateAll((els) => els.every((e) => e.getAttribute('aria-hidden') === 'true' && !e.hasAttribute('tabindex')))).toBe(true);
});
