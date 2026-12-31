import { test, expect, devices, type Page } from '@playwright/test';
import { manyArticles } from './many-articles';
import { medianFps, median, MIN_FPS, RATE, RUNS, type Scene } from './fps-median';

// F4c-41 (author 2026-12-07): on an emulated phone (Pixel 7 profile, CPU slowed 6× through CDP) every 3D scene keeps
// ≥ 45 frames per second. Frames are requestAnimationFrame intervals over 2 s: main-thread frames, which is where
// Esplora draws; compositor-only CSS animations (home) are not fully counted by this method.
// Since 2026-12-31 (author) it is the median of five fresh pages, like the others: fps-median.ts.
const { defaultBrowserType: _ignored, ...PIXEL7 } = devices['Pixel 7'];
const DESKTOP = { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 };
const title = (id: string, what: string) => `${id} · median of ${RUNS} ≥ ${MIN_FPS} fps at CPU ×${RATE} · ${what}`;
test.use(PIXEL7);
test.beforeEach(() => { test.setTimeout(180_000); });

const wait = (ms: number) => (p: Page) => p.waitForTimeout(ms);
const SCENES: Pick<Scene, 'name' | 'path' | 'before' | 'during'>[] = [
  { name: 'home · camera flies to a column', path: '/', before: wait(800), during: (p) => p.locator('.h-cube').nth(1).press('Enter') },
  { name: 'home · drift after a selection', path: '/', before: async (p) => { await p.locator('.h-cube').nth(1).press('Enter'); await p.waitForTimeout(2300); } },
  { name: 'esplora · camera flies to a cube', path: '/esplora/', before: wait(800), during: (p) => p.locator('.x-key').first().press('Enter') },
  { name: 'esplora · at rest', path: '/esplora/', before: wait(800) },
  { name: 'reading · title cube tumbles', path: '/p/riemann-e-le-macchine/', before: wait(800) },
  // F4c-54e: the Leggi scene (a sphere until LEGGI3, the brain since) while a selection pans it.
  { name: 'leggi · selection pans the brain', path: '/leggi/', before: wait(800), during: (p) => p.locator('.l-cube').first().press('Enter') },
];
for (const s of SCENES) test(title('F4c-41', `on an emulated phone · ${s.name}`), ({ browser }) => medianFps(browser, { id: 'F4c-41', context: PIXEL7, ...s }));

// F4c-50 (author 2026-12-07): the same bar during a continuous 2 s gesture on the Esplora map (CDP touch input, one
// move every ~16 ms): one finger pans, two fingers twist. The camera must actually have moved, in every run; the number
// of moves sent, which depends on the machine that sends them, is judged like the frame rate, by its median.
const GESTURES: { name: string; at: (k: number, cx: number, cy: number) => { x: number; y: number }[] }[] = [
  { name: 'one-finger pan', at: (k, cx, cy) => [{ x: cx + 90 * Math.sin(k * Math.PI * 2), y: cy + 60 * Math.sin(k * Math.PI * 4) }] },
  { name: 'two-finger twist', at: (k, cx, cy) => { const a = k * Math.PI; return [{ x: cx - 70 * Math.cos(a), y: cy - 70 * Math.sin(a) }, { x: cx + 70 * Math.cos(a), y: cy + 70 * Math.sin(a) }]; } },
];
const camera = (p: Page) => p.locator('.x3d-stage').evaluate((s: HTMLElement) => s.dataset.az + '|' + s.dataset.pan);
for (const g of GESTURES) test(title('F4c-50', `on an emulated phone · esplora · 2 s ${g.name}`), async ({ browser }) => {
  const sent: number[] = [];
  let start = '', tp: (k: number) => { x: number; y: number; id: number }[];
  await medianFps(browser, {
    id: 'F4c-50', name: g.name, path: '/esplora/', context: PIXEL7,
    before: async (p, cdp) => {
      await p.waitForTimeout(800);
      const st = (await p.locator('.x3d-stage').boundingBox())!;
      const cx = st.x + st.width / 2, cy = st.y + st.height * 0.6;
      tp = (k) => g.at(k, cx, cy).map((q, i) => ({ ...q, id: i + 1 }));
      start = await camera(p);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(0) });
    },
    during: async (_p, cdp) => {
      const t0 = Date.now();
      let moves = 0;
      while (Date.now() - t0 < 2000) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp((Date.now() - t0) / 2000) });
        moves++;
        await new Promise((r) => setTimeout(r, 16));
      }
      sent.push(moves);
    },
    after: async (p, cdp) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      expect(await camera(p), 'the gesture moved the camera').not.toBe(start);
    },
  });
  console.log(`F4c-50 ${g.name}: moves sent ${sent.join(', ')}`);
  if (!process.env.FPS_AGAINST) expect(median(sent)).toBeGreaterThan(40);
});

