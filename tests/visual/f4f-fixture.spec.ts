import { test, expect, type Page } from '@playwright/test';

// F4f-4 and F4f-7 (spec docs/spec/F4f-author-fixes-1211.md), on `astro dev` with AUDIO_FIXTURE=1: three silent test
// tracks generated here and served through page.route (as in audio-fixture.spec.ts).

function silentWav(seconds: number, rate = 8000): Buffer {
  const data = seconds * rate * 2;
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(data, 40);
  return b;
}
const WAV = silentWav(30);

/** `refuse`: the first play() on each page that is not from a press is rejected, as a browser that blocks sound
 *  without a gesture on the new page (Firefox's default) would do. */
async function prepare(page: Page, w = 1280, refuse = false) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.route('**/audio/__fixture__-*.wav', (r) => {
    const m = /bytes=(\d+)-(\d*)/.exec(r.request().headers()['range'] ?? '');
    if (!m) return r.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: WAV });
    const start = Number(m[1]);
    const end = m[2] ? Math.min(Number(m[2]), WAV.length - 1) : WAV.length - 1;
    return r.fulfill({ status: 206, contentType: 'audio/wav', body: WAV.subarray(start, end + 1),
      headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${WAV.length}` } });
  });
  await page.addInitScript((refuse) => {
    const w = window as unknown as { __plays: number; __el: HTMLMediaElement | null; __gesture: boolean };
    w.__plays = 0; w.__el = null; w.__gesture = false;
    addEventListener('pointerdown', () => { w.__gesture = true; }, true);
    addEventListener('keydown', () => { w.__gesture = true; }, true);
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      w.__plays++; w.__el = this;
      if (refuse && !w.__gesture) return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
      return orig.call(this);
    };
  }, refuse);
}
const el = (page: Page) => page.evaluate(() => {
  const e = (window as unknown as { __el: HTMLMediaElement | null }).__el;
  return e ? { src: new URL(e.src).pathname, t: e.currentTime, paused: e.paused } : null;
});
const plays = (page: Page) => page.evaluate(() => (window as unknown as { __plays: number }).__plays);
const playBtn = (page: Page) => page.locator('[data-audio-play]');

test('F4f-4 · music on: the next page resumes it by itself, same track, same point', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('[data-audio-next]').click();
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1500);
  const a = (await el(page))!;
  // The reader's own navigation (a link), as browsers judge it: same origin, after a press on the site.
  await page.locator('nav a[href="/esplora/"]').click();
  await page.waitForURL('**/esplora/');
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  const b = (await el(page))!;
  expect(b.src).toBe(a.src);
  expect(b.t).toBeGreaterThan(a.t - 0.5);
});

test('F4f-4 · where the browser refuses, the first tap anywhere resumes it', async ({ page }) => {
  await prepare(page, 1280, true);
  await page.goto('/', { waitUntil: 'networkidle' });
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('nav a[href="/leggi/"]').click();
  await page.waitForURL('**/leggi/');
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await page.mouse.click(5, 300);
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
});

test('F4f-4 · paused or never started: nothing plays on the next page (D3)', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.goto('/esplora/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  expect(await plays(page)).toBe(0);
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  expect(await plays(page)).toBe(0);
});

test('F4f-7 · the header shows the current track, small, after the first press; one row 320–1600 px', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-audio-now]')).toBeHidden();
  await playBtn(page).click();
  await expect(page.locator('[data-audio-now]')).toHaveText('Traccia di prova 1 (silenzio) · Prova');
  await page.locator('[data-audio-next]').click();
  await expect(page.locator('[data-audio-now]')).toHaveText('Traccia di prova 2 (silenzio) · Prova');
  // Small: under the controls' own text size.
  const fs = await page.locator('[data-audio-now]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const ctl = await playBtn(page).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(fs).toBeLessThan(ctl);
  const heights = new Set<number>();
  for (const w of [320, 390, 820, 1000, 1280, 1600]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.waitForTimeout(100);
    heights.add(Math.round((await page.locator('header.site').boundingBox())!.height));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}`).toBe(0);
  }
  expect(heights.size).toBe(1);
});
