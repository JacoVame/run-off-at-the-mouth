// RV31E (docs/spec/RV31E-esplora-matrix.md): the map as a matrix. The calculations are checked in tests/spectral.test.ts;
// here every number on the page is compared with one computed again from the data of the page.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { dijkstra, pathTo, type Adj } from '../../src/lib/graph/algo.ts';
import { adjacency, closure, eigen, independentCycles, normalize, pieces, repeated, simpleCycles, svd, triangles } from '../../src/lib/graph/spectral.ts';

const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
type Edge = { a: string; b: string; type: string; distance: number; derived: boolean };
type Data = { nodes: { id: string; title: string }[]; edges: Edge[] };
const data = (page: Page) => page.evaluate(() => JSON.parse(document.getElementById('map-data')!.textContent!)) as Promise<Data>;
const num = (x: number, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−');
const count = (l: unknown[][]) => l.flat().filter(Boolean).length;
const drawn = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function open(page: Page, o: { theme?: string; w?: number; h?: number; query?: string } = {}) {
  await page.setViewportSize({ width: o.w ?? 1280, height: o.h ?? 800 });
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch {} }, o.theme ?? 'neon-viola');
  await page.goto('/esplora/' + (o.query ?? ''), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.x-key').first().focus(); await page.keyboard.press('Enter');
}
async function toPane(page: Page, name: string) {
  const label = page.locator('.x3d-pnav-label');
  for (let i = 0; i < 12 && !(await label.textContent())!.startsWith(name); i++) await page.locator('[data-act="pnext"]').click();
  await expect(label).toContainText(name);
  if (name === 'Matrice') await expect(page.locator('[data-matrix-pane]')).toHaveAttribute('data-done', 'true');
}
const text = (page: Page, k: string) => page.locator(`[data-mx-${k}]`).innerText();
const lit = (page: Page) => page.$$eval('.x-link.lit', (els) => (els as unknown as HTMLElement[]).map((e) => [e.dataset.a!, e.dataset.b!].sort().join(' ')).sort());

test('RV31E-4 · one row and one column per cube, every cell names its pair, choosing one lights its link on the map', async ({ page }) => {
  await open(page);
  await toPane(page, 'Matrice');
  const d = await data(page), order = await page.locator('[data-mx-key] li').allTextContents(), idOf = new Map(d.nodes.map((n) => [n.title, n.id]));
  expect([...order].sort()).toEqual(d.nodes.map((n) => n.title).sort());
  const ids = order.map((t) => idOf.get(t)!), n = ids.length;
  for (const kind of ['all', 'hand'] as const) {
    await page.locator('[data-mx="links"]').selectOption(kind);
    const m = adjacency(ids, d.edges, kind === 'hand'), far = closure(m);
    const seen = await page.$$eval('[data-mx-grid] tbody tr', (rows) => rows.map((r) => [...r.querySelectorAll('td')].map((c) => ({ name: c.getAttribute('aria-label')!, full: !!c.querySelector('i:not(.via)'), via: !!c.querySelector('i.via') }))));
    expect(await page.locator('[data-mx-grid] thead th').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))).toEqual(order);
    expect(await page.locator('[data-mx-grid] tbody th').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))).toEqual(order);
    expect([seen.length, ...new Set(seen.map((r) => r.length))]).toEqual([n, n]);
    seen.forEach((r, i) => r.forEach((c, j) => {
      expect(c.name).toContain(`«${order[i]}»`); if (i !== j) expect(c.name).toContain(`«${order[j]}»`);
      expect(c.full, c.name).toBe(m[i][j] > 0);
      expect(c.via, c.name).toBe(kind === 'hand' && i !== j && !m[i][j] && far[i][j]);
    }));
    // Every link of the hand-written matrix, and a sample of the other: only that link is lit, its two cubes are marked.
    const linked = m.flatMap((r, i) => r.flatMap((x, j) => (x ? [[i, j]] : []))).filter((_, k) => kind === 'hand' || k % 9 === 0);
    expect(linked.length).toBeGreaterThan(5);
    for (const [i, j] of linked) {
      await page.locator(`[data-mx-grid] td[data-i="${i}"][data-j="${j}"]`).click();
      expect(await lit(page)).toEqual([[ids[i], ids[j]].sort().join(' ')]);
      await expect(page.locator('.x-cube[data-role="start"]')).toHaveAttribute('data-id', ids[i]);
      await expect(page.locator('.x-cube[data-role="end"]')).toHaveAttribute('data-id', ids[j]);
      expect(await page.locator('[data-mx-pair]').textContent()).toContain(seen[i][j].name);
    }
  }
  // A pair with no link of its own: the way between the two is lit, along the arrows.
  const m = adjacency(ids, d.edges, true), far = closure(m), [i, j] = m.flatMap((r, i) => r.map((x, j) => [i, j, +(!x && i !== j && far[i][j])])).find((x) => x[2])!;
  await page.locator(`[data-mx-grid] td[data-i="${i}"][data-j="${j}"]`).click();
  const adj: Adj = new Map(ids.map((id) => [id, []]));
  for (const e of d.edges) if (!e.derived) adj.get(e.a)!.push({ to: e.b, w: e.distance });
  const way = pathTo(dijkstra(adj, ids[i], ids[j]), ids[i], ids[j])!;
  expect(way.length).toBeGreaterThan(2);
  expect(await lit(page)).toEqual(way.slice(1).map((id, k) => [way[k], id].sort().join(' ')).sort());
  await expect(page.locator('[data-mx-pair]')).toContainText('nessun legame diretto, ma ci si arriva');
  // The map goes back: «Vista d'insieme», and pressing a cube.
  await page.locator('[data-act="reset"]').click();
  expect(await lit(page)).toEqual([]);
  expect(await page.locator('[data-mx-grid] [aria-selected]').count()).toBe(0);
});

