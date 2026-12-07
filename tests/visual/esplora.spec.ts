import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { dijkstra, pathTo, spreadActivation, type Adj } from '../../src/lib/graph/algo.ts';

// Esplora 3D stage on the built site (spec F4c-d): F4c-14, 15, 17, 18, 24, 27, 28, 29, 30 and F4c-16 below 6 nodes;
// second revision: F4c-43…46.
// F4c-16 at 6+ nodes runs on the dev fixture (esplora-fixture.spec.ts).
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, opts: { theme?: string; motion?: 'on' | 'off'; w?: number; h?: number } = {}) {
  await page.setViewportSize({ width: opts.w ?? 1280, height: opts.h ?? 800 });
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [opts.theme ?? 'neon-viola', opts.motion ?? 'off']);
  await page.goto('/esplora/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}
// Wait until the drawing is still: fonts and layout changes resize the stage and redraw the scene.
async function settle(page: Page) {
  await page.evaluate(() => new Promise<void>((done) => {
    let last = '', same = 0;
    const tick = () => {
      const now = [...document.querySelectorAll<HTMLElement>('.x-cube')].map((c) => c.dataset.sx + ',' + c.dataset.sy).join('|');
      same = now === last ? same + 1 : 0; last = now;
      if (same >= 4) done(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
}
// Click a cube where it is actually visible: the centre of its box can be covered by a taller neighbour
// (same finding as the home scene, F4c-b).
async function clickCube(page: Page, id: string) {
  await settle(page);
  const pt = await page.evaluate((id) => {
    const g = document.querySelector(`.x-cube[data-id="${id}"]`)!, r = g.getBoundingClientRect();
    for (let fy = 0.15; fy < 1; fy += 0.1) for (let fx = 0.15; fx < 1; fx += 0.1) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy;
      if (document.elementFromPoint(x, y)?.closest('.x-cube') === g) return [x, y];
    }
    return null;
  }, id);
  expect(pt, `no visible point on ${id}`).not.toBeNull();
  await page.mouse.click(pt![0], pt![1]);
}
type MapData = { nodes: { id: string; publishedAt: number | null }[]; edges: { a: string; b: string; distance: number; derived: boolean }[]; spread: { threshold: number } };
const mapData = (page: Page) => page.evaluate(() => JSON.parse(document.getElementById('map-data')!.textContent!)) as Promise<MapData>;
const adjOf = (d: MapData): Adj => {
  const adj: Adj = new Map(d.nodes.map((n) => [n.id, []]));
  for (const e of d.edges) { adj.get(e.a)!.push({ to: e.b, w: e.distance }); adj.get(e.b)!.push({ to: e.a, w: e.distance }); }
  return adj;
};
const heights = (page: Page) => page.$$eval('.x-cube', (els) => Object.fromEntries(els.map((e) => [(e as HTMLElement).dataset.id!, Number((e as HTMLElement).dataset.h)])));
// Strictly ordered by activation ⇒ strictly ordered by height (ties allowed only for equal activation).
function expectMonotonic(act: Map<string, number>, h: Record<string, number>) {
  const ids = [...act.keys()];
  for (const a of ids) for (const b of ids) if ((act.get(a) ?? 0) > (act.get(b) ?? 0) + 1e-9) expect(h[a], `${a} vs ${b}`).toBeGreaterThan(h[b]);
}

for (const theme of THEMES) {
  test(`F4c-14/27 · cubes on the relief mesh, curved links (authored lit, tags faint) · ${theme}`, async ({ page }, info) => {
    await open(page, { theme });
    const d = await mapData(page);
    await expect(page.locator('.x-cube')).toHaveCount(d.nodes.length);
    const m = await page.evaluate(() => {
      const op = (s: string) => [...document.querySelectorAll<SVGElement>(s)].map((e) => Number(e.getAttribute('stroke-opacity') ?? e.getAttribute('fill-opacity')));
      const st = (s: string) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { o: Number(c.opacity), w: parseFloat(c.strokeWidth) }; };
      const curved = [...document.querySelectorAll('.x-link .x-stroke')].every((p) => (p.getAttribute('d')!.match(/L/g) ?? []).length >= 20);
      return { lines: op('.x-line'), quads: [...document.querySelectorAll('.x-quad')].reduce((n, e) => n + (e.getAttribute('d')!.match(/M/g) ?? []).length, 0), // quads of one opacity share a path
        floorPaths: document.querySelectorAll('.x-quad, .x-line').length, authored: st('.x-link.authored .x-stroke'), tag: st('.x-link.tag .x-stroke'),
        halo: document.querySelectorAll('.x-link.authored .x-halo').length, curved };
    });
    // Borderless: the mesh fades to (almost) nothing at its edge, opaque in the middle.
    expect(Math.min(...m.lines)).toBeLessThan(0.05);
    expect(Math.max(...m.lines)).toBeGreaterThan(0.4);
    expect(m.quads).toBeGreaterThan(81);
    expect(m.floorPaths).toBeLessThanOrEqual(60); // F4c-41: one path per opacity step, not one per piece
    expect(m.curved).toBe(true);
    const authored = d.edges.filter((e) => !e.derived).length, tags = d.edges.length - authored;
    expect(m.halo).toBe(authored);
    if (authored && tags) {
      expect(m.authored!.o).toBeGreaterThan(m.tag!.o);
      expect(m.authored!.w).toBeGreaterThan(m.tag!.w);
    }
    await page.screenshot({ path: info.outputPath(`esplora-${theme}.png`) });
  });
}

test('F4c-15 · click: the view flies to the cube; heights follow spreading activation; path lit in Dijkstra order', async ({ page }) => {
  await open(page);
  const d = await mapData(page), adj = adjOf(d);
  const src = 'p:lo-stesso-fiume';
  const z0 = await page.locator('.x3d-stage').getAttribute('data-zoom');
  await clickCube(page, src);
  await expect(page.locator(`.x-cube[data-id="${src}"]`)).toHaveAttribute('aria-pressed', 'true');
  const act = spreadActivation(adj, [src], { decay: 0.6, steps: 3, threshold: d.spread.threshold });
  for (const n of d.nodes) if (!act.has(n.id)) act.set(n.id, 0);
  const h = await heights(page);
  console.log('F4c-15 activation', JSON.stringify([...act]), 'heights', JSON.stringify(h));
  expectMonotonic(act, h);
  // The camera is centred on the chosen cube.
  const c = await page.locator(`.x-cube[data-id="${src}"]`).evaluate((e) => ({ x: +(e as HTMLElement).dataset.sx!, y: +(e as HTMLElement).dataset.sy!, w: e.ownerSVGElement!.getBoundingClientRect().width }));
  expect(Math.abs(c.x - c.w / 2)).toBeLessThan(c.w * 0.08);
  expect(z0).not.toBeNull();
  // Path: Cammino, then two cubes; the lit links carry steps in walking order.
  await page.click('[data-act="path"]');
  const [a, b] = ['p:il-test-che-puo-fallire', 'p:riemann-e-le-macchine'];
  await clickCube(page, a);
  await clickCube(page, b);
  const want = pathTo(dijkstra(adj, a, b), a, b)!;
  const lit = await page.$$eval('.x-link.lit', (els) => els.map((e) => ({ a: (e as HTMLElement).dataset.a!, b: (e as HTMLElement).dataset.b!, step: Number((e as HTMLElement).dataset.step) })).sort((x, y) => x.step - y.step));
  console.log('F4c-15 path', want.join(' → '));
  expect(lit.length).toBe(want.length - 1);
  lit.forEach((l, i) => expect([l.a, l.b].sort()).toEqual([want[i], want[i + 1]].sort()));
  await expect(page.locator('.x3d-pane').first()).toContainText(`${want.length - 1} passi`);
});

// The most recent article: where the levers start when nothing is selected (F4c-44).
const startOf = (d: MapData) => d.nodes.filter((n) => n.publishedAt != null).sort((a, b) => b.publishedAt! - a.publishedAt! || (a.id < b.id ? -1 : 1))[0].id;

// F4c-16 «equal heights at rest» was superseded on 2026-12-07 (F4c-44): below 6 nodes the heights at rest follow the
// levers' activation from the most recent article. Still no metric encoding: one top colour, no bridge.
test('F4c-16/44 · below 6 nodes: no metric encoding; heights at rest follow the activation from the most recent article', async ({ page }) => {
  await open(page);
  const d = await mapData(page);
  test.skip(d.nodes.length >= 6, 'site has 6+ nodes: covered by the fixture test');
  const src = startOf(d);
  expectMonotonic(spreadActivation(adjOf(d), [src], { decay: 0.6, steps: 3, threshold: d.spread.threshold }), await heights(page));
  await expect(page.locator(`.x-cube[data-id="${src}"]`)).toHaveClass(/origin/);
  const tops = await page.$$eval('.x-top', (els) => [...new Set(els.map((e) => getComputedStyle(e).fill))]);
  expect(tops.length).toBe(1);
  await expect(page.locator('.x-bridge')).toHaveCount(0);
});

test('F4c-24 · persistence and steps change the heights as spreading activation does', async ({ page }) => {
  await open(page);
  const d = await mapData(page), adj = adjOf(d), src = 'p:il-test-che-puo-fallire';
  await clickCube(page, src);
  const before = await heights(page);
  for (const [decay, steps] of [[0.9, 5], [0.2, 1]] as const) {
    await page.locator('#x-decay').fill(String(decay));
    await page.locator('#x-steps').fill(String(steps));
    const h = await heights(page);
    const act = spreadActivation(adj, [src], { decay, steps, threshold: d.spread.threshold });
    for (const n of d.nodes) if (!act.has(n.id)) act.set(n.id, 0);
    expectMonotonic(act, h);
    expect(h).not.toEqual(before);
  }
});

const curlAnim = `document.getAnimations().find((a) => a.effect.target?.classList?.contains('reader-curl'))`;
test('F4c-17/46 · no page scroll; panels turn with the reader\'s curl', async ({ page }) => {
  await open(page, { motion: 'on' });
  const s = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  expect(s.sh).toBe(s.ih);
  expect(s.sw).toBe(s.iw);
  await page.click('[data-act="pnext"]');
  await page.waitForFunction(`!!(${curlAnim})`);
  const t = await page.evaluate(`(() => { const a = ${curlAnim}, tm = a.effect.getTiming(), o = document.querySelector('.reader-curl'),
    leaf = o.querySelector('.reader-leaf'), box = document.querySelector('.x3d-leaf').getBoundingClientRect(), r = o.getBoundingClientRect();
    return { dur: Number(tm.duration), easing: tm.easing, back: !!o.querySelector('.rc-paper'), clip: getComputedStyle(leaf).clipPath,
      leaf: leaf.classList.contains('x3d-leaf'), ids: leaf.querySelectorAll('[id]').length, over: Math.abs(r.left - box.left) + Math.abs(r.top - box.top) + Math.abs(r.width - box.width) }; })()`) as
    { dur: number; easing: string; back: boolean; clip: string; leaf: boolean; ids: number; over: number };
  console.log('F4c-46 Esplora curl:', JSON.stringify(t));
  expect(t.dur).toBeGreaterThanOrEqual(1000);
  expect(t.dur).toBeLessThanOrEqual(1300);
  expect(t.easing).not.toBe('linear');
  expect(t.back).toBe(true);
  expect(t.clip).toContain('polygon');
  expect(t.leaf).toBe(true); // the leaf is a copy of the panel
  expect(t.ids).toBe(0); // the copy duplicates no id
  expect(t.over).toBeLessThan(2); // and lies exactly over it
  await expect(page.locator('.x3d-pnav-label')).toContainText('Da dove cominciare · 2/');
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  // Back: the previous panel uncurls onto the current one.
  await page.click('[data-act="pprev"]');
  await page.waitForFunction(() => !!document.querySelector('.reader-curl'));
  await expect(page.locator('.x3d-pnav-label')).toContainText('Da dove cominciare · 2/'); // still showing until the turn lands
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  await expect(page.locator('.x3d-pnav-label')).toContainText('Cubo · 1/');
  // Movimento off ends a turn at once, on the target panel.
  await page.click('[data-act="pnext"]');
  await page.waitForFunction(() => !!document.querySelector('.reader-curl'));
  await page.evaluate(() => { document.documentElement.dataset.motion = 'off'; });
  await page.waitForFunction(() => !document.querySelector('.reader-curl'), undefined, { timeout: 300 });
  await expect(page.locator('.x3d-pnav-label')).toContainText('Da dove cominciare · 2/');
  // With motion off a turn is instant: no curl at all.
  await page.click('[data-act="pnext"]');
  expect(await page.locator('.reader-curl').count()).toBe(0);
  await expect(page.locator('.x3d-pnav-label')).toContainText('Relazioni · 3/');
  // The server-rendered order table is now in the panel (moved, not copied).
  await expect(page.locator('.x3d-pane[data-pane-src="order"] table')).toHaveCount(1);
  await expect(page.locator('.explore table')).toHaveCount(0);
});

test('F4c-46 · a sideways drag on the panel takes the page; release past half turns it, a short drag returns it', async ({ page }) => {
  await open(page, { motion: 'on' });
  const r = (await page.locator('.x3d-leaf').boundingBox())!;
  const y = r.y + r.height * 0.7, x0 = r.x + r.width - 8;
  // Short, slow drag: the fold follows, then the page falls back.
  await page.mouse.move(x0, y);
  await page.mouse.down();
  await page.mouse.move(x0 - r.width * 0.25, y, { steps: 8 });
  const q1 = await page.evaluate(() => Number(document.querySelector<HTMLElement>('.reader-curl')?.dataset.q));
  await page.waitForTimeout(150); // hold still: no flick
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  await expect(page.locator('.x3d-pnav-label')).toContainText('Cubo · 1/');
  // Long drag: the page turns.
  await page.mouse.move(x0, y);
  await page.mouse.down();
  await page.mouse.move(x0 - r.width * 0.75, y, { steps: 10 });
  const q2 = await page.evaluate(() => Number(document.querySelector<HTMLElement>('.reader-curl')?.dataset.q));
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  console.log('F4c-46 drag q at 25% / 75% of the width:', q1, q2);
  expect(q1).toBeGreaterThan(0.15);
  expect(q1).toBeLessThan(0.35);
  expect(q2).toBeGreaterThan(0.65);
  await expect(page.locator('.x3d-pnav-label')).toContainText('Da dove cominciare · 2/');
  // A drag from the middle of the text selects it: no page taken.
  await page.mouse.move(r.x + r.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 2 - 120, y, { steps: 6 });
  expect(await page.locator('.reader-curl').count()).toBe(0);
  await page.mouse.up();
});

test('F4c-46 · the curl code exists once in the source, shared by the reader and Esplora', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|astro|js|mjs)$/.test(f)).map((f) => join('src', f));
  const defs = files.filter((f) => /function curlDraw\b/.test(readFileSync(f, 'utf8')));
  expect(defs).toEqual([join('src', 'scripts', 'curl.ts')]);
  const users = files.filter((f) => /from '[./]+(scripts\/)?curl'/.test(readFileSync(f, 'utf8'))).sort();
  expect(users).toEqual([join('src', 'pages', 'p', '[...slug].astro'), join('src', 'scripts', 'explore3d.ts')].sort());
});

test('F4c-18 · equivalent list in the DOM; arrow keys move to neighbours; no axe violations', async ({ page }) => {
  await open(page);
  const d = await mapData(page);
  await expect(page.locator('.x3d-equiv li')).toHaveCount(d.nodes.length);
  const first = page.locator('.x-cube').first();
  await first.focus();
  const id0 = await first.getAttribute('data-id');
  const seen = new Set([id0]);
  for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) {
    await page.keyboard.press(k);
    seen.add(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.id ?? null));
  }
  seen.delete(null);
  expect(seen.size).toBeGreaterThan(1); // focus moved across cubes
  await page.keyboard.press('Enter');
  await expect(page.locator('.x-cube[aria-pressed="true"]')).toHaveCount(1);
  const axe = await new AxeBuilder({ page }).include('[data-x3d]').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test('F4c-28 · rotation only by buttons; zoom by buttons and wheel, clamped', async ({ page }) => {
  await open(page);
  const stage = page.locator('.x3d-stage');
  const az = async () => Number(await stage.getAttribute('data-az'));
  const zoom = async () => Number(await stage.getAttribute('data-zoom'));
  const a0 = await az();
  await page.click('[data-act="rotr"]');
  expect(await az()).toBe(a0 + 90);
  await page.click('[data-act="rotl"]');
  await page.click('[data-act="rotl"]');
  expect(await az()).toBe(a0 - 90);
  // Dragging on the stage does not rotate.
  const r = (await stage.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down(); await page.mouse.move(r.x + r.width / 2 + 200, r.y + r.height / 2, { steps: 5 }); await page.mouse.up();
  expect(await az()).toBe(a0 - 90);
  const z0 = await zoom();
  await page.click('[data-act="zin"]');
  expect(await zoom()).toBeCloseTo(z0 * 1.25, 3);
  await page.click('[data-act="zout"]');
  expect(await zoom()).toBeCloseTo(z0, 3);
  // Wheel over the floor, below the levers panel (the wheel is ignored over it; with the «Parte da» line, F4c-44, the
  // panel reaches 40% of the stage height on the runner).
  await page.mouse.move(r.x + r.width * 0.55, r.y + r.height * 0.75);
  expect(await page.evaluate(([x, y]) => !document.elementFromPoint(x, y)?.closest('.x3d-levers'), [r.x + r.width * 0.55, r.y + r.height * 0.75])).toBe(true);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(100);
  expect(await zoom()).toBeGreaterThan(z0);
  for (let i = 0; i < 30; i++) await page.mouse.wheel(0, -400);
  await page.waitForTimeout(100);
  expect(await zoom()).toBeLessThanOrEqual(2.8);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 400);
  await page.waitForTimeout(100);
  expect(await zoom()).toBeGreaterThanOrEqual(0.55);
});

test('F4c-29 · the levers panel moves with mouse, touch-style pointer and keyboard, and stays in the stage', async ({ page }) => {
  await open(page);
  const lev = page.locator('.x3d-levers'), grip = page.locator('.x3d-grip');
  const box = async () => (await lev.boundingBox())!;
  const st = (await page.locator('.x3d-stage').boundingBox())!;
  const b0 = await box(), g = (await grip.boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(g.x + 220, g.y + 260, { steps: 6 });
  await page.mouse.up();
  const b1 = await box();
  expect(b1.x - b0.x).toBeGreaterThan(150);
  expect(b1.y - b0.y).toBeGreaterThan(200);
  // Far outside: clamped to the stage.
  await page.mouse.move(b1.x + 20, b1.y + 20);
  await page.mouse.down();
  await page.mouse.move(st.x + st.width + 500, st.y - 500, { steps: 6 });
  await page.mouse.up();
  const b2 = await box();
  expect(b2.x + b2.width).toBeLessThanOrEqual(st.x + st.width + 0.5);
  expect(b2.y).toBeGreaterThanOrEqual(st.y - 0.5);
  // Keyboard on the handle.
  await grip.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  const b3 = await box();
  expect(b3.y - b2.y).toBeCloseTo(16, 0);
  expect(b2.x - b3.x).toBeCloseTo(16, 0);
  // The sliders still work after moving.
  await page.locator('#x-steps').fill('4');
  await expect(page.locator('#o-x-steps')).toHaveText('4');
});

for (const [w, h] of [[390, 844], [820, 1180]]) {
  test(`F4c-30 · below 980 px: readable and navigable, no scroll, no overflow · ${w}`, async ({ page }, info) => {
    await open(page, { w, h });
    const fits = () => page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
    let s = await fits();
    expect(s.sh).toBe(s.ih);
    expect(s.sw).toBe(s.iw);
    await expect(page.locator('.x3d-panels')).toBeHidden();
    await page.click('[data-act="sheet"]');
    await expect(page.locator('.x3d-panels')).toBeVisible();
    // Every panel: its text is inside the viewport (the leaf scrolls inside, the page does not).
    for (let i = 0; i < 4; i++) {
      const r = await page.locator('.x3d-leaf').boundingBox();
      expect(r!.x).toBeGreaterThanOrEqual(0);
      expect(r!.x + r!.width).toBeLessThanOrEqual(w + 0.5);
      expect(r!.y + r!.height).toBeLessThanOrEqual(h);
      const pane = page.locator('.x3d-pane:not([hidden])');
      const fs = await pane.evaluate((e) => parseFloat(getComputedStyle(e.querySelector('p, li, td, h2') ?? e).fontSize));
      expect(fs).toBeGreaterThanOrEqual(13);
      await page.click('[data-act="pnext"]');
    }
    s = await fits();
    expect(s.sh).toBe(s.ih);
    expect(s.sw).toBe(s.iw);
    await page.screenshot({ path: info.outputPath(`sheet-${w}.png`) });
    await page.keyboard.press('Escape');
    await expect(page.locator('.x3d-panels')).toBeHidden();
    // Tapping a cube opens its details.
    await clickCube(page, (await page.locator('.x-cube').first().getAttribute('data-id'))!);
    await expect(page.locator('.x3d-panels')).toBeVisible();
    await expect(page.locator('.x3d-pane').first()).toContainText('ordine di lettura');
  });
}

test('No JS: the static map, tables and relations are all there', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto('/esplora/');
  await expect(page.locator('#map-svg')).toBeVisible();
  await expect(page.locator('.explore table').first()).toBeVisible();
  await expect(page.locator('.x3d-app')).toBeHidden();
  await ctx.close();
});

test('F4c-36 · pinch: two fingers zoom towards their midpoint, within the button limits; a pinch is not a tap', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://localhost:4329', hasTouch: true, viewport: { width: 820, height: 1180 } });
  const page = await ctx.newPage();
  await open(page, { w: 820, h: 1180 });
  const cdp = await ctx.newCDPSession(page);
  const st = (await page.locator('.x3d-stage').boundingBox())!;
  const cx = st.x + st.width / 2, cy = st.y + st.height / 2;
  const pts = (d: number) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
  const pinch = async (d0: number, d1: number) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(d0) });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d0 + ((d1 - d0) * i) / 8) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const zoom = async () => Number(await page.locator('.x3d-stage').getAttribute('data-zoom') ?? 1);
  const az0 = await page.locator('.x3d-stage').getAttribute('data-az');
  const z0 = await zoom();
  await pinch(60, 120); // fingers twice as far apart
  const z1 = await zoom();
  console.log('F4c-36 zoom before/after a ×2 spread:', z0, z1);
  expect(z1 / z0).toBeGreaterThan(1.9);
  expect(z1 / z0).toBeLessThan(2.1);
  await pinch(60, 600); // far beyond the limit
  expect(await zoom()).toBeCloseTo(2.8, 2);
  await pinch(300, 20);
  expect(await zoom()).toBeCloseTo(0.55, 2);
  // No cube was selected by the pinches, and the view did not rotate.
  await expect(page.locator('.x-cube[aria-pressed="true"]')).toHaveCount(0);
  expect(await page.locator('.x3d-stage').getAttribute('data-az')).toBe(az0);
  // The page itself is not zoomed by the browser (the stage handles the gesture).
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
  await ctx.close();
});

