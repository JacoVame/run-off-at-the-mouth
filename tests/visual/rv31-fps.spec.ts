// RV31D-7, RV31F-5: the frame rate of Esplora with what these phases draw. In the «fps» project, one test at a time; same
// method and bar as F4c-41 (fps-median.ts): an emulated Pixel 7, CPU slowed 6 times, the median of five fresh pages.
import { test, devices, type Page } from '@playwright/test';
import { medianFps, MIN_FPS, RATE, RUNS, type Scene } from './fps-median';

const { defaultBrowserType: _ignored, ...PIXEL7 } = devices['Pixel 7'];
test.use(PIXEL7);
test.beforeEach(() => { test.setTimeout(180_000); });
const press = (p: Page, sel: string) => p.locator(sel).first().evaluate((e: HTMLElement) => e.click());
const slide = (p: Page, sel: string, value: string) => p.locator(sel).evaluate((e: HTMLInputElement, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
const tree = async (p: Page) => {
  await press(p, '.x-key'); await press(p, '[data-act="path"]');
  for (let i = 0; i < 12; i++) await press(p, '[data-pt-go="1"]');
  await press(p, '[data-act="sheet-close"]'); // the whole stage, the largest picture
  await p.waitForTimeout(1500);
};
const gravity = async (p: Page) => { await press(p, '[data-gv="on"]'); await p.waitForTimeout(1500); };
const SCENES: Omit<Scene, 'path' | 'context'>[] = [
  // The camera turns, and at the same time every height changes: a new root is chosen.
  { id: 'RV31D-7', name: 'the tree on, the camera flies and the root changes', before: tree, drawn: '.x-branches',
    during: async (p) => { await p.keyboard.press('q'); await p.locator('[data-pt="start"]').evaluate((e: HTMLSelectElement) => { e.selectedIndex = 6; e.dispatchEvent(new Event('change', { bubbles: true })); }); } },
  { id: 'RV31D-7', name: 'a lever moves every cube, outlines on', before: (p) => p.waitForTimeout(1500), drawn: '.x-was.up', during: (p) => slide(p, '#x-decay', '0.9') },
  { id: 'RV31F-5', name: 'gravity on, the camera flies to a cube', before: gravity, drawn: '.x-pull-line', during: (p) => press(p, '.x-key') },
  { id: 'RV31F-5', name: 'gravity on, the camera flies and every mass changes', before: gravity, drawn: '.x-pull-line',
    during: async (p) => { await p.keyboard.press('q'); await slide(p, '[data-gv="mass"]', '1.6'); } },
];
for (const s of SCENES) test(`${s.id} · median of ${RUNS} ≥ ${MIN_FPS} fps at CPU ×${RATE} on an emulated phone · ${s.name}`, ({ browser }) => medianFps(browser, { ...s, path: '/esplora/', context: PIXEL7 }));