/** What the page must say for these links, from a calculation made here. */
function expected(d: Data, edges: Edge[]) {
  const ids = d.nodes.map((n) => n.id), title = d.nodes.map((n) => n.title), a = adjacency(ids, edges), h = adjacency(ids, edges, true), s = svd(h), q = s.values.map((x) => x * x), sum = (l: number[]) => l.reduce((x, y) => x + y, 0);
  const far = closure(h).flatMap((r, i) => r.filter((x, j) => x && i !== j)).length, all = closure(a).flatMap((r, i) => r.filter((x, j) => x && j > i)).length;
  const names = (v: number[]) => title.filter((_, i) => v[i] > Math.max(...v) - 1e-6);
  return { ids, a, h, n: ids.length, p: pieces(a), direct: count(h), far, joined: all, links: count(a) / 2, free: independentCycles(a), tri: triangles(a), round: simpleCycles(a, false), way: simpleCycles(h, true), plain: eigen(a), norm: eigen(normalize(a)), alone: a.filter((r) => !r.some(Boolean)).length,
    rank: s.rank, sv: s.values.slice(0, s.rank), share: Math.round((100 * sum(q.slice(0, 3))) / sum(q)), tied: repeated(s.values)[0], caller: s.rank ? names(s.left[0]) : [], called: s.rank ? names(s.right[0]) : [] };
}
async function check(page: Page, e: ReturnType<typeof expected>) {
  const it = (x: number) => x.toLocaleString('it-IT'), closureText = await text(page, 'closure'), cycles = await text(page, 'cycles'), walks = await text(page, 'walks');
  expect(closureText).toContain(e.p === 1 ? 'un pezzo solo' : `${e.p} pezzi separati`);
  expect(closureText).toContain(`${it(e.joined)} coppie su ${it((e.n * (e.n - 1)) / 2)}`);
  expect(closureText).toContain(`${e.direct} coppie hanno un legame diretto e ${e.far} sono raggiungibili`);
  expect(cycles).toContain(`${e.free} cicli indipendenti, cioè ${e.links} legami − ${e.n} cubi + ${e.p} pezz`);
  expect(cycles).toContain(`triangoli sono ${it(e.tri)}.`);
  // Past the limit of steps the page stops and says «almeno» (RV31E-D5); short of it, it must not. Where the count stops
  // depends on the order of the cubes, so a stopped count is compared with the whole one: fewer, and not none.
  const [, least, said] = walks.match(/stesso cubo sono (almeno )?([\d.]+)\. /)!, rounds = Number(said.replaceAll('.', ''));
  expect(Boolean(least)).toBe(!e.round.exact);
  if (e.round.exact) expect(rounds).toBe(e.round.count);
  else {
    const whole = simpleCycles(e.a, false, 50_000_000); // the map of 14 essays takes fewer than 4 million steps, 30 ms
    console.log(`RV31E-5 rounds: page at least ${rounds}, whole count ${whole.count}${whole.exact ? '' : ' (stopped)'}`);
    expect(rounds).toBeGreaterThan(0);
    expect(rounds).toBeLessThan(whole.count);
  }
  expect(walks).toContain(e.way.count ? `${e.way.count} cicl` : 'nessun ciclo');
  expect(await text(page, 'values')).toBe(e.norm.values.map((x) => num(x)).join(' · '));
  const spectrum = await text(page, 'spectrum');
  expect(spectrum).toContain(`qui ${e.p - e.alone}.`);
  const low = e.norm.values[e.n - 1];
  expect(spectrum).toContain(low > -1 + 1e-9 ? `Il più piccolo è ${num(low)}. Se fosse −1` : 'Il più piccolo è −1: almeno un pezzo si divide in due lati');
  const v = e.norm.vectors[1], up = v.filter((x) => x > 1e-9).length;
  if (e.p === 1) expect(spectrum).toContain(`due parti, ${up} cubi e ${e.n - up} cubi`); else expect(spectrum).toContain('non è in un pezzo solo');
  const calls = await text(page, 'svd');
  expect(calls).toContain(`diversi da zero: ${e.rank}. ${e.sv.map((x) => num(x)).join(' · ')}.`);
  expect(calls).toContain(`${e.share}%`);
  if (!e.tied) { const [, who, whom] = calls.match(/Richiama di più: (.*)\. È richiamato di più: (.*)\./)!; e.caller.slice(0, 3).forEach((t) => expect(who).toContain(t)); e.called.slice(0, 3).forEach((t) => expect(whom).toContain(t)); }
  return [closureText, cycles, walks, spectrum, calls, await text(page, 'values')];
}

