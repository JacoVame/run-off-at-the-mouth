import { test, expect, type Page } from '@playwright/test';

// F4c-e (audio wiring), on `astro dev` with AUDIO_FIXTURE=1: the control renders with a test track whose bytes
// are generated here and served through page.route, so no audio file is committed or published.

const TRACK = '/audio/__fixture__.wav';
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
  await page.route(`**${TRACK}`, (r) => r.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }));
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
const muteBtn = (page: Page) => page.locator('[data-audio-mute]');

test('F4c-10/19/32 · the audio control is on every page; nothing plays before the press', async ({ page }) => {
  await prepare(page);
  for (const path of PAGES) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.locator('.audio-ctl'), path).toHaveCount(1);
    await expect(playBtn(page), path).toBeVisible();
    await expect(playBtn(page), path).toHaveText('Audio: play');
    await page.waitForTimeout(300);
    expect(await plays(page), path).toBe(0);
  }
});

test('F4c-10/19 · play/pause works; mute works and is remembered after a reload', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await plays(page)).toBe(0);
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(playBtn(page)).toHaveText('Audio: pausa');
  expect(await plays(page)).toBe(1);
  await muteBtn(page).click();
  await expect(muteBtn(page)).toHaveAttribute('aria-pressed', 'true');
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(playBtn(page)).toHaveText('Audio: riprendi');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(muteBtn(page)).toHaveText('Muto: sì');
  await expect(muteBtn(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await plays(page)).toBe(0);
});

test('F4c-31 · after a page change the button offers «riprendi» and one press resumes from the saved point', async ({ page }) => {
  await prepare(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
  // Let the track advance, then leave the page while it plays.
  await page.waitForFunction(() => !!document.querySelector('[data-audio-play][aria-pressed="true"]'));
  await page.waitForTimeout(2500);
  await page.goto('/p/fixture-1/', { waitUntil: 'networkidle' });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('audio-pos') || 'null') as { src: string; t: number } | null);
  console.log('F4c-31 saved position', JSON.stringify(saved));
  expect(saved?.src).toBe(TRACK);
  expect(saved!.t).toBeGreaterThan(1.5);
  await expect(playBtn(page)).toHaveText('Audio: riprendi');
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

test('F4c-33 · with the audio control the header stays one row from 320 to 1600 px', async ({ page }) => {
  await prepare(page);
  for (const path of ['/', '/p/fixture-1/']) {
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
  }
  // Below 47.5rem the audio buttons are inside the «Opzioni» menu and work from there.
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/p/fixture-1/', { waitUntil: 'networkidle' });
  await expect(playBtn(page)).toBeHidden();
  await page.locator('.opts-toggle').click();
  await expect(playBtn(page)).toBeVisible();
  await playBtn(page).click();
  await expect(playBtn(page)).toHaveAttribute('aria-pressed', 'true');
});
