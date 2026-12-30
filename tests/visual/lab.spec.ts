// Spec EX2a: the experiments of Esplora, pane «Prova» (EX2-1, 3, 4, 6). The measures themselves: tests/lab.test.ts.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { compute, defaults } from '../../src/lib/graph/lab.ts';

type Data = { nodes: { id: string; kind: string; title: string; pagerank: number; betweenness: number; community: number; gulpease: number | null; minutes: number | null }[]; edges: { a: string; b: string; type: string; distance: number; derived: boolean }[] };
const pane = '[data-lab-pane]';
async function open(page: Page, query = '', o: { theme?: string; w?: number; h?: number } = {}) {
  await page.setViewportSize({ width: o.w ?? 1280, height: o.h ?? 900 });
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch {} }, o.theme ?? 'neon-viola');
  await page.goto('/esplora/' + query, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]');
}
const openPane = async (page: Page) => { await page.locator('[data-act="lab"]').click(); await expect(page.locator(pane)).toBeVisible(); };
const data = (page: Page) => page.evaluate(() => JSON.parse(document.getElementById('map-data')!.textContent!)) as Promise<Data>;
const scene = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.x-cube')].map((c) => [c.dataset.id!, c.dataset.h!, c.style.getPropertyValue('--top')].join(' ')).sort());
const box = (page: Page, name: string) => page.locator(`${pane} details`, { has: page.locator('summary', { hasText: name }) });
const set = (page: Page, k: string, v: string) => page.locator(`[data-lab="${k}"]`).fill(v);

test('EX2-1 · untouched, the browser gives the measures of the build: heights, groups, bridge', async ({ page }) => {
  await open(page);
  const d = await data(page), r = compute(d.nodes, d.edges, defaults()), max = Math.max(...([...r.value.values()] as number[]));
  for (const n of d.nodes) {
    expect(Math.abs((r.value.get(n.id) as number) / max - n.pagerank)).toBeLessThan(1e-6);
    expect(r.group.get(n.id)).toBe(n.community);
    expect(Number(await page.locator(`.x-cube[data-id="${n.id}"]`).getAttribute('data-h'))).toBeCloseTo(30 + n.pagerank * 110, 1);
  }
  expect(d.nodes.find((n) => n.betweenness === 1)!.id).toBe(r.bridge);
  await expect(page.locator(`.x-cube[data-id="${r.bridge}"] .x-bridge`)).toHaveCount(1);
});

test('EX2-4 · each experiment changes the map and the address; the address gives it back; «Ripristina» undoes all', async ({ page }) => {
  await open(page); await openPane(page);
  const start = await scene(page), d = await data(page), post = d.nodes.filter((n) => n.kind === 'post');
  const steps: [string, () => Promise<unknown>, RegExp][] = [
    ['Che cosa mostra', () => page.locator('[data-lab="height"]').selectOption('minuti'), /altezza=minuti/],
    ['Che cosa mostra', () => page.locator('[data-lab="colour"]').selectOption('data'), /colore=data/],
    ['Le mie ipotesi', () => set(page, 'w-analogo', '8'), /analogo=8/],
    ['Le mie ipotesi', () => page.locator('[data-lab="tags"]').uncheck(), /senza-tag=1/],
    ['Visto da qui', () => page.locator('[data-lab="from"]').selectOption(post[0].id), /da=/],
    ['Togli un articolo', () => page.locator('[data-lab="without"]').selectOption(post[1].id), /senza=/],
  ];
  for (const [name, act, url] of steps) {
    if (!(await box(page, name).getAttribute('open').then((v) => v !== null))) await box(page, name).locator('summary').click();
    expect(await page.locator(`${pane} details[open]`).count()).toBe(1); // one experiment open at a time (EX2-D4)
    await act();
    await expect(page).toHaveURL(url);
    await expect(page.locator('[data-act="lab"]')).toHaveText('Prova: attiva');
    const now = await scene(page);
    expect(now, name).not.toEqual(start);
    const other = await page.context().newPage();
    await open(other, new URL(page.url()).search);
    expect(await scene(other), `${name}, from its address`).toEqual(now);
    await other.close();
    await page.locator('[data-lab-reset]').click();
    expect(await scene(page), `${name}, reset`).toEqual(start);
    expect(new URL(page.url()).search).toBe('');
  }
});

test('EX2-4 · an address with nonsense opens the plain map', async ({ page }) => {
  await open(page, '?altezza=x&analogo=-3&senza=%3Cb%3E&scossa=9');
  await expect(page.locator('[data-act="lab"]')).toHaveText('Prova');
});