test('RV31E-5 · every number is the computed one, and changes with the experiments of «Prova»', async ({ page }) => {
  await open(page);
  await toPane(page, 'Matrice');
  const d = await data(page), before = await check(page, expected(d, d.edges));
  // Without normalization.
  await page.locator('[data-mx="norm"]').uncheck();
  const plain = expected(d, d.edges).plain.values;
  expect(await text(page, 'values')).toBe(plain.map((x) => num(x)).join(' · '));
  expect(await text(page, 'spectrum')).toContain(`Il più grande, ${num(plain[0])},`);
  await page.locator('[data-mx="norm"]').check();
  // Without the tags in common: other links, other numbers, in every section.
  await toPane(page, 'Prova');
  await page.locator('[data-lab-pane] summary', { hasText: 'Le mie ipotesi' }).click();
  await page.locator('[data-lab="tags"]').uncheck();
  await toPane(page, 'Matrice');
  const hand = await check(page, expected(d, d.edges.filter((e) => !e.derived)));
  [0, 1, 2, 3, 5].forEach((i) => expect(hand[i]).not.toBe(before[i]));
  expect(hand[4]).toBe(before[4]); // «who calls» reads the hand-written links only: they are the same
  // A distance: the links stay, the strengths change.
  await toPane(page, 'Prova');
  await page.locator('[data-lab="tags"]').check();
  await page.locator('[data-lab="w-cita"]').fill('8');
  await toPane(page, 'Matrice');
  const far = await check(page, expected(d, d.edges.map((e) => (e.type === 'cita' && !e.derived ? { ...e, distance: 8 } : e))));
  expect(far[1]).toBe(before[1]); // cycles do not depend on distances
  [4, 5].forEach((i) => expect(far[i]).not.toBe(before[i]));
});

test('RV31E · an eigenvector on the map: height = size, colour = sign; equal eigenvalues have none; an essay taken away leaves the matrix', async ({ page }) => {
  await open(page);
  await toPane(page, 'Matrice');
  const d = await data(page), { ids, norm } = expected(d, d.edges), twin = repeated(norm.values);
  await page.locator('[data-mx="show"]').check();
  for (let k = 1; k < ids.length; k++) {
    await expect(page.locator('[data-mx-n]')).toHaveText(`${k + 1} di ${ids.length}`);
    const show = page.locator('[data-mx="show"]');
    if (twin[k]) { await expect(show).toBeDisabled(); await expect(page.locator('[data-mx-vector]')).toContainText('non hanno un autovettore proprio'); await expect(page.locator('[data-mx-parts]')).toBeHidden(); }
    else {
      await show.check(); await drawn(page);
      const v = norm.vectors[k], top = Math.max(...v.map(Math.abs)), css = await page.evaluate(() => ['--mk-up', '--mk-down'].map((c) => { const e = document.createElement('i'); e.style.color = `var(${c})`; document.body.append(e); const x = getComputedStyle(e).color; e.remove(); return x; }));
      const cubes = await page.$$eval('.x-cube', (els) => Object.fromEntries((els as unknown as HTMLElement[]).map((e) => [e.dataset.id!, { h: +e.dataset.h!, fill: getComputedStyle(e.querySelector('.x-top')!).fill }])));
      ids.forEach((id, i) => {
        expect(cubes[id].h, id).toBeCloseTo(6 + (Math.abs(v[i]) / top) * 134, 1);
        if (Math.abs(v[i]) > 1e-9) expect(cubes[id].fill, id).toBe(css[v[i] > 0 ? 0 : 1]);
      });
      await expect(page.locator('.x3d-legend li').first()).toHaveText(`altezza = peso nell'autovettore ${k + 1}`);
      expect(await page.locator('[data-mx-parts] tbody tr').count()).toBe(ids.length);
    }
    await page.locator('[data-mx-go="1"]').click();
  }
  await expect(page.locator('[data-mx-n]')).toHaveText(`1 di ${ids.length}`);
  await page.locator('[data-mx="show"]').check();
  await page.locator('[data-act="reset"]').click();
  await expect(page.locator('[data-mx="show"]')).not.toBeChecked();
  await expect(page.locator('.x3d-legend li').first()).toContainText('altezza = PageRank');
  await toPane(page, 'Prova');
  await page.locator('[data-lab-pane] summary', { hasText: 'Togli un articolo' }).click();
  await page.locator('[data-lab="without"]').selectOption(ids[0]);
  await toPane(page, 'Matrice');
  expect(await page.locator('[data-mx-grid] tbody tr').count()).toBe(ids.length - 1);
  await expect(page.locator(`[data-mx="row"] option[value="${ids[0]}"]`)).toHaveAttribute('disabled', '');
});