// CHI3D-9: the three lenses of «Chi sono» exist only from 47.5rem × 32em, so they are measured on a desktop viewport at
// the same CPU ×6: the camera flies to an entry (arrow on the stage) and, with motion on, the lens defocus runs.
test.describe('CHI3D-9 · lenses', () => {
  test.use(DESKTOP);
  for (const lens of ['elica', 'strati', 'sentiero'] as const) test(title('CHI3D-9', `chi · ${lens} · fly to an entry, then change lens`), ({ browser }) => medianFps(browser, {
    id: 'CHI3D-9', name: lens, path: '/chi/', context: DESKTOP, storage: { 'chi-lente': lens },
    before: async (p) => { await p.locator(`figure.cx-form[data-form="${lens}"] .cx-svg`).focus(); await p.waitForTimeout(1500); },
    during: async (p) => {
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(1000);
      const next = lens === 'elica' ? 'strati' : lens === 'strati' ? 'sentiero' : 'elica';
      await p.locator(`.cx-lens[data-form="${next}"]`).click();
    },
  }));
});

// LEGGI3-8 (spec LEGGI3, the brain): the CHI3D-9 rule, median of 5 fresh pages at CPU ×6 on a desktop viewport, for
// a selection that pans and turns the brain, and for 2 s of continuous mouse drag (the view moves on every event, so
// the coarse drawing of «D» is what is measured).
// LEGGI4-7: the same with the outer shape and the neurons, and with 300 articles (manyArticles).
test.describe('LEGGI3-8, LEGGI4-7 · brain', () => {
  test.use(DESKTOP);
  const CASES: { name: string; during: (p: Page) => Promise<void> }[] = [
    { name: 'selection pans and turns the brain', during: async (p) => { await p.locator('.l-cube').first().press('Enter'); await p.waitForTimeout(1500); } },
    { name: '2 s mouse drag', during: async (p) => {
      const b = (await p.locator('.l3d-stage').boundingBox())!, cx = b.x + b.width * 0.3, cy = b.y + b.height * 0.5;
      await p.mouse.move(cx, cy); await p.mouse.down();
      const t0 = Date.now();
      while (Date.now() - t0 < 2000) { const k = (Date.now() - t0) / 2000; await p.mouse.move(cx + 120 * Math.sin(k * Math.PI * 2), cy + 60 * Math.sin(k * Math.PI * 4)); await new Promise((r) => setTimeout(r, 16)); }
      await p.mouse.up();
    } },
  ];
  for (const n of [0, 300]) for (const c of CASES) {
    const id = n ? `LEGGI4-7 · ${n} articles` : 'LEGGI3-8, LEGGI4-7';
    test(title(id, `leggi · ${c.name}`), ({ browser }) => medianFps(browser, {
      id, ...c, path: '/leggi/', context: DESKTOP, route: async (p) => { if (n) await manyArticles(p, n); },
      before: async (p) => { await p.waitForFunction(() => Number(document.querySelector<HTMLElement>('.l3d-stage')?.dataset.brain) > 0); await p.waitForTimeout(500); },
    }));
  }
});
