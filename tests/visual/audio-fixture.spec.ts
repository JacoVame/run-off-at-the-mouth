import { test, expect, type Page } from '@playwright/test';

// F4c-e (audio wiring) and FA (playlist), on `astro dev` with AUDIO_FIXTURE=1: the control renders with three test
// tracks whose bytes are generated here and served through page.route, so no test audio is committed or published.

const TRACK = '/audio/__fixture__-1.wav';
const TRACKS = [1, 2, 3].map((n) => `/audio/__fixture__-${n}.wav`);
const PAGES = ['/', '/p/fixture-1/', '/esplora/', '/leggi/', '/non-esiste/'];

/** Mono 16-bit PCM WAV of silence. */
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

async function prepare(page: Page, w = 1280) {
  await page.setViewportSize({ width: w, height: 800 });
  // Range requests are answered (206) so the element is seekable, as with a real static server.
  await page.route('**/audio/__fixture__-*.wav', (r) => {
    const m = /bytes=(\d+)-(\d*)/.exec(r.request().headers()['range'] ?? '');
    if (!m) return r.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: WAV });
    const start = Number(m[1]);
    const end = m[2] ? Math.min(Number(m[2]), WAV.length - 1) : WAV.length - 1;
    return r.fulfill({ status: 206, contentType: 'audio/wav', body: WAV.subarray(start, end + 1),
      headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${WAV.length}` } });
  });
  // Count every play() call, from any media element, from the first script on.
  await page.addInitScript(() => {
    const w = window as unknown as { __plays: number; __el: HTMLMediaElement | null };
    w.__plays = 0;
    w.__el = null;
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { w.__plays++; w.__el = this; return orig.call(this); };
  });
}
const plays = (page: Page) => page.evaluate(() => (window as unknown as { __plays: number }).__plays);
const playBtn = (page: Page) => page.locator('[data-audio-play]');

test('F4c-10/19/32 · the audio control is on every page; nothing plays before the press', async ({ page }) => {
  await prepare(page);
  for (const path of PAGES) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.locator('.audio-ctl'), path).toHaveCount(1);
    await expect(playBtn(page), path).toBeVisible();
    await expect(playBtn(page), path).toHaveAttribute('aria-label', 'Audio: riproduci');
    await page.waitForTimeout(300);
    expect(await plays(page), path).toBe(0);
  }
});

// F4e-12 (author 2026-12-08): no mute button; play/pause, previous and next are symbols with accessible names.
test('F4e-12 · symbols: play/pause, previous, next; no mute; a skip before play downloads nothing', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-audio-mute]')).toHaveCount(0);
  for (const sel of ['[data-audio-prev]', '[data-audio-play]', '[data-audio-next]']) {
    await expect(page.locator(sel)).toBeVisible();
    await expect(page.locator(sel)).toHaveText('');
    expect(await page.locator(sel + ' svg').count()).toBeGreaterThan(0);
  }
  await expect(page.locator('[data-audio-prev]')).toHaveAttribute('aria-label', 'Brano precedente');
  await expect(page.locator('[data-audio-next]')).toHaveAttribute('aria-label', 'Brano successivo');
  // Next before play: the track is selected, nothing plays.
  await page.locator('[data-audio-next]').click();
  await page.waitForTimeout(300);
  expect(await plays(page)).toBe(0);
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(playBtn(page)).toHaveAttribute('aria-label', 'Audio: pausa');
  await expect.poll(async () => (await el(page))?.src).toBe(TRACKS[1]);
  // While playing, previous changes track and keeps playing.
  await page.locator('[data-audio-prev]').click();
  await expect.poll(async () => (await el(page))?.src).toBe(TRACKS[0]);
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(playBtn(page)).toHaveAttribute('aria-label', 'Audio: riprendi');
});

test('F4c-31 · after a page change the button offers «riprendi» and one press resumes from the saved point', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  // Let the track advance, then leave the page while it plays.
  await page.waitForFunction(() => !!document.querySelector('[data-audio-play][aria-pressed="true"]'));
  await page.waitForTimeout(2500);
  // F4f-4 (author 2026-12-11): music left playing now resumes by itself on the next page (f4f-fixture.spec.ts); the
  // press-to-resume path is the one after a pause.
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/p/fixture-1/', { waitUntil: 'networkidle' });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('audio-pos') || 'null') as { src: string; t: number } | null);
  console.log('F4c-31 saved position', JSON.stringify(saved));
  expect(saved?.src).toBe(TRACK);
  expect(saved!.t).toBeGreaterThan(1.5);
  await expect(playBtn(page)).toHaveAttribute('aria-label', 'Audio: riprendi');
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(500);
  expect(await plays(page)).toBe(0); // D3: no playback without the press, even with a saved position
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  // The new element starts from the saved point, not from 0, and keeps advancing.
  const at = () => page.evaluate(() => (window as unknown as { __el: HTMLMediaElement }).__el.currentTime);
  await expect.poll(at, { timeout: 5000 }).toBeGreaterThan(saved!.t);
  const t1 = await at();
  console.log('F4c-31 position after resume', t1, 'saved before', saved!.t);
  expect(t1).toBeLessThan(saved!.t + 3);
});

for (const path of ['/', '/p/fixture-1/']) {
  test(`F4c-33 · with the audio control the header stays one row from 320 to 1600 px · ${path}`, async ({ page }) => {
    await prepare(page);
    const heights = new Set<number>();
    for (let w = 320; w <= 1600; w += 80) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(path, { waitUntil: 'networkidle' });
      const r = await page.evaluate(() => {
        const bar = document.querySelector('.bar')!;
        const kids = [...bar.children].map((k) => k.getBoundingClientRect()).filter((b) => b.width > 0);
        const tops = kids.map((b) => Math.round(b.top + b.height / 2));
        const opts = document.querySelector('.opts')!;
        const ctl = [...opts.querySelectorAll('.ctl')].map((c) => c.getBoundingClientRect()).filter((b) => b.width > 0);
        const ctlTops = ctl.map((b) => Math.round(b.top + b.height / 2));
        return { h: Math.round(bar.getBoundingClientRect().height), spread: Math.max(...tops) - Math.min(...tops),
          ctlSpread: ctlTops.length ? Math.max(...ctlTops) - Math.min(...ctlTops) : 0,
          overflow: document.documentElement.scrollWidth - innerWidth };
      });
      expect(r.spread, `${path} ${w}px: header items on one row`).toBeLessThanOrEqual(4);
      expect(r.ctlSpread, `${path} ${w}px: controls on one row`).toBeLessThanOrEqual(4);
      expect(r.overflow, `${path} ${w}px: no horizontal overflow`).toBeLessThanOrEqual(0);
      heights.add(r.h);
    }
    console.log(`F4c-33 ${path} header heights:`, [...heights].join(', '));
    expect(Math.max(...heights) - Math.min(...heights), path).toBeLessThanOrEqual(1);
  });
}

// Below 60rem (47.5rem until 2026-12-07, 53rem until 2026-12-08) the audio buttons are inside the «Opzioni» menu and work from there.
test('F4c-33 · on a phone the audio buttons are in the «Opzioni» menu and work from there', async ({ page }) => {
  await prepare(page, 390);
  await page.goto('/p/fixture-1/', { waitUntil: 'networkidle' });
  await expect(playBtn(page)).toBeHidden();
  await page.locator('.opts-toggle').click();
  await expect(playBtn(page)).toBeVisible();
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
});

// --- FA (spec docs/spec/FA-audio.md) -------------------------------------------------------------------------------

const el = (page: Page) => page.evaluate(() => {
  const e = (window as unknown as { __el: HTMLMediaElement | null }).__el;
  return e ? { src: new URL(e.src).pathname, t: e.currentTime, v: e.volume, paused: e.paused } : null;
});
/** Jump the playing element to just before its end, so `ended` fires. */
const nearEnd = (page: Page) => page.evaluate(() => {
  const e = (window as unknown as { __el: HTMLMediaElement }).__el;
  e.currentTime = e.duration - 0.2;
});

test('FA-4/FA-7 · tracks play in order and loop; each at its playback volume', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await playBtn(page).click();
  await expect.poll(async () => (await el(page))?.src).toBe(TRACKS[0]);
  const seen: { src: string; v: number }[] = [];
  for (const next of [TRACKS[1], TRACKS[2], TRACKS[0]]) {
    const cur = (await el(page))!;
    seen.push({ src: cur.src, v: cur.v });
    await page.waitForFunction(() => (window as unknown as { __el: HTMLMediaElement }).__el.duration > 0);
    await nearEnd(page);
    await expect.poll(async () => (await el(page))?.src, { timeout: 5000 }).toBe(next);
    await expect.poll(async () => (await el(page))?.paused).toBe(false);
  }
  console.log('FA-4 order and volumes', JSON.stringify(seen));
  // Fixture loudness −10, −16, −20 LUFS against the −16 target: 0.501, 1, 1.
  expect(seen).toEqual([{ src: TRACKS[0], v: 0.501 }, { src: TRACKS[1], v: 1 }, { src: TRACKS[2], v: 1 }]);
});

test('FA-5 · no audio request before the press; after it, only the current track', async ({ page }) => {
  await prepare(page);
  const requested: string[] = [];
  page.on('request', (r) => { if (/\/audio\//.test(r.url())) requested.push(new URL(r.url()).pathname); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  expect(requested).toEqual([]);
  expect(await plays(page)).toBe(0);
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1500);
  console.log('FA-5 requests after the press', JSON.stringify(requested));
  expect([...new Set(requested)]).toEqual([TRACKS[0]]);
});

test('FA-6 · after a page change «riprendi» resumes the same track at the saved point', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await playBtn(page).click();
  await page.waitForFunction(() => (window as unknown as { __el: HTMLMediaElement }).__el.duration > 0);
  await nearEnd(page);
  await expect.poll(async () => (await el(page))?.src, { timeout: 5000 }).toBe(TRACKS[1]);
  await page.waitForTimeout(2500);
  await playBtn(page).click(); // F4f-4: paused, so the next page waits for the press
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/p/fixture-1/', { waitUntil: 'networkidle' });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('audio-pos') || 'null') as { src: string; t: number } | null);
  console.log('FA-6 saved position', JSON.stringify(saved));
  expect(saved?.src).toBe(TRACKS[1]);
  expect(saved!.t).toBeGreaterThan(1.5);
  await expect(playBtn(page)).toHaveAttribute('aria-label', 'Audio: riprendi');
  await page.waitForTimeout(500);
  expect(await plays(page)).toBe(0);
  await playBtn(page).click();
  await expect.poll(async () => (await el(page))?.src).toBe(TRACKS[1]);
  // The resumed element's first position once it has metadata: the saved point, not 0 (FA-6, ±0.5 s).
  await page.waitForFunction(() => (window as unknown as { __el: HTMLMediaElement }).__el.readyState >= 1);
  const at = (await el(page))!.t;
  console.log('FA-6 position after resume', at, 'saved before', saved!.t);
  expect(Math.abs(at - saved!.t)).toBeLessThanOrEqual(0.5);
});
