import { expect, type Page } from '@playwright/test';

// One wheel gesture, on a runner of any speed (RV31D-F8). The page ends a gesture after 220 ms without wheel events
// (WHEEL_GAP in src/scripts/panelWheel.ts, the same number inline in the reader). A runner that stalls for longer between
// two events of the test made two gestures of one, and the test then blamed the page for a page too many.
// Here the page's own rule still runs, with its own timer: only, while the test is in the middle of a gesture, a timer
// that expires waits for the gesture's end instead of closing it. A later event cancels it, as it does in the page.
const GAP = 220;
interface Gate { held: boolean; live: Set<number>; due: Map<number, () => void>; seen: number }
type W = Window & typeof globalThis & { __wheel: Gate };

/** Before `goto`. */
export async function gateWheel(page: Page) {
  await page.addInitScript((gap) => {
    const w = window as unknown as W, set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
    const g: Gate = (w.__wheel = { held: false, live: new Set(), due: new Map(), seen: 0 });
    w.setTimeout = ((f: TimerHandler, ms?: number, ...a: unknown[]) => {
      if (ms !== gap || typeof f !== 'function') return set(f, ms, ...a);
      const run = () => { g.live.delete(id); f(...a); };
      const id: number = set(() => { if (g.held) g.due.set(id, run); else run(); }, ms);
      g.live.add(id); g.seen++;
      return id;
    }) as typeof window.setTimeout;
    w.clearTimeout = ((id?: number) => { if (id !== undefined) { g.live.delete(id); g.due.delete(id); } clear(id); }) as typeof window.clearTimeout;
  }, GAP);
}

/** The events of one gesture, 16 ms apart, then the quiet that ends it: when this returns, the page has closed the gesture.
 *  `timed: false` = the page must ignore these events (Ctrl+wheel); otherwise it must have started its timer, or the page's
 *  gap is no longer GAP and this file has to follow. */
export async function wheelGesture(page: Page, events: [dx: number, dy: number][], o: { timed?: boolean } = {}) {
  const before = await page.evaluate(() => { const g = (window as unknown as W).__wheel; g.held = true; return g.seen; });
  for (const [dx, dy] of events) { await page.mouse.wheel(dx, dy); await page.waitForTimeout(16); }
  const seen = await page.evaluate(() => { const g = (window as unknown as W).__wheel; g.held = false; for (const [id, run] of [...g.due]) { g.due.delete(id); run(); } return g.seen; });
  if (o.timed ?? true) expect(seen, 'the page timed the gesture').toBeGreaterThan(before);
  else expect(seen, 'the page left the gesture alone').toBe(before);
  await page.waitForFunction(() => (window as unknown as W).__wheel.live.size === 0);
  await page.waitForTimeout(100);
}
