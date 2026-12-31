// RV31F (docs/spec/RV31F-esplora-gravity.md): the floor of Esplora bends under the masses. The law is checked in
// tests/gravity.test.ts; here the drawn floor, the pane and the arrows are compared with that law.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { bodyAt, forces, gravityFloor, massOf } from '../../src/lib/graph/gravity.ts';
import { XGRID, snapToLattice } from '../../src/lib/graph/stage.ts';

const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
type Data = { nodes: { id: string; title: string; pagerank: number; x: number; y: number }[]; view: { w: number; h: number; pad: number } };
const data = (page: Page) => page.evaluate(() => JSON.parse(document.getElementById('map-data')!.textContent!)) as Promise<Data>;
const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function open(page: Page, o: { theme?: string; w?: number; h?: number; motion?: string; query?: string } = {}) {
  await page.setViewportSize({ width: o.w ?? 1280, height: o.h ?? 800 });
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [o.theme ?? 'neon-viola', o.motion ?? 'off']);
  await page.goto('/esplora/' + (o.query ?? ''), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.x-key').first().focus(); await page.keyboard.press('Enter');
  await page.locator('[data-act="reset"]').click();
  const label = page.locator('.x3d-pnav-label');
  for (let i = 0; i < 12 && !(await label.textContent())!.startsWith('Gravità'); i++) { await page.locator('[data-act="pnext"]').click(); await page.waitForTimeout(o.motion === 'on' ? 900 : 0); }
  await expect(label).toContainText('Gravità');
}
/** Where each cube is painted (data-sx/sy: the point it stands on), and the picture of the floor. */
const cubes = (page: Page) => page.$$eval('.x-cube', (l) => Object.fromEntries((l as unknown as HTMLElement[]).map((e) => [e.dataset.id!, [+e.dataset.sx!, +e.dataset.sy!]]))) as Promise<Record<string, [number, number]>>;
const floor = (page: Page) => page.$$eval('.x-floor path', (l) => l.map((e) => e.getAttribute('d')).join('|'));
const heads = async (page: Page) => ((await page.locator('.x-pull-line').getAttribute('d')) ?? '').split('M').length >> 1;
const setMass = (page: Page, v: number) => page.locator('[data-gv="mass"]').evaluate((e: HTMLInputElement, x) => { e.value = String(x); e.dispatchEvent(new Event('input', { bubbles: true })); }, v);

test('RV31F-2 · the drawn floor sinks under every cube that is on, as deep as the law says, and is still at the edge', async ({ page }) => {
  await open(page);
  const plain = await floor(page), rest = await cubes(page);
  // With every cube off the floor is flat: the level the depths are read from.
  await page.locator('[data-gv="on"]').check(); await frames(page);
  const deep = await cubes(page), d = await data(page);
  for (const b of await page.locator('[data-gv-cube]').all()) await b.uncheck();
  await frames(page);
  await expect(page.locator('[data-gv-say]')).toHaveText('Nessun cubo pesa: il pavimento è piano.');
  expect(await heads(page)).toBe(0);
  const flat = await cubes(page), ids = Object.keys(flat);
  expect(ids.length).toBe(d.nodes.length);
  // The depth of each cube, from the law: the mean of its four corners.
  const cells = snapToLattice(d.nodes, d.view, XGRID), pr = d.nodes.map((n) => n.pagerank), lo = Math.min(...pr), hi = Math.max(...pr);
  const bodies = d.nodes.map((n) => bodyAt(cells.get(n.id)!, massOf((n.pagerank - lo) / (hi - lo)))), z = gravityFloor(bodies);
  const law = new Map(d.nodes.map((n) => { const [x, y] = cells.get(n.id)!; return [n.id, -[[0, 0], [1, 0], [1, 1], [0, 1]].reduce((t, [u, v]) => t + z((x + u) * 60, (y + v) * 60), 0) / 4]; }));
  const seen = ids.map((id) => ({ id, px: deep[id][1] - flat[id][1], law: law.get(id)! }));
  for (const s of seen) expect(s.px, s.id).toBeGreaterThan(2); // lower on the screen
  // Pixels per unit of depth: the same for all, but for the perspective.
  const scale = seen.map((s) => s.px / s.law).sort((a, b) => a - b);
  expect(scale[scale.length - 1] / scale[0]).toBeLessThan(1.35);
  // One cube alone, then another: the heavier makes the deeper dent.
  const alone = async (id: string) => { const b = page.locator(`[data-gv-cube="${id}"]`); await b.check(); await frames(page); const y = (await cubes(page))[id][1] - flat[id][1]; await b.uncheck(); return y; };
  const byMass = d.nodes.map((n, i) => ({ id: n.id, m: bodies[i].m })).sort((a, b) => b.m - a.m);
  expect(await alone(byMass[0].id)).toBeGreaterThan(1.8 * (await alone(byMass[byMass.length - 1].id)));
  // Off again: the floor and the cubes are exactly those of before.
  await page.locator('[data-gv="on"]').uncheck(); await frames(page);
  expect(await floor(page)).toBe(plain);
  expect(await cubes(page)).toEqual(rest);
});