test('RV31E · the smallest map in time still reads, with no error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await toPane(page, 'Prova');
  await page.locator('[data-lab-pane] summary', { hasText: 'Nel tempo' }).click();
  await page.locator('[data-lab="until"]').fill('1');
  await toPane(page, 'Matrice');
  expect(await page.locator('[data-matrix-pane]').innerText()).not.toMatch(/NaN|undefined|Infinity/);
  for (let i = 0; i < 3; i++) await page.locator('[data-mx-go="1"]').click();
  expect(errors).toEqual([]);
});

test('RV31E-7 · from the keyboard alone: arrows in the matrix, Enter, the two selects; «Cammino» and a cube take the map back', async ({ page }) => {
  await open(page);
  await toPane(page, 'Matrice');
  const cell = (i: number, j: number) => page.locator(`[data-mx-grid] td[data-i="${i}"][data-j="${j}"]`);
  expect(await page.locator('[data-mx-grid] [tabindex="0"]').count()).toBe(1); // one Tab stop, whatever the size
  await page.locator('[data-mx="links"]').focus(); await page.keyboard.press('Tab');
  await expect(cell(0, 0)).toBeFocused();
  for (const k of ['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowDown']) await page.keyboard.press(k);
  await expect(cell(1, 2)).toBeFocused();
  await page.keyboard.press('Home'); await expect(cell(1, 0)).toBeFocused();
  await page.keyboard.press('End'); await page.keyboard.press('Enter');
  const n = await page.locator('[data-mx-key] li').count();
  await expect(cell(1, n - 1)).toBeFocused();
  await expect(cell(1, n - 1)).toHaveAttribute('aria-selected', 'true');
  expect(await page.locator('[data-mx-grid] [tabindex="0"]').count()).toBe(1);
  const name = (await cell(1, n - 1).getAttribute('aria-label'))!;
  await expect(page.locator('[data-mx-pair]')).toContainText(name);
  const picked = await page.locator('[data-mx="row"]').inputValue();
  expect(await page.locator('.x-cube[data-role="start"]').getAttribute('data-id')).toBe(picked);
  // The selects say the same thing with large targets.
  const link = (await data(page)).edges[0];
  await page.locator('[data-mx="row"]').selectOption(link.a); await page.locator('[data-mx="col"]').selectOption(link.b);
  expect(await lit(page)).toEqual([[link.a, link.b].sort().join(' ')]);
  // «Cammino» takes the map, then the matrix takes it back, then a cube.
  await page.locator('[data-act="path"]').click();
  expect(await lit(page)).toEqual([]);
  await toPane(page, 'Matrice');
  await cell(0, 1).click();
  await expect(page.locator('[data-act="path"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.x-cube[data-role="start"]')).toHaveCount(1);
  await page.locator('.x-key').first().focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.x-cube[data-role="start"]')).toHaveCount(0);
  await expect(page.locator('.x-cube[data-role="chosen"]')).toHaveCount(1);
});

for (const theme of THEMES) for (const w of [1280, 390]) test(`RV31E-7 · axe with a pair and with an eigenvector; nothing overflows · ${theme} · ${w}`, async ({ page }) => {
  await open(page, { theme, w, h: w === 390 ? 844 : 800 });
  await toPane(page, 'Matrice');
  const axe = async () => { const r = await new AxeBuilder({ page }).include('[data-x3d]').analyze(); expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]); };
  await page.locator('[data-mx="links"]').selectOption('hand');
  await page.locator('[data-mx-grid] td:has(i.via)').first().click();
  await page.locator('[data-matrix-pane] summary').click();
  await axe();
  await page.locator('[data-mx="show"]').check();
  await axe();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  for (const s of ['.x3d-leaf', '.x-mx']) expect(await page.locator(s).evaluate((e) => e.scrollWidth - e.clientWidth), s).toBeLessThanOrEqual(0);
  for (const c of await page.locator('[data-matrix-pane] :is(button, select, summary, .x3d-check)').all()) expect((await c.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
