import { test, expect, devices, type Page } from '@playwright/test';
import { manyArticles } from './many-articles';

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
  { name: 'home · camera flies to a column', path: '/', during: (p) => p.locator('.h-cube').nth(1).press('Enter') },
  { name: 'home · drift after a selection', path: '/', before: async (p) => { await p.locator('.h-cube').nth(1).press('Enter'); await p.waitForTimeout(1500); } },
  { name: 'esplora · camera flies to a cube', path: '/esplora/', during: (p) => p.locator('.x-key').first().press('Enter') },
  { name: 'esplora · at rest', path: '/esplora/' },
  { name: 'reading · title cube tumbles', path: '/p/riemann-e-le-macchine/' },
  // F4c-54e: the Leggi scene (a sphere until LEGGI3, the brain since) while a selection pans it.
  { name: 'leggi · selection pans the brain', path: '/leggi/', during: (p) => p.locator('.l-cube').first().press('Enter') },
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

// F4c-50 (author 2026-12-07): the same bar during a continuous 2 s gesture on the Esplora map (CDP touch input, one
// move every ~16 ms): one finger pans, two fingers twist. The camera must actually have moved.
const GESTURES: { name: string; at: (k: number, cx: number, cy: number) => { x: number; y: number }[] }[] = [
  { name: 'one-finger pan', at: (k, cx, cy) => [{ x: cx + 90 * Math.sin(k * Math.PI * 2), y: cy + 60 * Math.sin(k * Math.PI * 4) }] },
  { name: 'two-finger twist', at: (k, cx, cy) => { const a = k * Math.PI; return [{ x: cx - 70 * Math.cos(a), y: cy - 70 * Math.sin(a) }, { x: cx + 70 * Math.cos(a), y: cy + 70 * Math.sin(a) }]; } },
];
for (const g of GESTURES) {
  test(`F4c-50 · ≥ ${MIN_FPS} fps at CPU ×${RATE} on an emulated phone · esplora · 2 s ${g.name}`, async ({ page, context }) => {
    await page.addInitScript(() => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'on'); } catch {} });
    await page.goto('/esplora/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    const st = (await page.locator('.x3d-stage').boundingBox())!;
    const cx = st.x + st.width / 2, cy = st.y + st.height * 0.6;
    const before = await page.locator('.x3d-stage').evaluate((s: HTMLElement) => s.dataset.az + '|' + s.dataset.pan);
    const cdp = await context.newCDPSession(page);
    const tp = (k: number) => g.at(k, cx, cy).map((p, i) => ({ ...p, id: i + 1 }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(0) });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const run = frames(page);
    const t0 = Date.now();
    let moves = 0;
    while (Date.now() - t0 < 2000) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp((Date.now() - t0) / 2000) });
      moves++;
      await new Promise((r) => setTimeout(r, 16));
    }
    const r = stats(await run);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const after = await page.locator('.x3d-stage').evaluate((s: HTMLElement) => s.dataset.az + '|' + s.dataset.pan);
    console.log(`F4c-50 ${g.name}: ${r.fps.toFixed(1)} fps, p95 ${r.p95.toFixed(1)} ms, worst ${r.worst.toFixed(1)} ms, ${moves} moves, camera ${before} → ${after}`);
    expect(after).not.toBe(before);
    expect(moves).toBeGreaterThan(40);
    expect(r.fps).toBeGreaterThanOrEqual(MIN_FPS);
  });
}