test('RV31F-3 · a cube switched off or another mass changes the floor within 1 s, and never the places of the cubes', async ({ page }) => {
  await open(page, { motion: 'on' });
  /** The change, then the first moment from which the floor stays as it is, ms. */
  const settled = (what: string) => page.evaluate((w) => new Promise<{ ms: number; frames: number }>((done) => {
    const pic = () => [...document.querySelectorAll('.x-floor path')].map((e) => e.getAttribute('d')).join('|'), t0 = performance.now();
    let last = pic(), at = 0, n = 0;
    const e = document.querySelector<HTMLInputElement>(w)!;
    if (e.type === 'range') { e.value = '2'; e.dispatchEvent(new Event('input', { bubbles: true })); } else e.click();
    const f = () => { const p = pic(), t = performance.now() - t0; if (p !== last) { last = p; at = t; n++; } if (t < 2000) requestAnimationFrame(f); else done({ ms: at, frames: n }); };
    requestAnimationFrame(f);
  }), what);
  const cell = () => page.$$eval('.x-cube', (l) => (l as unknown as HTMLElement[]).map((e) => e.dataset.id + ' ' + e.dataset.sx).sort());
  // The places on screen, across: with no perspective to speak of and the camera still, only the height can change.
  const before = await cell();
  for (const w of ['[data-gv="on"]', '[data-gv-cube]', '[data-gv="mass"]']) {
    const r = await settled(w);
    console.log(`RV31F-3 ${w}: the floor is still after ${r.ms.toFixed(0)} ms, ${r.frames} pictures`);
    expect(r.frames, w).toBeGreaterThan(5); // it moves, it does not jump
    // 700 ms by design (BEND_MS), then the fine floor on the next frame.
    expect(r.ms, w).toBeLessThan(1000);
    const now = await cell();
    now.forEach((s, i) => { const [a, x] = s.split(' '), [b, y] = before[i].split(' '); expect(a).toBe(b); expect(Math.abs(+x - +y)).toBeLessThan(6); });
  }
});

for (const theme of THEMES) for (const w of [390, 1280]) test(`RV31F-4 · every cube that is pulled has its arrow; the map does not overflow · ${theme} · ${w}`, async ({ page }, info) => {
  await open(page, { theme, w, h: w === 390 ? 844 : 800 });
  await page.locator('[data-gv="on"]').check(); await frames(page);
  const d = await data(page), cells = snapToLattice(d.nodes, d.view, XGRID), pr = d.nodes.map((n) => n.pagerank), lo = Math.min(...pr), hi = Math.max(...pr);
  const f = forces(d.nodes.map((n) => bodyAt(cells.get(n.id)!, massOf((n.pagerank - lo) / (hi - lo)))));
  expect(await heads(page)).toBe(f.filter((v) => Math.hypot(...v) >= 5e-4).length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const leaf = page.locator('.x3d-leaf');
  expect(await leaf.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  // No heading of the table is broken in two.
  expect(await page.locator('[data-gv-all] thead th').evaluateAll((l) => l.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; }))).toEqual([1, 1, 1, 1]);
  await info.attach(`gravity-${theme}-${w}`, { body: await page.screenshot(), contentType: 'image/png' });
});

