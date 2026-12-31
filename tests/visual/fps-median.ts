// The one way frame rates are judged: the median of five fresh pages at CPU x6, never below 45 fps (CHI4-11, author
// 2026-12-26; extended to every scene on 2026-12-31). A single run on the CI runner spreads by up to 15 fps with its load.
//
// Diagnosis after a red run (`scripts/fps-against.sh`): with FPS_AGAINST set to the address of another build, each run is
// done on both builds, alternated, in the same minutes on the same machine, and the CPU work per frame is written next to
// the frame rate. In that mode nothing is judged: the red test stays red, the log says whether the code or the machine changed.
import { appendFileSync } from 'node:fs';
import { expect, type Browser, type BrowserContextOptions, type CDPSession, type Page } from '@playwright/test';

export const MIN_FPS = 45, RATE = 6, RUNS = 5;
const AGAINST = process.env.FPS_AGAINST, OUT = process.env.FPS_OUT;

export const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };

export interface Scene {
  id: string; name: string; path: string;
  context?: BrowserContextOptions;
  storage?: Record<string, string>;
  /** Before the page is opened (routes, for instance). */
  route?: (p: Page) => Promise<unknown>;
  /** At full speed, before the frames are counted. */
  before?: (p: Page, cdp: CDPSession) => Promise<unknown>;
  /** While the frames are counted. */
  during?: (p: Page, cdp: CDPSession) => Promise<unknown>;
  /** At full speed, after they are counted: the checks that every run must pass. */
  after?: (p: Page, cdp: CDPSession) => Promise<unknown>;
  /** An element whose `d` must keep changing: more than 20 different values in the two seconds. */
  drawn?: string;
}
interface Run { fps: number; p95: number; worst: number; moved: number; work: number | null }

const frames = (page: Page, sel?: string) => page.evaluate((sel) => new Promise<{ t: number[]; moved: number }>((done) => {
  const t: number[] = [], seen = new Set<string>(), el = sel ? document.querySelector(sel)! : null, t0 = performance.now();
  const f = (now: number) => { t.push(now); if (el) seen.add(el.getAttribute('d') ?? ''); if (now - t0 < 2000) requestAnimationFrame(f); else done({ t, moved: seen.size }); };
  requestAnimationFrame(f);
}), sel);
const taskSeconds = async (cdp: CDPSession) => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')!.value;

async function once(browser: Browser, s: Scene, baseURL?: string): Promise<Run> {
  const context = await browser.newContext({ ...s.context, ...(baseURL ? { baseURL } : {}) });
  try {
    const page = await context.newPage();
    if (AGAINST) page.setDefaultTimeout(10_000); // the other build may not have the scene at all
    await page.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } catch {} }, { theme: 'neon-viola', motion: 'on', ...s.storage });
    await s.route?.(page);
    await page.goto(s.path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const cdp = await context.newCDPSession(page);
    await s.before?.(page, cdp);
    if (AGAINST) await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const w0 = AGAINST ? await taskSeconds(cdp) : 0;
    const run = frames(page, s.drawn);
    await s.during?.(page, cdp);
    const { t, moved } = await run;
    const work = AGAINST ? ((await taskSeconds(cdp)) - w0) * 1000 / t.length : null;
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await s.after?.(page, cdp);
    const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
    return { fps: (d.length / (t[t.length - 1] - t[0])) * 1000, p95: d[Math.floor(d.length * 0.95)], worst: d[d.length - 1], moved, work };
  } finally { await context.close(); }
}

const text = (r: Run) => `${r.fps.toFixed(1)} fps, p95 ${r.p95.toFixed(1)} ms, worst ${r.worst.toFixed(1)} ms${r.moved ? `, ${r.moved} different frames` : ''}${r.work === null ? '' : `, ${r.work.toFixed(2)} ms of work per frame`}`;

export async function medianFps(browser: Browser, s: Scene) {
  if (AGAINST) return compare(browser, s, AGAINST);
  const all: number[] = [];
  for (let k = 0; k < RUNS; k++) {
    const r = await once(browser, s);
    console.log(`${s.id} ${s.name}, run ${k + 1}: ${text(r)}`);
    if (s.drawn) expect(r.moved, 'the scene was moving').toBeGreaterThan(20);
    all.push(r.fps);
  }
  const m = median(all);
  console.log(`${s.id} ${s.name}: median ${m.toFixed(1)} fps (min ${Math.min(...all).toFixed(1)}, max ${Math.max(...all).toFixed(1)})`);
  expect(m).toBeGreaterThanOrEqual(MIN_FPS);
}

async function compare(browser: Browser, s: Scene, other: string) {
  const here: Run[] = [], there: Run[] = [];
  let why = '';
  for (let k = 0; k < RUNS; k++) {
    for (const mine of k % 2 ? [false, true] : [true, false]) { // who goes first alternates too
      if (!mine && why) continue;
      try { (mine ? here : there).push(await once(browser, s, mine ? undefined : other)); }
      catch (e) { if (mine) throw e; why = String(e).replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 120); }
    }
  }
  const col = (a: Run[]) => a.length ? `${median(a.map((r) => r.fps)).toFixed(1)} fps | ${median(a.map((r) => r.work!)).toFixed(2)} ms` : `not measurable | ${why.replace(/\|/g, '/')}`;
  const row = `| ${s.id} ${s.name} | ${col(here)} | ${col(why ? [] : there)} |`;
  console.log(row);
  if (OUT) appendFileSync(OUT, row + '\n');
}
