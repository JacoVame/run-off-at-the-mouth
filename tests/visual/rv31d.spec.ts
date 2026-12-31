// RV31D (docs/spec/RV31D-esplora-paths.md): changes that show, and the paths one by one. Calculations: tests/paths.test.ts;
// frame rate: rv31-fps.spec.ts.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { dijkstra, pathTo, type Adj } from '../../src/lib/graph/algo.ts';
import { MOVED } from '../../src/lib/graph/stage.ts';

const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
type Data = { nodes: { id: string; title: string }[]; edges: { a: string; b: string; distance: number; derived: boolean }[] };
async function open(page: Page, o: { theme?: string; w?: number; h?: number; query?: string } = {}) {
  await page.setViewportSize({ width: o.w ?? 1280, height: o.h ?? 800 });
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch {} }, o.theme ?? 'neon-viola');
  await page.goto('/esplora/' + (o.query ?? ''), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
}
const data = (page: Page) => page.evaluate(() => JSON.parse(document.getElementById('map-data')!.textContent!)) as Promise<Data>;
const adjOf = (d: Data): Adj => {
  const adj: Adj = new Map(d.nodes.map((n) => [n.id, []]));
  for (const e of d.edges) { adj.get(e.a)!.push({ to: e.b, w: e.distance }); adj.get(e.b)!.push({ to: e.a, w: e.distance }); }
  return adj;
};
const drawn = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const cubes = (page: Page) => page.$$eval('.x-cube', (els) => Object.fromEntries((els as unknown as HTMLElement[]).map((e) => [e.dataset.id!, { h: +e.dataset.h!, moved: e.dataset.moved ?? '', role: e.dataset.role ?? '' }])));
/** Screen y of each top: with the camera still, its change is the change of height on screen. */
const tops = async (page: Page) => { await drawn(page); return page.$$eval('.x-cube', (els) => els.map((e) => { const r = e.querySelector('.x-top')!.getBoundingClientRect(); return r.top + r.height / 2; })); };
const num = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');

test('RV31D-1 · with no cube chosen, each lever from one end to the other moves at least 3 cubes by 15 px or more', async ({ page }) => {
  await open(page);
  await page.locator('[data-act="levers"]').click();
  for (const id of ['#x-decay', '#x-steps']) {
    const s = page.locator(id), [min, max, was] = await s.evaluate((e: HTMLInputElement) => [e.min, e.max, e.value]);
    await s.fill(min); const a = await tops(page);
    await s.fill(max); const b = await tops(page);
    const px = a.map((y, i) => Math.round(Math.abs(y - b[i]) * 10) / 10).sort((x, y) => y - x);
    console.log(`RV31D-1 ${id} ${min} → ${max}, px:`, px.join(' '));
    expect(px[2]).toBeGreaterThanOrEqual(15);
    await s.fill(was);
  }
  expect(await page.locator('.x-key[aria-pressed="true"]').count()).toBe(0);
  await expect(page.locator('.x3d-legend li').first()).toContainText('altezza = propagazione');
});

test('RV31D-2 · after a change of weights the cubes that moved, and only those, show the outline and the sign; then both go', async ({ page }) => {
  await open(page);
  const parts = () => page.evaluate(() => { const n = (s: string) => (document.querySelector(s)!.getAttribute('d')?.match(/M/g) ?? []).length; return { up: n('.x-sign.up'), down: n('.x-sign.down'), wasUp: n('.x-was.up'), wasDown: n('.x-was.down') }; });
  expect(await parts()).toEqual({ up: 0, down: 0, wasUp: 0, wasDown: 0 });
  await page.locator('[data-act="lab"]').click();
  await page.locator('[data-lab-pane] summary', { hasText: 'Le mie ipotesi' }).click();
  await drawn(page);
  const before = await cubes(page);
  // Two changes in a row, as a slider sends them: compared with the heights before the first.
  await page.locator('[data-lab="w-cita"]').fill('5');
  await page.locator('[data-lab="w-cita"]').fill('8');
  await drawn(page);
  const after = await cubes(page), seen = await parts(), want = { up: 0, down: 0 };
  for (const id of Object.keys(before)) {
    const by = after[id].h - before[id].h, sign = Math.abs(by) < MOVED ? '' : by > 0 ? 'up' : 'down';
    expect(after[id].moved, id).toBe(sign);
    if (sign) want[sign as 'up' | 'down']++;
  }
  console.log('RV31D-2 moved:', JSON.stringify(want), 'of', Object.keys(before).length);
  expect(want.up + want.down).toBeGreaterThan(0);
  expect(want.up + want.down).toBeLessThan(Object.keys(before).length); // the test must be able to see one too many
  // One sign per cube; an outline is its old top and four edges.
  expect(seen).toEqual({ up: want.up, down: want.down, wasUp: want.up * 5, wasDown: want.down * 5 });
  await expect.poll(parts, { timeout: 6000 }).toEqual({ up: 0, down: 0, wasUp: 0, wasDown: 0 });
  await expect(page.locator('[data-moved-say]')).toContainText('Si a');
});