// CHI3D-9: the three lenses of «Chi sono» exist only from 47.5rem × 32em, so they are measured on a desktop viewport at
// the same CPU ×6: the camera flies to an entry (arrow on the stage) and, with motion on, the lens defocus runs.
// CHI4-11 (author 2026-12-26, «Mediana di 5 prove, CPU ×6»): single runs on the CI runner spread by up to 15 fps with
// its load, five runs in a row by about 3; the test runs the scenario five times in fresh pages and judges the median.
const CHI_RUNS = 5;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[(s.length - 1) >> 1] / 2 + s[s.length >> 1] / 2; };
test.describe('CHI3D-9 · lenses', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  for (const lens of ['elica', 'strati', 'sentiero'] as const) {
    test(`CHI3D-9 · median of ${CHI_RUNS} ≥ ${MIN_FPS} fps at CPU ×${RATE} · chi · ${lens} · fly to an entry, then change lens`, async ({ browser }) => {
      test.setTimeout(180_000);
      const all: number[] = [];
      for (let k = 0; k < CHI_RUNS; k++) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
        const page = await context.newPage();
        await page.addInitScript((l) => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'on'); localStorage.setItem('chi-lente', l); } catch {} }, lens);
        await page.goto('/chi/', { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.locator(`figure.cx-form[data-form="${lens}"] .cx-svg`).focus();
        await page.waitForTimeout(1500);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
        const run = frames(page);
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(1000);
        const next = lens === 'elica' ? 'strati' : lens === 'strati' ? 'sentiero' : 'elica';
        await page.locator(`.cx-lens[data-form="${next}"]`).click();
        const r = stats(await run);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        all.push(r.fps);
        console.log(`CHI3D-9 ${lens} run ${k + 1}: ${r.fps.toFixed(1)} fps, p95 ${r.p95.toFixed(1)} ms, worst ${r.worst.toFixed(1)} ms`);
        await context.close();
      }
      const m = median(all);
      console.log(`CHI3D-9 ${lens}: median ${m.toFixed(1)} fps (min ${Math.min(...all).toFixed(1)}, max ${Math.max(...all).toFixed(1)})`);
      expect(m).toBeGreaterThanOrEqual(MIN_FPS);
    });
  }
});

// LEGGI3-8 (spec LEGGI3, the brain): the CHI3D-9 rule, median of 5 fresh pages at CPU ×6 on a desktop viewport, for
// a selection that pans and turns the brain, and for 2 s of continuous mouse drag (the view moves on every event, so
// the coarse drawing of «D» is what is measured).
// LEGGI4-7: the same with the outer shape and the neurons, and with 300 articles (manyArticles).
test.describe('LEGGI3-8, LEGGI4-7 · brain', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  const CASES: { name: string; run: (p: Page) => Promise<void> }[] = [
    { name: 'selection pans and turns the brain', run: async (p) => { await p.locator('.l-cube').first().press('Enter'); await p.waitForTimeout(1500); } },
    { name: '2 s mouse drag', run: async (p) => {
      const b = (await p.locator('.l3d-stage').boundingBox())!, cx = b.x + b.width * 0.3, cy = b.y + b.height * 0.5;
      await p.mouse.move(cx, cy); await p.mouse.down();
      const t0 = Date.now();
      while (Date.now() - t0 < 2000) { const k = (Date.now() - t0) / 2000; await p.mouse.move(cx + 120 * Math.sin(k * Math.PI * 2), cy + 60 * Math.sin(k * Math.PI * 4)); await new Promise((r) => setTimeout(r, 16)); }
      await p.mouse.up();
    } },
  ];
  for (const n of [0, 300]) for (const c of CASES) {
    const id = n ? `LEGGI4-7 · ${n} articles` : 'LEGGI3-8, LEGGI4-7';
    test(`${id} · median of ${CHI_RUNS} ≥ ${MIN_FPS} fps at CPU ×${RATE} · leggi · ${c.name}`, async ({ browser }) => {
      test.setTimeout(180_000);
      const all: number[] = [];
      for (let k = 0; k < CHI_RUNS; k++) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
        const page = await context.newPage();
        await page.addInitScript(() => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'on'); } catch {} });
        if (n) await manyArticles(page, n);
        await page.goto('/leggi/', { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('.l3d-stage')?.dataset.brain) > 0);
        await page.waitForTimeout(500);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
        const run = frames(page);
        await c.run(page);
        const r = stats(await run);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        all.push(r.fps);
        console.log(`${id} ${c.name} run ${k + 1}: ${r.fps.toFixed(1)} fps, p95 ${r.p95.toFixed(1)} ms, worst ${r.worst.toFixed(1)} ms`);
        await context.close();
      }
      const m = median(all);
      console.log(`${id} ${c.name}: median ${m.toFixed(1)} fps (min ${Math.min(...all).toFixed(1)}, max ${Math.max(...all).toFixed(1)})`);
      expect(m).toBeGreaterThanOrEqual(MIN_FPS);
    });
  }
});
