import { test, expect, devices, type Page } from '@playwright/test';

// F4c-41 (author 2026-12-07): on an emulated phone (Pixel 7 profile, CPU slowed 6× through CDP) every 3D scene keeps
// ≥ 45 frames per second. Frames are requestAnimationFrame intervals over 2 s: main-thread frames, which is where
// Esplora draws; compositor-only CSS animations (home) are not fully counted by this method.
const MIN_FPS = 45;
const RATE = 6;
const { defaultBrowserType: _ignored, ...PIXEL7 } = devices['Pixel 7'];
test.use(PIXEL7);

function frames(page: Page, ms = 2000) {
  return page.evaluate((ms) => new Promise<number[]>((done) => {
    const t: number[] = [];
    const t0 = performance.now();
    const f = (now: number) => { t.push(now); if (now - t0 < ms) requestAnimationFrame(f); else done(t); };
    requestAnimationFrame(f);
  }), ms);
}
function stats(t: number[]) {
  const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
  return { fps: d.length / (t[t.length - 1] - t[0]) * 1000, p95: d[Math.floor(d.length * 0.95)], worst: d[d.length - 1] };
}

const SCENES: { name: string; path: string; before?: (p: Page) => Promise<void>; during?: (p: Page) => Promise<void> }[] = [
  { name: 'home · camera flies to a column', path: '/', during: (p) => p.locator('.cube').nth(1).press('Enter') },
  { name: 'home · drift after a selection', path: '/', before: async (p) => { await p.locator('.cube').nth(1).press('Enter'); await p.waitForTimeout(1500); } },
  { name: 'esplora · camera flies to a cube', path: '/esplora/', during: (p) => p.locator('.x-cube').first().press('Enter') },
  { name: 'esplora · at rest', path: '/esplora/' },
  { name: 'reading · title cube tumbles', path: '/p/riemann-e-le-macchine/' },
];

for (const s of SCENES) {
  test(`F4c-41 · ≥ ${MIN_FPS} fps at CPU ×${RATE} on an emulated phone · ${s.name}`, async ({ page, context }) => {
    await page.addInitScript(() => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'on'); } catch {} });
    await page.goto(s.path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    if (s.before) await s.before(page);
    await page.waitForTimeout(800);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const run = frames(page);
    if (s.during) await s.during(page);
    const r = stats(await run);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    console.log(`F4c-41 ${s.name}: ${r.fps.toFixed(1)} fps, p95 ${r.p95.toFixed(1)} ms, worst ${r.worst.toFixed(1)} ms`);
    expect(r.fps).toBeGreaterThanOrEqual(MIN_FPS);
  });
}
