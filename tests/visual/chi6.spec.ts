import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

// CHI6 · the second «Chi sono» page on the built site (spec docs/spec/CHI6-seconda-pagina.md): CHI6-1 (gone from
// /chi/, linked), CHI6-2 (every entry, real data), CHI6-3 (text without JS, axe), CHI6-4 (mouse and keyboard),
// CHI6-6 (themes, no overflow), CHI6-7 (no sound without an action, motion off). Layout rules: tests/pentagramma.test.ts.
const PATH = '/chi/oltre/';
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
const MOVED = ['Competenze', 'Certificazioni e corsi', 'Progetti', 'Lingue', 'Fuori dal lavoro'];

async function open(page: Page, theme = 'neon-viola', w = 1280, h = 900, path = PATH, motion = 'off') {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([t, m]) => {
    try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch { /* none */ }
  }, [theme, motion]);
  await page.goto(path, { waitUntil: 'networkidle' });
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// The data files read as text, so the test does not trust the code under test.
const testi = readFileSync('src/data/chi/testi.ts', 'utf8');
const comp = testi.match(/COMPETENZE: Elenco = \{[\s\S]*?voci: \[([\s\S]*?)\],\n\s*\};/)![1].split('\n').map((l) => l.trim()).filter((l) => /^['"]/.test(l));
const blocks = readFileSync('src/data/chi/voci.yaml', 'utf8').split(/\n(?=- id: )/).filter((b) => b.startsWith('- id: '));
const confirmed = (kind: string) => blocks.filter((b) => b.includes(`\n  kind: ${kind}\n`) && b.includes('\n  status: confermato'));

test('CHI6-1 · the five sections are gone from /chi/, which links the new page', async ({ page }) => {
  await open(page, 'ambra', 1280, 900, '/chi/');
  const headings = (await page.locator('main h2').allTextContents()).map((h) => h.trim());
  for (const m of MOVED) expect(headings, m).not.toContain(m);
  const link = page.locator('.chi-oltre a');
  await expect(link).toHaveAttribute('href', PATH);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
  await expect(page.locator('main h1')).toHaveText('Oltre il percorso');
  await expect(page.locator('.pg-back a')).toHaveAttribute('href', '/chi/');
});

test('CHI6-2 · the page shows every entry of the five sections, as text and as notes', async ({ page }) => {
  await open(page);
  const headings = (await page.locator('main h2').allTextContents()).map((h) => h.trim());
  expect(headings).toEqual(MOVED);
  // Text: the author's competence lines unchanged, one line per course, every confirmed project.
  expect(await page.locator('section[aria-labelledby="cv-comp"] li').count()).toBe(comp.length);
  const certs = [...confirmed('corso'), ...confirmed('certificazione')];
  await expect(page.locator('.chi-cert')).toHaveCount(certs.length);
  await expect(page.locator('section[aria-labelledby="cv-prog"] > ul > li')).toHaveCount(confirmed('progetto').length);
  // The bar: every entry exactly once, each on one note (the data still fits the music as written).
  const items = certs.reduce((n, b) => n + (b.match(/\n    - \{ title: /g) ?? []).length, 0);
  const voci = await page.locator('[data-pg-note]').evaluateAll((g) => g.map((n) => JSON.parse((n as SVGGElement).dataset.voci!) as { section: string; title: string }[]));
  expect(voci.every((v) => v.length === 1), 'more entries than notes: the bar is due a rewrite').toBe(true);
  // Courses completed on one day share a chord, and a chord holds one day only.
  const days = await page.locator('[data-pg-note][data-sec="cert"]').evaluateAll((g) => g.map((n) => { const d = (n as SVGGElement).dataset; return [JSON.parse(d.voci!)[0].whenText as string, d.at!]; }));
  expect(new Set(days.map(([day]) => day)).size).toBe(new Set(days.map((d) => d.join())).size);
  expect(new Set(days.map(([, at]) => at)).size).toBe(new Set(days.map((d) => d.join())).size);
  const of = (s: string) => voci.flat().filter((v) => v.section === s).map((v) => v.title);
  expect(of('cert').length).toBe(items + certs.filter((b) => !/\n  items:/.test(b)).length);
  expect(of('prog').length).toBe(confirmed('progetto').length);
  expect(of('lingue').length).toBe(2);
  expect(of('fuori').length).toBe(6);
  expect(voci.length).toBe(51); // no note of the composition is left without an entry
  for (const t of of('comp')) expect(comp.some((l) => l.includes(t)), t).toBe(true);
});

test('CHI6-3 · without JS every entry reads as text; axe finds no violations, 3 themes', async ({ browser, page }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(PATH, { waitUntil: 'load' });
  for (const m of MOVED) await expect(p.locator('main h2', { hasText: m })).toBeVisible();
  await expect(p.locator('.chi-cert li a').first()).toHaveAttribute('href', /^https:\/\/academy\.claude\.com\/verify\//);
  await expect(p.locator('.pg-panel')).toBeHidden();
  await expect(p.locator('[data-pg-play]')).toBeHidden();
  expect(await overflow(p)).toBeLessThanOrEqual(0);
  await ctx.close();
  for (const theme of THEMES) {
    await open(page, theme);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`), theme).toEqual([]);
  }
});

test('CHI6-4 · every note is reachable with Tab and names its entry; Enter and click show it in the panel', async ({ page }) => {
  await open(page);
  const notes = page.locator('[data-pg-note]');
  const n = await notes.count();
  expect(n).toBeGreaterThan(40);
  for (const g of await notes.all()) {
    await expect(g).toHaveAttribute('tabindex', '0');
    await expect(g).toHaveAttribute('role', 'button');
    expect((await g.getAttribute('aria-label'))!.length).toBeGreaterThan(3);
  }
  await notes.first().focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const second = notes.nth(1);
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-pg-panel] .pg-t')).toHaveText(JSON.parse((await second.getAttribute('data-voci'))!)[0].title);
  const academy = notes.filter({ has: page.locator('title', { hasText: 'Claude Code in action' }) });
  await academy.click();
  await expect(page.locator('[data-pg-panel]')).toContainText('11 nov 2026');
  await expect(page.locator('[data-pg-panel] a')).toHaveAttribute('href', /academy\.claude\.com\/verify/);
});

test('CHI6-4 · the pointer on a note lights its section and no other; a section button does the same', async ({ page }) => {
  await open(page);
  const lit = () => page.locator('[data-pg-note].on').evaluateAll((g) => [...new Set(g.map((n) => (n as SVGGElement).dataset.sec))]);
  for (const sec of ['comp', 'cert', 'prog', 'lingue', 'fuori']) {
    await page.locator(`[data-pg-note][data-sec="${sec}"]`).first().hover();
    expect(await lit(), sec).toEqual([sec]);
    await expect(page.locator('[data-pg-note].on')).toHaveCount(await page.locator(`[data-pg-note][data-sec="${sec}"]`).count());
    await expect(page.locator(`[data-pg-sec="${sec}"]`)).toHaveClass(/\bon\b/);
  }
  await page.locator('h1').hover();
  expect(await lit()).toEqual([]);
  await page.locator('[data-pg-sec="lingue"]').click();
  await page.locator('h1').hover();
  expect(await lit()).toEqual(['lingue']);
});

test('CHI6-6 · the texts are as wide as the score', async ({ page }) => {
  await open(page);
  const w = (s: string) => page.locator(s).first().evaluate((e) => e.getBoundingClientRect().width);
  const score = await w('.pg-scroll');
  for (const s of ['.pg-guide p', '.pg-panel', '.pg-text', '.pg-sum']) expect(await w(s), s).toBeGreaterThanOrEqual(score - 1);
});

test('CHI6-6 · no horizontal overflow at 320, 390 and 1280 px in the 3 themes; the staff scrolls in its own box', async ({ page }) => {
  for (const theme of THEMES) {
    for (const w of [320, 390, 1280]) {
      await open(page, theme, w);
      expect(await page.evaluate(() => document.documentElement.dataset.theme), `${theme} ${w}`).toBe(theme);
      expect(await overflow(page), `${theme} ${w}`).toBeLessThanOrEqual(0);
    }
  }
  await open(page, 'ambra', 390);
  const box = await page.locator('.pg-scroll').evaluate((s) => ({ sw: s.scrollWidth, cw: s.clientWidth }));
  expect(box.sw).toBeGreaterThan(box.cw); // on a phone the staff keeps its size and scrolls inside its box
});

test('CHI6-7 · no AudioContext before a reader’s action; one after a click; motion off keeps no transition', async ({ page }) => {
  await page.addInitScript(() => {
    const W = window as unknown as { __ac: number; AudioContext: typeof AudioContext };
    W.__ac = 0;
    const Real = W.AudioContext;
    W.AudioContext = class extends Real { constructor() { super(); W.__ac++; } } as typeof AudioContext;
  });
  await open(page);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __ac: number }).__ac)).toBe(0);
  await page.locator('[data-pg-note]').first().click();
  expect(await page.evaluate(() => (window as unknown as { __ac: number }).__ac)).toBe(1);
  const dur = await page.locator('.pg-note .pg-head').first().evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(dur.split(',').every((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 1 : 1000) <= 0.01), dur).toBe(true); // global.css: 0.001ms when motion is off
});

test('CHI6-7 · D5: the sound follows the site volume (RV28A: key `audio-vol`, event `site-volume`)', async ({ page }) => {
  await page.addInitScript(() => {
    const W = window as unknown as { __src: number; __set: number[] };
    W.__src = 0; W.__set = [];
    const src = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function (this: AudioContext) { W.__src++; return src.call(this); };
    const set = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (this: AudioParam, v: number, t: number, c: number) { W.__set.push(v); return set.call(this, v, t, c); };
    try { localStorage.setItem('audio-vol', '0'); } catch { /* none */ }
  });
  await open(page);
  const W = () => page.evaluate(() => { const w = window as unknown as { __src: number; __set: number[] }; return { src: w.__src, max: Math.max(0, ...w.__set) }; });
  await page.locator('[data-pg-note]').first().click();
  expect((await W()).src).toBe(0); // knob at 0: silent
  await page.evaluate(() => dispatchEvent(new CustomEvent('site-volume', { detail: 0.5 })));
  await page.locator('[data-pg-note]').nth(1).click();
  const r = await W();
  expect(r.src).toBe(1);
  expect(r.max).toBeCloseTo(0.55 * 0.5, 5);
});

test('CHI6-7 · «Suona» downloads the theme only then, lights the notes in time through its bars, and stops', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (r.url().includes('tema-7-8')) asked.push(r.url()); });
  await open(page, 'neon-viola', 1280, 900, PATH, 'on');
  expect(asked).toEqual([]);
  const play = page.locator('[data-pg-play]'), label = page.locator('[data-pg-bar]');
  const now = (at: string) => page.locator(`[data-pg-note][data-at="${at}"].now`).first();
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await expect(label).toHaveText('1 di 4 · tema');
  await expect(now('0')).toBeAttached();
  await expect(now('9')).toBeAttached();
  await expect(label).toHaveText('2 di 4 · progressione');
  await expect(now('0')).toBeAttached(); // the same written notes, in the second bar
  expect(asked.length).toBe(1);
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-pg-note].now')).toHaveCount(0);
  await expect(label).toHaveText('');
});

test('CHI6-7 · with motion off «Suona» plays without lighting or scrolling anything; turning it off mid-play stops the lights', async ({ page }) => {
  await open(page, 'ambra', 390);
  const label = page.locator('[data-pg-bar]'), lit = page.locator('[data-pg-note].now');
  await page.evaluate(() => {
    const W = window as unknown as { __lit: number }; W.__lit = 0;
    new MutationObserver(() => { W.__lit += document.querySelectorAll('[data-pg-note].now').length; }).observe(document.querySelector('.pg-staff')!, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.locator('[data-pg-play]').click();
  await expect(label).toHaveText('2 di 4 · progressione', { timeout: 8000 });
  expect(await page.evaluate(() => (window as unknown as { __lit: number }).__lit)).toBe(0);
  expect(await page.locator('.pg-scroll').evaluate((s) => s.scrollLeft)).toBe(0);
  await page.evaluate(() => { document.documentElement.dataset.motion = 'on'; });
  await expect(lit.first()).toBeAttached();
  await page.evaluate(() => { document.documentElement.dataset.motion = 'off'; });
  await expect(lit).toHaveCount(0);
});