test('F4c-37 · the levers panel position is remembered across visits and stays inside a different window', async ({ page }) => {
  await open(page);
  const lev = page.locator('.x3d-levers'), grip = page.locator('.x3d-grip');
  const g = (await grip.boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(g.x + 300, g.y + 200, { steps: 6 });
  await page.mouse.up();
  const rel = async () => page.evaluate(() => {
    const s = document.querySelector('.x3d-stage')!.getBoundingClientRect(), b = document.querySelector('.x3d-levers')!.getBoundingClientRect();
    return { x: b.left - s.left, y: b.top - s.top, fx: (b.left - s.left) / (s.width - b.width), fy: (b.top - s.top) / (s.height - b.height), inside: b.left >= s.left - 0.5 && b.right <= s.right + 0.5 && b.top >= s.top - 0.5 && b.bottom <= s.bottom + 0.5 };
  });
  const before = await rel();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('x3d-levers') || 'null'));
  expect(saved).not.toBeNull();
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  await settle(page);
  const after = await rel();
  console.log('F4c-37 levers before/after reload:', JSON.stringify(before), JSON.stringify(after));
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  // Another window size: same fraction of the free space, still inside the stage.
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  await settle(page);
  const big = await rel();
  expect(big.inside).toBe(true);
  expect(Math.abs(big.fx - before.fx)).toBeLessThan(0.02);
  expect(Math.abs(big.fy - before.fy)).toBeLessThan(0.02);
  await expect(lev).toBeVisible();
});

