import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PLAYLIST } from '../../src/lib/audio.ts';

// FA on the built site (spec docs/spec/FA-audio.md): the real control is on every page type with the approved
// playlist, nothing plays or downloads before the press (FA-5, FA-8), the press fetches only the first track, and the
// credits link leads to the colophon's «Musica» section, which credits every track (FA-3).
const PAGES = ['/', '/p/lo-stesso-fiume/', '/esplora/', '/leggi/', '/colophon/', '/non-esiste/'];

test('FA-5/FA-8 · control on every page type; no play() and no audio request before the press', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => { if (/\/audio\//.test(r.url())) requested.push(new URL(r.url()).pathname); });
  await page.addInitScript(() => {
    const w = window as unknown as { __plays: number };
    w.__plays = 0;
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { w.__plays++; return orig.call(this); };
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of PAGES) {
    await page.goto(path, { waitUntil: 'networkidle' });
    const list = await page.locator('.audio-ctl').getAttribute('data-audio-playlist');
    expect(JSON.parse(list!).map((t: { src: string }) => t.src), path).toEqual(PLAYLIST.map((t) => t.src));
    await expect(page.locator('[data-audio-play]'), path).toHaveAttribute('aria-label', 'Audio: riproduci');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { __plays: number }).__plays), path).toBe(0);
  }
  expect(requested).toEqual([]);
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('[data-audio-play]').click();
  await expect(page.locator('[data-audio-play]')).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1500);
  console.log('FA-5 built: requests after the press', JSON.stringify([...new Set(requested)]));
  expect([...new Set(requested)]).toEqual([PLAYLIST[0].src]);
});

test('FA-3 · the credits link opens the colophon «Musica» section with every track credited', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const link = page.locator('.audio-credits');
  await expect(link).toHaveAttribute('href', '/colophon/#musica');
  await expect(link).toHaveAccessibleName('Musica: crediti e licenze');
  await link.click();
  await expect(page).toHaveURL(/\/colophon\/#musica$/);
  await expect(page.locator('#musica')).toHaveText('Musica');
  await expect(page.locator('li[data-track]')).toHaveCount(PLAYLIST.length);
  for (const t of PLAYLIST) {
    const li = page.locator(`li[data-track="${t.src}"]`);
    await expect(li).toContainText(t.title);
    await expect(li.locator('a[rel="license"]')).toHaveAttribute('href', `https://creativecommons.org/licenses/${t.license}/`);
    await expect(li.locator(`a[href="${t.page}"]`)).toHaveCount(1);
  }
});

// FA-11: axe on the header with the audio control visible (inline at 1280 px, in the open «Opzioni» menu at 390 px)
// and on the whole colophon with the «Musica» section, in the 3 themes.
for (const theme of ['neon-viola', 'neon-corallo', 'ambra'] as const) {
  test(`FA-11 · axe: header with the audio control and the colophon · ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch {} }, theme);
    for (const path of ['/', '/p/lo-stesso-fiume/', '/esplora/']) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-audio-play]'), path).toBeVisible();
      let axe = await new AxeBuilder({ page }).include('header').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${path} 1280`).toEqual([]);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.locator('.opts-toggle').click();
      await expect(page.locator('[data-audio-play]'), path).toBeVisible();
      axe = await new AxeBuilder({ page }).include('header').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${path} 390`).toEqual([]);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/colophon/', { waitUntil: 'networkidle' });
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.map((v) => v.id), '/colophon/').toEqual([]);
  });
}