test('EX2 M5, M2 · an essay taken away lies flat and loses its links; without tags only written links are left', async ({ page }) => {
  await open(page);
  const d = await data(page), e = d.edges.find((x) => !x.derived)!;
  await open(page, `?senza=${e.a.slice(2)}`); await openPane(page);
  await expect(page.locator(`.x-cube[data-id="${e.a}"]`)).toHaveAttribute('data-h', '6.00');
  expect(await page.locator('.x-link').evaluateAll((l, id) => l.filter((x) => (x as HTMLElement).dataset.a === id || (x as HTMLElement).dataset.b === id).every((x) => (x as SVGElement).style.display === 'none'), e.a)).toBe(true);
  await expect(page.locator('[data-lab-table] tbody tr')).toHaveCount(d.nodes.length - 1);
  await box(page, 'Togli un articolo').locator('summary').click();
  await expect(page.locator('[data-lab-loss]')).toContainText('Pezzi separati: prima');
  await open(page, '?senza-tag=1');
  expect(await page.locator('.x-link.tag').evaluateAll((l) => l.every((x) => (x as SVGElement).style.display === 'none'))).toBe(true);
});

test('EX2-6 · from the keyboard: the button, an experiment, a slider, the reset; the result is text', async ({ page }) => {
  await open(page);
  await page.locator('[data-act="lab"]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator(pane)).toBeVisible();
  await box(page, 'Quanto è solido').locator('summary').focus(); await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-lab="shake"]')).toBeFocused();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/scossa=0.5/);
  await expect(page.locator('[data-lab-hold]')).toContainText('tengono il loro posto');
  await expect(page.locator('[data-lab-table] thead')).toContainText('Tiene il posto');
  await expect(page.locator('[data-lab-table] tbody tr').first()).toContainText('%');
  await page.locator('[data-lab-reset]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-act="lab"]')).toHaveText('Prova');
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('SUMMARY');
});

for (const theme of ['neon-viola', 'neon-corallo', 'ambra']) for (const w of [1280, 390])
  test(`EX2-6 · axe, every experiment open, no sideways scroll · ${theme} · ${w}`, async ({ page }) => {
    await open(page, '?scossa=0.4&colore=livello', { theme, w, h: w === 390 ? 844 : 900 }); await openPane(page);
    for (const s of await page.locator(`${pane} summary`).all()) {
      if (!(await s.evaluate((e) => (e.parentElement as HTMLDetailsElement).open))) await s.click();
      const axe = await new AxeBuilder({ page }).include('[data-x3d]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.locator('.x3d-leaf').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  });

// EX2-3: from the input event to the end of the frame that draws the map; for «Quanto è solido?», which leaves the map as
// it is, to the end of the frame that shows its ranking. Median of five, on a slowed CPU. The page's own nodes, then 150
// made up: the floor has 13 x 13 = 169 cells, so 300 cubes cannot stand on it (300 nodes: computing time alone, in the spec).
test('EX2-3 · a change redraws within 100 ms at CPU x6', async ({ page }) => {
  test.setTimeout(90_000); // the made-up nodes, slowed six times, are reported and not bounded
  const time = async () => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const t = await page.evaluate(async () => {
      const out: Record<string, number> = {}, frame = () => new Promise((r) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }));
      for (const [k, vals] of [['w-analogo', ['5', '2.5', '6', '3', '4']], ['shake', ['0.3', '0.6', '0.9', '0.5', '0.2']]] as const) {
        const el = document.querySelector<HTMLInputElement>(`[data-lab="${k}"]`)!, all: number[] = [];
        for (const v of vals) {
          await new Promise((r) => setTimeout(r, 400)); await frame(); // the previous change is over, text included
          const table = document.querySelector('[data-lab-table]')!, seen = new Promise((r) => { new MutationObserver((_, o) => { o.disconnect(); r(0); }).observe(table, { childList: true }); });
          el.value = v;
          const a = performance.now();
          el.dispatchEvent(new Event('input', { bubbles: true }));
          if (k === 'shake') await seen;
          await frame();
          all.push(performance.now() - a);
        }
        out[k] = Math.round(all.sort((a, b) => a - b)[2]);
      }
      return out;
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    return t;
  };
  await open(page); await openPane(page);
  const real = await time(), n = (await data(page)).nodes.length;
  await page.route('**/esplora/', async (route) => {
    const res = await route.fetch(), html = await res.text();
    const d = JSON.parse(html.match(/id="map-data">([\s\S]*?)<\/script>/)![1]) as Data;
    const nodes = Array.from({ length: 150 }, (_, i) => ({ ...d.nodes[i % d.nodes.length], id: 'p:n' + i, x: 70 + (i % 20) * 45, y: 70 + Math.floor(i / 20) * 66 }));
    const edges = Array.from({ length: 450 }, (_, i) => ({ a: 'p:n' + (i % 150), b: 'p:n' + ((i * 7 + 1 + Math.floor(i / 150) * 31) % 150), type: i % 3 ? 'tag' : 'analogo', distance: i % 3 ? 4 : 2, derived: i % 3 > 0 })).filter((e) => e.a !== e.b);
    await route.fulfill({ response: res, body: html.replace(/(id="map-data">)[\s\S]*?(<\/script>)/, (_, a, b) => a + JSON.stringify({ ...d, nodes, edges }) + b) });
  });
  await open(page); await openPane(page);
  const many = await time();
  console.log(`EX2-3 CPU x6, ms from input to drawn frame: ${n} nodes ${JSON.stringify(real)}; 150 nodes ${JSON.stringify(many)}`);
  expect(Math.max(...Object.values(real))).toBeLessThanOrEqual(100);
});
