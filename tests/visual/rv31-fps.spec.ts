// RV31D-7: the frame rate of Esplora with what this phase draws over the cubes. In the «fps» project, one test at a time;
// same method and bar as F4c-41 (fps.spec.ts): an emulated Pixel 7, CPU slowed 6 times, requestAnimationFrame over 2 s.
import { test, expect, devices, type Page } from '@playwright/test';

const MIN_FPS = 45, RATE = 6;
const { defaultBrowserType: _ignored, ...PIXEL7 } = devices['Pixel 7'];
test.use(PIXEL7);
const press = (p: Page, sel: string) => p.locator(sel).first().evaluate((e: HTMLElement) => e.click());
const tree = async (p: Page) => {
  await press(p, '.x-key'); await press(p, '[data-act="path"]');
  for (let i = 0; i < 12; i++) await press(p, '[data-pt-go="1"]');
  await press(p, '[data-act="sheet-close"]'); // the whole stage, the largest picture
};
const SCENES: { name: string; before?: (p: Page) => Promise<void>; during: (p: Page) => Promise<void>; drawn: string }[] = [
  // The camera turns, and at the same time every height changes: a new root is chosen.
  { name: 'the tree on, the camera flies and the root changes', before: tree, drawn: '.x-branches',
    during: async (p) => { await p.keyboard.press('q'); await p.locator('[data-pt="start"]').evaluate((e: HTMLSelectElement) => { e.selectedIndex = 6; e.dispatchEvent(new Event('change', { bubbles: true })); }); } },
  { name: 'a lever moves every cube, outlines on', drawn: '.x-was.up',
    during: (p) => p.locator('#x-decay').evaluate((e: HTMLInputElement) => { e.value = '0.9'; e.dispatchEvent(new Event('input', { bubbles: true })); }) },
];
for (const s of SCENES) test(`RV31D-7 · ≥ ${MIN_FPS} fps at CPU ×${RATE} on an emulated phone · ${s.name}`, async ({ page, context }) => {
  await page.addInitScript(() => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'on'); } catch {} });
  await page.goto('/esplora/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await s.before?.(page);
  await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const run = page.evaluate((sel) => new Promise<{ t: number[]; moved: number }>((done) => {
    const t: number[] = [], seen = new Set<string>(), t0 = performance.now(), el = document.querySelector(sel)!;
    const f = (now: number) => { t.push(now); seen.add(el.getAttribute('d') ?? ''); if (now - t0 < 2000) requestAnimationFrame(f); else done({ t, moved: seen.size }); };
    requestAnimationFrame(f);
  }), s.drawn);
  await s.during(page);
  const { t, moved } = await run;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b), fps = (d.length / (t[t.length - 1] - t[0])) * 1000;
  console.log(`RV31D-7 ${s.name}: ${fps.toFixed(1)} fps, p95 ${d[Math.floor(d.length * 0.95)].toFixed(1)} ms, worst ${d[d.length - 1].toFixed(1)} ms, ${moved} different frames`);
  expect(moved).toBeGreaterThan(20); // it really was flying
  expect(fps).toBeGreaterThanOrEqual(MIN_FPS);
});