// F4c-39 (author 2026-12-07): below 980 px the sheet covers at most the lower half of the stage (never less than 12rem),
// and the chosen cube stays in the uncovered part of the map.
for (const [w, h] of [[390, 844], [360, 640], [768, 1024]] as const) {
  test(`F4c-39 · phone sheet covers at most half the stage; the chosen cube stays visible · ${w}×${h}`, async ({ page }) => {
    await open(page, { w, h });
    const id = (await mapData(page)).nodes[0].id;
    await page.locator(`.x-cube[data-id="${id}"]`).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.x3d-panels')).toBeVisible();
    await settle(page);
    const r = await page.evaluate((id) => {
      const st = document.querySelector('.x3d-stage')!.getBoundingClientRect();
      const sh = document.querySelector('.x3d-panels')!.getBoundingClientRect();
      const c = document.querySelector(`.x-cube[data-id="${id}"]`)!.getBoundingClientRect();
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return { stTop: st.top, stH: st.height, shTop: sh.top, shH: sh.height, rem, cubeY: c.top + c.height / 2 };
    }, id);
    const covered = r.stTop + r.stH - r.shTop;
    console.log(`F4c-39 ${w}×${h}: stage ${Math.round(r.stH)} px, sheet covers ${Math.round(covered)} px, map left ${Math.round(r.shTop - r.stTop)} px, cube centre ${Math.round(r.cubeY - r.stTop)} px`);
    expect(r.shH).toBeGreaterThanOrEqual(12 * r.rem - 1);
    if (r.shH > 12 * r.rem + 1) expect(covered).toBeLessThanOrEqual(r.stH / 2 + 1);
    expect(r.cubeY).toBeLessThan(r.shTop);
    expect(r.cubeY).toBeGreaterThan(r.stTop);
  });
}

