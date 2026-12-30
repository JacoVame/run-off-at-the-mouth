// Spec EX2a, EX2-3: how long a change takes to show. In the «fps» project, one test at a time (CHI4-11): among the other
// tests on the CI runner it measured their load (112 ms and 95 ms on 2026-12-30, against 79 and 52 on its own).
import { test, expect, type Page } from '@playwright/test';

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
      for (const [k, vals] of [['w-analogo', ['5', '2.5', '6', '3', '4']], ['resolution', ['2', '0.5', '3', '1.5', '1']], ['until', ['5', '7', '3', '8', '6']], ['words', ['0.05', '0.1', '0.03', '0.12', '0.07']], ['shake', ['0.3', '0.6', '0.9', '0.5', '0.2']]] as const) {
        const el = document.querySelector<HTMLInputElement>(`[data-lab="${k}"]`)!, all: number[] = [];
        for (const v of vals) {
          await new Promise((r) => setTimeout(r, 400)); await frame(); // the previous change is over, text included
          const table = document.querySelector('[data-lab-table]')!, seen = new Promise((r) => { new MutationObserver((_, o) => { o.disconnect(); r(0); }).observe(table, { childList: true }); });
          el.value = v;
          const a = performance.now();
          el.dispatchEvent(new Event('input', { bubbles: true }));
          if (k === 'shake' || k === 'words') await seen; // these two only write text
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