for (const theme of THEMES) test(`RV31D-3 · chosen, linked, start, arrival and path have five different looks · ${theme}`, async ({ page }) => {
  await open(page, { theme });
  const d = await data(page), adj = adjOf(d);
  // A start and an arrival with a cube between them.
  const [a, b] = d.nodes.flatMap((x) => d.nodes.map((y) => [x.id, y.id])).find(([x, y]) => (pathTo(dijkstra(adj, x, y), x, y)?.length ?? 0) > 2)!;
  const look = (role: string) => page.$$eval(`.x-cube[data-role="${role}"] .x-top`, (els) => els.map((e) => { const s = getComputedStyle(e); return { fill: s.fill, line: s.stroke, all: [s.fill, s.stroke, s.strokeWidth, s.strokeDasharray].join(' ') }; }));
  const press = async (id: string) => { await page.locator(`.x-key[data-id="${id}"]`).focus(); await page.keyboard.press('Enter'); };
  await press(a);
  const chosen = await look('chosen'), near = await look('near');
  expect(chosen.length).toBe(1);
  expect(near.length).toBe(new Set(adj.get(a)!.map((x) => x.to)).size);
  await page.locator('[data-act="path"]').click();
  await press(b);
  const start = await look('start'), end = await look('end'), path = await look('path');
  expect([start.length, end.length]).toEqual([1, 1]);
  expect(path.length).toBe(pathTo(dijkstra(adj, a, b), a, b)!.length - 2);
  // The colour that tells each one: the top, or for the linked cubes (which keep their group's) the line around it.
  const colours = [chosen[0].fill, start[0].fill, end[0].fill, path[0].fill, near[0].line];
  console.log(`RV31D-3 ${theme}:`, colours.join(' '));
  expect(new Set(colours).size).toBe(5);
  expect(new Set(near.map((n) => n.line)).size).toBe(1);
  expect(new Set([chosen, near, start, end, path].map((l) => l[0].all)).size).toBe(5);
});

test('RV31D-4 · from three starts, ▶ and ◀ walk through every reachable cube; distance and steps are Dijkstra\'s; the tree is drawn', async ({ page }) => {
  await open(page);
  const d = await data(page), adj = adjOf(d), title = new Map(d.nodes.map((n) => [n.id, n.title]));
  await page.locator('[data-act="path"]').click();
  await page.locator(`.x-key[data-id="${d.nodes[0].id}"]`).focus(); await page.keyboard.press('Enter');
  const next = page.locator('[data-pt-go="1"]'), say = page.locator('[data-pt-say]');
  for (const s of [d.nodes[0], d.nodes[5], d.nodes[d.nodes.length - 1]]) {
    await page.locator('[data-pt="start"]').selectOption(s.id);
    const { dist } = dijkstra(adj, s.id), n = dist.size - 1, seen = new Set<string>();
    let last = 0;
    for (let i = 1; i <= n; i++) {
      await next.click();
      await expect(page.locator('[data-pt-n]')).toHaveText(`${i} di ${n}`);
      const end = (await page.locator('.x-cube[data-role="end"]').getAttribute('data-id'))!, way = pathTo(dijkstra(adj, s.id, end), s.id, end)!;
      expect(dist.get(end)!).toBeGreaterThanOrEqual(last - 1e-9); last = dist.get(end)!; // from the nearest to the farthest
      expect(await say.textContent()).toBe(`Fino a «${title.get(end)}»: distanza ${num(last)}, ${way.length - 1} ${way.length === 2 ? 'passo' : 'passi'}.`);
      expect(await page.locator('[data-pt-way] li').allTextContents()).toEqual(way.map((id) => title.get(id)));
      seen.add(end);
    }
    expect(seen.size).toBe(n);
    expect((await page.locator('.x-branches').getAttribute('d'))!.match(/M/g)!.length).toBe(n); // one branch fewer than the cubes
    // The root is the tallest, and nearer is never lower (D5).
    const h = await cubes(page), ids = [...dist.keys()];
    for (const x of ids) for (const y of ids) if (dist.get(x)! < dist.get(y)! - 1e-9) expect(h[x].h).toBeGreaterThan(h[y].h);
    await page.locator('[data-pt-go="-1"]').click();
    await expect(page.locator('[data-pt-n]')).toHaveText(`${n - 1} di ${n}`);
  }
  // Without the tree the light runs on the floor.
  await page.locator('[data-pt="tree"]').uncheck();
  await drawn(page);
  expect(await page.locator('.x-branches').getAttribute('d')).toBeNull();
  expect(await page.locator('.x-link.lit').count()).toBeGreaterThan(0);
});