// F4c-40 (author 2026-12-07): on desktop the legend steps aside while a cube or a path is chosen, and comes back after.
test('F4c-40 · the legend fades out during a selection and comes back with the overall view', async ({ page }) => {
  await open(page);
  const legend = page.locator('.x3d-legend');
  const opacity = () => legend.evaluate((e) => Number(getComputedStyle(e).opacity));
  expect(await opacity()).toBe(1);
  const [a, b] = (await mapData(page)).nodes.map((n) => n.id);
  await clickCube(page, a);
  await expect.poll(opacity).toBe(0);
  await expect(legend).toHaveText(/.+/); // still in the DOM and the accessibility tree
  await page.locator('[data-act="reset"]').click();
  await expect.poll(opacity).toBe(1);
  await page.locator('[data-act="path"]').click();
  expect(await opacity()).toBe(1);
  await clickCube(page, b);
  await expect.poll(opacity).toBe(0);
  await page.locator('[data-act="path"]').click();
  await expect.poll(opacity).toBe(1);
});

// F4c-43 (author 2026-12-07): a lever never opens the sheet, never turns a page, never selects a cube.
for (const [label, w, h] of [['desktop', 1280, 800], ['phone', 412, 915]] as const) {
  test(`F4c-43 · using a lever changes nothing but the activation · ${label}`, async ({ page }) => {
    await open(page, { w, h, motion: 'on' });
    if (label === 'phone') await page.locator('[data-act="levers"]').click();
    const state = () => page.evaluate(() => ({ sheet: !document.querySelector<HTMLElement>('.x3d-panels')!.hidden,
      pressed: document.querySelectorAll('.x-cube[aria-pressed="true"]').length,
      turning: document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.('.x3d-leaf')).length }));
    const before = await state();
    const s = page.locator('#x-decay'); const bb = (await s.boundingBox())!;
    await page.mouse.click(bb.x + bb.width * 0.2, bb.y + bb.height / 2);   // pointer
    await s.focus(); await page.keyboard.press('ArrowRight');               // keyboard
    await page.locator('#x-steps').fill('5');
    await page.waitForTimeout(100);
    const after = await state();
    console.log(`F4c-43 ${label}`, JSON.stringify(before), '→', JSON.stringify(after));
    expect(after.sheet).toBe(before.sheet);
    expect(after.pressed).toBe(0);
    expect(after.turning).toBe(0);
  });
}