test('RV31F-6 · from the keyboard, and as text: which cubes weigh, how much, who pulls them', async ({ page }) => {
  await open(page);
  const say = page.locator('[data-gv-say]');
  await expect(say).toHaveText('La gravità è spenta: il pavimento è quello di sempre.');
  await page.locator('[data-gv="on"]').focus(); await page.keyboard.press('Space');
  const d = await data(page), n = d.nodes.length;
  await expect(say).toContainText(`Pesano ${n} cubi.`);
  const row = (id: string) => page.locator(`[data-gv-all] tr:has([data-gv-cube="${id}"])`), cell = (id: string, k: number) => row(id).locator('td').nth(k);
  // Every number of the table is the law's.
  const cells = snapToLattice(d.nodes, d.view, XGRID), pr = d.nodes.map((x) => x.pagerank), lo = Math.min(...pr), hi = Math.max(...pr);
  const bodies = d.nodes.map((x) => bodyAt(cells.get(x.id)!, massOf((x.pagerank - lo) / (hi - lo)))), f = forces(bodies).map((v) => Math.hypot(...v));
  const it = (x: number, k: number) => x.toFixed(k).replace('.', ',');
  for (const [i, x] of d.nodes.entries()) { await expect(cell(x.id, 0)).toHaveText(it(bodies[i].m, 2)); await expect(cell(x.id, 1)).toHaveText(it(f[i] * 100, 1)); }
  const deepest = d.nodes[pr.indexOf(hi)];
  await expect(say).toContainText(`La conca più profonda è sotto «${deepest.title}».`);
  // The slider, on all the cubes and on one.
  await page.keyboard.press('Tab'); await expect(page.locator('[data-gv="who"]')).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.locator('[data-gv="mass"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-gv-mass]')).toHaveText('× 1,1');
  await expect(cell(deepest.id, 0)).toHaveText('1,10');
  // A cube pressed on the map while the pane is open: the pane stays, the slider is that cube's.
  await page.locator(`.x-key[data-id="${deepest.id}"]`).focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.x3d-pnav-label')).toContainText('Gravità');
  await expect(page.locator('[data-gv="who"]')).toHaveValue(deepest.id);
  await setMass(page, 0.5);
  await expect(cell(deepest.id, 0)).toHaveText('0,55');
  // Off, one cube: no mass, no pull, from anybody.
  await page.locator(`[data-gv-cube="${deepest.id}"]`).focus(); await page.keyboard.press('Space');
  await expect(say).toContainText(`Pesano ${n - 1} cubi.`);
  await expect(cell(deepest.id, 0)).toHaveText('0,00'); await expect(cell(deepest.id, 1)).toHaveText('0,0'); await expect(cell(deepest.id, 2)).toHaveText('—');
  expect(await page.locator('[data-gv-all] td:nth-child(4)').allTextContents()).not.toContain(deepest.title);
  await page.locator('[data-gv-reset]').press('Enter');
  await expect(cell(deepest.id, 0)).toHaveText('1,00');
  await expect(page.locator('[data-gv-reset]')).toBeDisabled();
});

test('RV31F-6 · an essay taken away has no mass; the masses follow the measure of «Prova»', async ({ page }) => {
  await open(page);
  await page.locator('[data-gv="on"]').check();
  const d = await data(page), masses = () => page.locator('[data-gv-all] td:nth-child(2)').allTextContents(), one = await masses();
  const lab = (k: string, v: string) => page.locator(`[data-lab="${k}"]`).evaluate((e: HTMLSelectElement, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await lab('height', 'minuti');
  const two = await masses();
  expect(two).not.toEqual(one);
  // The author, 2026-12-31: a cube the measure says nothing about has no mass. No concept has reading minutes.
  const plain = await page.evaluate(() => (JSON.parse(document.getElementById('map-data')!.textContent!).nodes as { minutes: number | null }[]).filter((n) => n.minutes === null).length);
  expect(two.filter((t) => t === 'nessuna').length).toBe(plain);
  await lab('height', 'pagerank');
  const gone = d.nodes.find((n) => n.id.startsWith('p:'))!;
  await lab('without', gone.id);
  await expect(page.locator('[data-gv-say]')).toContainText(`Pesano ${d.nodes.length - 1} cubi.`);
  await expect(page.locator(`[data-gv-all] tr:has([data-gv-cube="${gone.id}"])`)).toBeHidden();
  await expect(page.locator(`[data-gv="who"] option[value="${gone.id}"]`)).toHaveAttribute('disabled', '');
});

for (const theme of THEMES) for (const w of [390, 1280]) test(`RV31F-6 · no axe violation, targets at least 44 px high · ${theme} · ${w}`, async ({ page }) => {
  await open(page, { theme, w, h: w === 390 ? 844 : 800 });
  await page.locator('[data-gv="on"]').check(); await frames(page);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  for (const s of ['.x3d-check', '[data-gv="who"]', '[data-gv-reset]', '[data-gv-all] label']) expect((await page.locator('[data-gravity-pane] ' + s).first().boundingBox())!.height, s).toBeGreaterThanOrEqual(43.9);
});
