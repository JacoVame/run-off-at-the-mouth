// Spec EX2a: the experiments of Esplora, pane «Prova» (EX2-1, 4, 6). The measures themselves: tests/lab.test.ts; the times: lab-fps.spec.ts.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { compute, defaults } from '../../src/lib/graph/lab.ts';

type Data = { nodes: { id: string; kind: string; title: string; pagerank: number; betweenness: number; community: number; gulpease: number | null; minutes: number | null; publishedAt: number | null }[]; words: [string, string, number, string[]][]; edges: { a: string; b: string; type: string; distance: number; derived: boolean }[] };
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
  const d = await data(page), r = compute(d.nodes, d.edges, defaults()), all = [...r.value.values()] as number[], max = Math.max(...all), low = Math.min(...all) / max;
  for (const n of d.nodes) {
    expect(Math.abs((r.value.get(n.id) as number) / max - n.pagerank)).toBeLessThan(1e-6);
    expect(r.group.get(n.id)).toBe(n.community);
    expect(Number(await page.locator(`.x-cube[data-id="${n.id}"]`).getAttribute('data-h'))).toBeCloseTo(30 + ((n.pagerank - low) / (1 - low)) * 110, 1); // from the lowest to the highest (RV31D-D3)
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
    ['Gruppi', () => set(page, 'resolution', '2'), /gruppi=2/],
    ['Nel tempo', () => set(page, 'until', '5'), /al=2026-/],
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

test('EX2 M7 · at a date: later essays are gone from the scene, the choices and the text; back to today, all return', async ({ page }) => {
  await open(page); await openPane(page);
  const d = await data(page), start = await scene(page), post = d.nodes.filter((n) => n.kind === 'post').sort((a, b) => a.publishedAt! - b.publishedAt!);
  const first = post[0], last = post[post.length - 1], cube = (id: string) => page.locator(`.x-cube[data-id="${id}"]`);
  await box(page, 'Nel tempo').locator('summary').click();
  await set(page, 'until', '4');
  await expect(page.locator('[data-lab-until]')).toHaveText(/^4 articoli, /);
  await expect(cube(first.id)).toBeVisible(); await expect(cube(last.id)).toBeHidden();
  await expect(page.locator('[data-lab-table] tbody tr')).toHaveCount(4);
  await expect(page.locator(`[data-lab="without"] option[value="${last.id}"]`)).toHaveJSProperty('disabled', true);
  await page.locator('[data-lab="until"]').fill(String(await page.locator('[data-lab="until"]').getAttribute('max')));
  await expect(cube(last.id)).toBeVisible();
  expect(await scene(page)).toEqual(start);
  expect(new URL(page.url()).search).toBe('');
});

test('EX2 M4 · more groups to the right, and the text lists every essay once', async ({ page }) => {
  await open(page); await openPane(page); await box(page, 'Gruppi').locator('summary').click();
  const list = page.locator('[data-lab-groups] li'), n = (await data(page)).nodes.length, seen: number[] = [];
  for (const v of ['0.25', '1', '3']) {
    await set(page, 'resolution', v);
    await expect(page.locator('[data-out="resolution"]')).toHaveText(v.replace('.', ','));
    await page.waitForTimeout(300); // the text follows the scene by 120 ms
    seen.push(await list.count());
    expect((await page.locator('[data-lab-table] tbody tr').count())).toBe(n);
  }
  expect(seen[0]).toBeLessThan(seen[1]); expect(seen[1]).toBeLessThan(seen[2]);
});

test('EX2 M8 · pairs above and below the threshold, against the links written by hand; the map stays', async ({ page }) => {
  await open(page); await openPane(page); await box(page, 'Parole in comune').locator('summary').click();
  const start = await scene(page), d = await data(page), hand = new Set(d.edges.filter((e) => !e.derived).map((e) => [e.a, e.b].sort().join()));
  const written = (w: Data['words'][number]) => hand.has([w[0], w[1]].sort().join()), lists = page.locator('[data-lab-words]');
  for (const v of [0.05, 0.09]) {
    await set(page, 'words', String(v));
    await expect(page).toHaveURL(new RegExp('parole=' + v));
    const alike = d.words.filter((w) => w[2] >= v && !written(w)).length, apart = d.words.filter((w) => w[2] < v && written(w)).length;
    const shown = await lists.evaluate((el) => [...el.querySelectorAll('h3')].map((h) => { let c = 0; for (let x = h.nextElementSibling; x && x.tagName !== 'H3'; x = x.nextElementSibling) c += x.tagName === 'UL' ? x.children.length : /^E (\d+)/.test(x.textContent!) ? +x.textContent!.match(/\d+/)![0] : 0; return c; }));
    expect(shown).toEqual([alike, apart]);
  }
  expect(await scene(page)).toEqual(start);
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