// F4c-44: the levers always act. No selection: from the most recent article, on heights (below 6 nodes) and on links.
test('F4c-44 · with no selection the levers move heights and links, from the most recent article', async ({ page }) => {
  await open(page);
  const d = await mapData(page);
  const src = startOf(d);
  await expect(page.locator('[data-lsrc]')).toContainText('(il più recente)');
  const links = () => page.$$eval('.x-link', (els) => els.map((e) => Number((e as SVGElement).style.getPropertyValue('--la'))));
  const read = async () => ({ h: await heights(page), la: await links() });
  const r1 = await read();
  await page.locator('#x-decay').fill('0.2'); await page.locator('#x-steps').fill('1');
  await settle(page);
  const r2 = await read();
  console.log('F4c-44 heights', JSON.stringify(r1.h), '→', JSON.stringify(r2.h), 'links', r1.la.join(','), '→', r2.la.join(','));
  expect(r2.la).not.toEqual(r1.la);
  if (d.nodes.length < 6) {
    expect(r2.h).not.toEqual(r1.h);
    expectMonotonic(spreadActivation(adjOf(d), [src], { decay: 0.2, steps: 1, threshold: d.spread.threshold }), r2.h);
  }
  // Authored links stay wider and brighter than tag links whatever the activation.
  const w = await page.evaluate(() => {
    const m = (s: string) => [...document.querySelectorAll(s)].map((e) => parseFloat(getComputedStyle(e).strokeWidth));
    return { authoredMin: Math.min(...m('.x-link.authored .x-stroke')), tagMax: Math.max(...m('.x-link.tag .x-stroke')) };
  });
  if (Number.isFinite(w.authoredMin) && Number.isFinite(w.tagMax)) expect(w.authoredMin).toBeGreaterThan(w.tagMax);
});

