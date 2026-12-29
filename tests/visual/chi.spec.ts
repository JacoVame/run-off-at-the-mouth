import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

// «Chi sono» on the built site (spec docs/spec/CHI-chi-sono.md): CHI-8 (reads without JS, 320 px, 200% zoom, no
// overflow 320–1600 px, 3 themes), CHI-9 (axe, <time datetime>, concurrency in text), CHI-16 (courses on the page).
// The above-the-fold references (CHI-13) are in visual.spec.ts with the other pages.
const PATH = '/chi/';
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
// CHI6 (author 2026-12-28): Competenze, Certificazioni e corsi, Progetti, Lingue and Fuori dal lavoro moved to /chi/oltre/
// (tests/visual/chi6.spec.ts); «Oltre il percorso» links there. «Contatti» moved to /contatti/ (CON-6).
const SECTIONS = ['Il percorso', 'Esperienza', 'Formazione', 'Ricerca e pubblicazioni', 'Oltre il percorso'];

async function open(page: Page, theme: string, w: number, h = 900) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((t) => {
    try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch { /* none */ }
  }, theme);
  await page.goto(PATH, { waitUntil: 'networkidle' });
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('CHI-8 · no horizontal overflow from 320 to 1600 px, 3 themes', async ({ page }) => {
  for (const theme of THEMES) {
    for (const w of [320, 390, 768, 1024, 1280, 1600]) {
      await open(page, theme, w);
      expect(await page.evaluate(() => document.documentElement.dataset.theme), `${theme} ${w}`).toBe(theme);
      expect(await overflow(page), `${theme} ${w}`).toBeLessThanOrEqual(0);
    }
  }
});

test('CHI-8 · without JS, at 320 px, the whole page reads', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(PATH, { waitUntil: 'load' });
  const headings = await page.locator('main h2').allInnerTexts();
  for (const s of SECTIONS) expect(headings.map((x) => x.trim()), s).toContain(s);
  for (const sel of ['main h1', '.chi-open p', '.chi-era', '.chi-segs li', '.chi-foto']) await expect(page.locator(sel).first(), sel).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await ctx.close();
});

test('CHI-8 · at 200% zoom (1280 px window = 640 CSS px) the page reads without overflow, 3 themes', async ({ browser }) => {
  for (const theme of THEMES) {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await open(page, theme, 640, 400);
    expect(await overflow(page), theme).toBeLessThanOrEqual(0);
    await expect(page.locator('.chi-segs li').last()).toBeVisible();
    await ctx.close();
  }
});

test('CHI-9 · axe finds no violations, 3 themes', async ({ page }) => {
  for (const theme of THEMES) {
    await open(page, theme, 1280);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`), theme).toEqual([]);
  }
});

test('CHI-9 · every date is a <time datetime>; concurrent entries are said in text', async ({ page }) => {
  await open(page, 'ambra', 1280);
  const times = await page.locator('main time').evaluateAll((ts) => ts.map((t) => t.getAttribute('datetime') ?? ''));
  expect(times.length).toBeGreaterThan(20);
  for (const d of times) expect(d, d).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/);
  // A year or a month written as text, outside <time>, would be a date a reader cannot get from the markup.
  const loose = await page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll('.chi-when')) {
      const c = el.cloneNode(true) as HTMLElement;
      c.querySelectorAll('time').forEach((t) => t.remove());
      if (/\d{4}/.test(c.textContent ?? '')) out.push(el.textContent ?? '');
    }
    return out;
  });
  expect(loose).toEqual([]);
  await expect(page.locator('.chi-par').first()).toContainText('in parallelo con');
});

test('CHI-16 · the Claude Academy courses: one line each, grouped by area, with their date and link (on /chi/oltre/ since CHI6)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/chi/oltre/', { waitUntil: 'networkidle' });
  const cert = page.locator('.chi-cert').filter({ hasText: 'Claude Academy' });
  await expect(cert).toHaveCount(1);
  const lines = cert.locator('li');
  await expect(lines).toHaveCount(17); // 11 (report 2026-11-04) + 8 (badges) − 2 left out by the author (finding 2026-12-13)
  for (const li of await lines.all()) {
    await expect(li.locator('time')).toHaveCount(1);
    await expect(li.locator('a')).toHaveAttribute('href', /^https:\/\/academy\.claude\.com\/verify\/[0-9a-f]{32}$/);
  }
  const areas = await cert.locator('h4').allInnerTexts();
  expect(areas.map((a) => a.trim())).toEqual(['Fondamenti', 'AI Fluency per ambito', 'Prodotto Claude', 'Sviluppo con Claude']);
});

test('CHI-4 · on the built page each CV section lists exactly the confirmed entries of its kind, newest first', async ({ page }) => {
  // The data file, read as text: one block per entry, `kind` and `status` on their own lines (src/data/chi/voci.yaml).
  const blocks = readFileSync('src/data/chi/voci.yaml', 'utf8').split(/\n(?=- id: )/).filter((b) => b.startsWith('- id: '));
  const count = (kind: string) => blocks.filter((b) => b.includes(`\n  kind: ${kind}\n`) && b.includes('\n  status: confermato')).length;
  await open(page, 'ambra', 1280);
  for (const [id, kind] of [['esperienza', 'lavoro'], ['formazione', 'studio'], ['ricerca', 'ricerca']] as const) {
    const items = page.locator(`section[aria-labelledby="cv-${id}"] > ul > li`);
    await expect(items, id).toHaveCount(count(kind));
    const starts = await items.evaluateAll((lis) => lis.map((li) => li.querySelector(':scope > time')?.getAttribute('datetime') ?? ''));
    const sorted = [...starts].sort((a, b) => b.localeCompare(a));
    expect(starts, id).toEqual(sorted);
  }
});