test('RV31D-4 · an experiment that cuts links redraws the paths from the same start', async ({ page }) => {
  await open(page);
  const d = await data(page), id = d.edges.find((e) => !e.derived)!.a;
  await page.locator(`.x-key[data-id="${id}"]`).focus(); await page.keyboard.press('Enter');
  await page.locator('[data-act="path"]').click();
  await page.locator('[data-act="lab"]').click();
  await page.locator('[data-lab-pane] summary', { hasText: 'Le mie ipotesi' }).click();
  await page.locator('[data-lab="tags"]').uncheck();
  const n = dijkstra(adjOf({ ...d, edges: d.edges.filter((e) => !e.derived) }), id).dist.size - 1;
  await drawn(page);
  await expect(page.locator(`.x-cube[data-id="${id}"]`)).toHaveAttribute('data-role', 'start');
  expect((await page.locator('.x-branches').getAttribute('d'))!.match(/M/g)!.length).toBe(n);
});

test('RV31D-8 · from the keyboard alone: start, paths, the three «longest»; each result is text', async ({ page }) => {
  await open(page);
  const key = async (sel: string) => { await page.locator(sel).focus(); await page.keyboard.press('Enter'); };
  await key('.x-key >> nth=0');
  await key('[data-act="path"]');
  await expect(page.locator('[data-paths-pane]')).toBeVisible();
  const say = page.locator('[data-pt-say]');
  await expect(say).toContainText('parte un cammino verso altri');
  await key('[data-pt-go="1"]'); await expect(say).toContainText('Fino a «');
  await expect(page.locator('[data-pt-go="1"]')).toBeFocused();
  const far = await page.locator('[data-pt-far]').textContent();
  await key('[data-pt-go="far"]');
  expect(far).toContain((await page.locator('[data-pt-way] li').last().textContent())!);
  await key('[data-pt-go="pair"]');
  const ends = [page.locator('[data-pt-way] li').first(), page.locator('[data-pt-way] li').last()], pair = await page.locator('[data-pt-pair]').textContent();
  for (const e of ends) expect(pair).toContain((await e.textContent())!);
  await key('[data-pt-go="walk"]');
  await expect(page.locator('[data-pt-walk]')).toContainText(/^Distanza \d/);
  const steps = await page.locator('[data-pt-way] li').allTextContents();
  expect(new Set(steps).size).toBe(steps.length);
  await expect(say).toContainText(`${steps.length} cubi`);
  // The whole tree as a table: one row per path.
  expect(await page.locator('[data-pt-all] tbody tr').count()).toBe((await data(page)).nodes.length - 1);
  await key('[data-act="path"]');
  expect(await page.locator('.x-cube:is([data-role="start"], [data-role="end"], [data-role="path"])').count()).toBe(0);
});

for (const theme of THEMES) for (const w of [1280, 390]) test(`RV31D-8 · axe with a path and with the long walk; nothing overflows · ${theme} · ${w}`, async ({ page }) => {
  await open(page, { theme, w, h: w === 390 ? 844 : 800 });
  await page.locator('.x-key').first().focus(); await page.keyboard.press('Enter');
  await page.locator('[data-act="path"]').click();
  for (const go of ['1', 'walk']) {
    await page.locator(`[data-pt-go="${go}"]`).click();
    const axe = await new AxeBuilder({ page }).include('[data-x3d]').analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.locator('.x3d-leaf').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  // No column title is broken over two lines, and no cell is wider than its column.
  expect(await page.$$eval('[data-pt-all] thead th', (l) => l.slice(0, 3).filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects().length > 1; }).map((e) => e.textContent))).toEqual([]);
  expect(await page.$$eval('[data-pt-all] :is(th, td)', (l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))).toEqual([]);
  for (const b of await page.locator('[data-paths-pane] button').all()) { const r = (await b.boundingBox())!; expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); }
});