// F4c-45: closed, the levers panel is a circle with an icon; one press opens it.
test('F4c-45 · the closed levers panel is a circle that opens with mouse, touch and keyboard', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'off'); } catch {} });
  await page.goto('/esplora/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  const lev = page.locator('.x3d-levers'), fold = page.locator('[data-act="levers"]');
  const box = async () => { const b = (await lev.boundingBox())!; const r = await lev.evaluate((e) => getComputedStyle(e).borderRadius); return { w: b.width, h: b.height, r }; };
  await expect(lev).toHaveClass(/closed/);
  const c = await box();
  console.log('F4c-45 closed', JSON.stringify(c));
  expect(c.w).toBeGreaterThanOrEqual(44); expect(c.w).toBeLessThanOrEqual(56); expect(Math.abs(c.w - c.h)).toBeLessThanOrEqual(1);
  await expect(page.locator('.x3d-fold-icon')).toBeVisible();
  await expect(fold).toHaveAccessibleName(/Propagazione dell'attenzione/);
  await fold.tap();
  await expect(lev).not.toHaveClass(/closed/); await expect(page.locator('#x-decay')).toBeVisible();
  await fold.click(); await expect(lev).toHaveClass(/closed/);
  await fold.focus(); await page.keyboard.press('Enter'); await expect(lev).not.toHaveClass(/closed/);
  const axe = await new AxeBuilder({ page }).include('.x3d-levers').analyze();
  expect(axe.violations).toEqual([]);
  await ctx.close();
});
