import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

// «Chi sono», the scene as the opening (spec docs/spec/CHI4-chi-layout.md): CHI4-1…10 on the built site. Fluidity
// (CHI4-11) is in fps.spec.ts, overflow and axe (CHI4-12) in chi.spec.ts, references (CHI4-13) in visual.spec.ts.
const PATH = '/chi/';
const REM = 18; // html { font-size: 112.5% }

async function open(page: Page, { w = 1280, h = 900, theme = 'neon-viola', lens = 'strati', store = {} as Record<string, string> } = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([t, l, s]) => {
    try {
      localStorage.setItem('theme', t as string); localStorage.setItem('motion', 'off'); localStorage.setItem('chi-lente', l as string);
      for (const [k, v] of Object.entries(s as Record<string, string>)) localStorage.setItem(k, v);
    } catch { /* none */ }
  }, [theme, lens, store] as const);
  await page.goto(PATH, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
const fig = (id: string) => `figure.cx-form[data-form="${id}"]`;
// CHI7: on /chi/ the chronological list and the switch to the text open from the scene's menu.
const openList = async (page: Page) => { await page.locator('.cx-menu-toggle').click(); await page.locator('[data-cx-listopen]').click(); };
const toText = async (page: Page) => { await page.locator('.cx-menu-toggle').click(); await page.locator('[data-cx-totext]').click(); };
type Box = { x: number; y: number; width: number; height: number };
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The entries of voci.yaml, read as text: one block per entry, fields on their own lines. */
const VOCI = new Map(readFileSync('src/data/chi/voci.yaml', 'utf8').split(/\n(?=- id: )/).filter((b) => b.startsWith('- id: ')).map((b) => {
  const f = (k: string) => b.match(new RegExp(`\\n  ${k}: "?(.*?)"?\\n`))?.[1];
  return [b.match(/^- id: (\S+)/)![1], { title: f('title')!, org: f('org'), summary: f('summary'), place: f('place'), raw: b }];
}));

test('CHI4-1 · the stage fills the first screen under the site header, ≥ 70% of the viewport', async ({ page }) => {
  for (const [w, h] of [[1280, 900], [1440, 900]]) {
    await open(page, { w, h });
    const hdr = await box(page, 'header.site'), st = await box(page, `${fig('strati')} .cx-stage`);
    const scroll = await page.evaluate(() => scrollY);
    expect(scroll, `${w}`).toBe(0);
    expect(Math.abs(st.y - (hdr.y + hdr.height)), `${w} top`).toBeLessThanOrEqual(1);
    expect(st.height / h, `${w} height`).toBeGreaterThanOrEqual(0.7);
    expect(st.y + st.height, `${w} bottom`).toBeLessThanOrEqual(h + 1);
    console.log(`CHI4-1 ${w}×${h}: stage top ${st.y.toFixed(1)} (header bottom ${(hdr.y + hdr.height).toFixed(1)}), ${st.width.toFixed(0)}×${st.height.toFixed(0)} = ${((100 * st.height) / h).toFixed(1)}% of the height`);
  }
});

test('CHI4-2 · no frame at rest; the scene fades to the page background at the left and right edges', async ({ page }) => {
  for (const theme of ['neon-viola', 'neon-corallo', 'ambra']) {
    await open(page, { theme, lens: 'sentiero' });
    const st = `${fig('sentiero')} .cx-stage`;
    const css = await page.locator(st).evaluate((s) => {
      const a = getComputedStyle(s), v = getComputedStyle(s.querySelector('.cx-svg')!);
      return { border: a.borderTopWidth + a.borderLeftWidth + a.borderRightWidth + a.borderBottomWidth, outline: a.outlineStyle, mask: v.maskImage || (v as unknown as { webkitMaskImage: string }).webkitMaskImage };
    });
    expect(css.border, theme).toBe('0px0px0px0px');
    expect(css.outline, theme).toBe('none');
    expect(css.mask, theme).toMatch(/linear-gradient.*linear-gradient/);
    // Pixels: the outermost columns of the stage with the drawing, and the same columns with the drawing hidden.
    const b = await box(page, st);
    const cols = [{ x: b.x + 1, y: b.y + 40, width: 2, height: b.height - 80 }, { x: b.x + b.width - 3, y: b.y + 40, width: 2, height: b.height - 80 }];
    const shots = async () => Promise.all(cols.map((c) => page.screenshot({ clip: c })));
    const on = await shots();
    await page.locator(`${st} .cx-svg`).evaluate((s) => { (s as SVGElement).style.visibility = 'hidden'; });
    await page.locator(`${st} .x3d-pad`).evaluate((s) => { (s as HTMLElement).style.visibility = 'hidden'; });
    const off = await shots();
    const diff = await page.evaluate(async ([a, c]) => {
      const px = async (u: string) => { const i = new Image(); i.src = u; await i.decode(); const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const x = cv.getContext('2d')!; x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
      let m = 0;
      for (let k = 0; k < a.length; k++) { const p = await px(a[k]), q = await px(c[k]); for (let j = 0; j < p.length; j++) m = Math.max(m, Math.abs(p[j] - q[j])); }
      return m;
    }, [on.map((x) => 'data:image/png;base64,' + x.toString('base64')), off.map((x) => 'data:image/png;base64,' + x.toString('base64'))] as const);
    console.log(`CHI4-2 ${theme}: max channel difference at the edge columns, drawing vs no drawing = ${diff}`);
    expect(diff, theme).toBeLessThanOrEqual(2);
  }
});

test('CHI4-3 · with the keyboard the chosen entry is lit and ringed; no stage frame', async ({ page }) => {
  await open(page);
  const f = fig('strati');
  await page.locator(`${f} .cx-svg`).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const id = await page.locator('.cx-card').getAttribute('data-id');
  await expect(page.locator(`${f} .x-cube[data-id="${id}"]`)).toHaveClass(/\bhot\b/);
  const ring = await page.locator(`${f} .cx-ring`).evaluate((c) => ({ shown: getComputedStyle(c).display !== 'none', stroke: getComputedStyle(c).stroke, r: Number(c.getAttribute('r')) }));
  expect(ring.shown).toBe(true);
  expect(ring.r).toBeGreaterThan(8);
  const outline = await page.locator(`${f} .cx-svg`).evaluate((s) => getComputedStyle(s).outlineStyle);
  expect(outline).toBe('none');
  // The ring is drawn in --hi: its contrast on the background is the «CHI4 anello voce scelta» row of check-contrast.mjs.
  const hi = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hi').trim());
  expect(ring.stroke.replace(/\s/g, '')).not.toBe('');
  console.log(`CHI4-3: entry ${id} lit and ringed, ring stroke ${ring.stroke} (--hi ${hi}), stage outline ${outline}`);
});

test('CHI4-4 · every entry opens a card with only its own data, tied by a tether; Escape and × close it', async ({ page }) => {
  await open(page, { w: 1440 });
  const f = fig('strati');
  const segs = await page.evaluate(() => JSON.parse(document.querySelector('.cx-data')!.textContent!).model.segments as { id: string; entry: string }[]);
  expect(segs.length).toBeGreaterThan(20);
  await page.locator(`${f} .cx-svg`).focus();
  for (const [k, s] of segs.entries()) {
    await page.keyboard.press('ArrowRight');
    const card = page.locator('.cx-card');
    await expect(card, s.id).toBeVisible();
    await expect(card, s.id).toHaveAttribute('data-id', s.id);
    const v = VOCI.get(s.entry)!;
    const html = await card.locator('.cx-card-body').innerHTML();
    const tpl = await page.locator(`template[data-card="${s.id}"]`).evaluate((t) => (t as HTMLTemplateElement).innerHTML);
    expect(html, s.id).toBe(tpl);
    await expect(card.locator('h3'), s.id).toHaveText(v.title);
    if (v.org) await expect(card, s.id).toContainText(v.org);
    if (v.summary) await expect(card.locator('.cx-card-sum'), s.id).toHaveText(v.summary);
    // Only its own data: no other entry's title, unless it is a substring of this one's text.
    const text = (await card.innerText()).replace(/\s+/g, ' ');
    const own = v.raw; // a title that is part of this entry's own block (a role, its summary) is its own data
    for (const [id, o] of VOCI) if (id !== s.entry && !own.includes(o.title)) expect(text, `${s.id} shows ${id}`).not.toContain(o.title);
    await expect(page.locator('.cx-tether'), s.id).toHaveClass(/\bon\b/);
    if (k === 3) {
      await page.keyboard.press('Escape');
      await expect(card).toBeHidden();
      await expect(page.locator('.cx-tether')).not.toHaveClass(/\bon\b/);
      await page.keyboard.press('ArrowRight'); // starts again from the first entry
      for (let j = 0; j <= k; j++) if (j) await page.keyboard.press('ArrowRight');
      await expect(card).toHaveAttribute('data-id', s.id);
    }
  }
  await page.locator('.cx-close').click();
  await expect(page.locator('.cx-card')).toBeHidden();
  await expect(page.locator(`${f} .cx-svg`)).toBeFocused();
  // The mouse opens it too: a click on a drawn entry.
  await page.locator(`${f} .x-cube`).first().dispatchEvent('click');
  await expect(page.locator('.cx-card')).toBeVisible();
});

test('CHI4-5 · in the 3D view the four text lists are hidden; they come back with the switch, below the threshold, without JS', async ({ page, browser }) => {
  const lists = ['.chi-tl-text', 'section[aria-labelledby="cv-esperienza"]', 'section[aria-labelledby="cv-formazione"]', 'section[aria-labelledby="cv-ricerca"]'];
  await open(page);
  for (const l of lists) await expect(page.locator(l), l).toBeHidden();
  await toText(page);
  for (const l of lists) await expect(page.locator(l), `switch ${l}`).toBeVisible();
  for (const ctx of [await browser.newContext({ viewport: { width: 300, height: 900 } }), await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false })]) {
    const p = await ctx.newPage();
    await p.goto(PATH, { waitUntil: 'networkidle' });
    for (const l of lists) await expect(p.locator(l), l).toBeVisible();
    await ctx.close();
  }
});

test('CHI4-6 (changed by CHI7) · header, lens block, menu, card and pad do not overlap (1280, 1440, 1600)', async ({ page }) => {
  for (const [w, h] of [[1280, 900], [1440, 900], [1600, 1000]]) {
    await open(page, { w, h });
    const f = fig('strati');
    await page.locator(`${f} .cx-svg`).focus();
    for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowRight');
    await expect(page.locator('.cx-card')).toBeVisible();
    // The header's text: its children (the ::before veil is decoration and takes no pointer).
    const head = await page.locator('.chi-head').evaluate((el) => { const r = [...el.children].map((c) => c.getBoundingClientRect()); const x = Math.min(...r.map((b) => b.left)), y = Math.min(...r.map((b) => b.top)); return { x, y, width: Math.max(...r.map((b) => b.right)) - x, height: Math.max(...r.map((b) => b.bottom)) - y }; });
    const parts: Record<string, Box> = {
      header: head, lenses: await box(page, '.cx-lenses'), menu: await box(page, '.cx-menu-toggle'),
      card: await box(page, '.cx-card'), pad: await box(page, `${f} .x3d-pad`),
    };
    const st = await box(page, `${f} .cx-stage`);
    const names = Object.keys(parts);
    for (const n of names) {
      const b = parts[n];
      expect(b.y >= st.y - 1 && b.y + b.height <= st.y + st.height + 1, `${w} ${n} inside the first screen`).toBe(true);
      for (const m of names) if (n < m) expect(overlaps(b, parts[m]), `${w}: ${n} × ${m}`).toBe(false);
    }
  }
});

test('CHI4-7 (changed by CHI7) · below the first screen: the sections in ≤ 3 columns within 64rem; the lens intro opens the lens block', async ({ page }) => {
  await open(page, { w: 1440 });
  const st = await box(page, `${fig('strati')} .cx-stage`), intro = await box(page, '.chi-lenti-intro'), lenses = await box(page, '.cx-lenses'), grid = await box(page, '.chi-more');
  // CHI7 (author 2026-12-28, card «B»): the lens intro is the first line of the lens block, inside the first screen.
  expect(intro.y).toBeGreaterThanOrEqual(lenses.y - 1);
  expect(intro.y + intro.height).toBeLessThanOrEqual(st.y + st.height);
  await expect(page.locator('.chi-lenti-intro')).toHaveText(readFileSync('src/data/chi/testi.ts', 'utf8').match(/LENTI_INTRO[\s\S]*?paragrafi: \['([^']+)'/)![1]);
  expect(grid.y).toBeGreaterThanOrEqual(st.y + st.height - 1);
  expect(grid.width).toBeLessThanOrEqual(64 * REM - 2 * 1.25 * REM + 0.5);
  const xs = await page.locator('.chi-more > section:visible').evaluateAll((ss) => [...new Set(ss.map((s) => Math.round(s.getBoundingClientRect().left)))]);
  // CHI6 (author 2026-12-28): the CV sections that filled several columns moved to /chi/oltre/; one section is left.
  expect(xs.length).toBeGreaterThanOrEqual(1);
  expect(xs.length).toBeLessThanOrEqual(3);
});

test('CHI4-8 · the photo: 3:4 from the top, 6.5rem wide, text beside and below it, at every width', async ({ page }) => {
  // RV31B-D2: on a phone the 3D view starts with the small round photo; the full one is in the text view, measured here.
  for (const [w, h, store] of [[320, 800, { 'chi-vista': 'testo' }], [768, 900, {}], [1280, 900, {}]] as [number, number, Record<string, string>][]) {
    await open(page, { w, h, store });
    const r = await page.locator('.chi-foto').evaluate((img) => {
      const s = getComputedStyle(img), b = img.getBoundingClientRect();
      // a line of text beside the photo: every line of the name (a block's box spans the float; its lines do not)
      const hr = document.createRange(); hr.selectNodeContents(document.querySelector('.chi-head h1')!);
      const name = [...hr.getClientRects()];
      // a line of text below the photo: the last line of the first paragraph of «Apertura»
      const p = document.querySelector('.chi-open-1 p')!, rg = document.createRange(); rg.selectNodeContents(p);
      const lines = [...rg.getClientRects()];
      return { w: b.width, h: b.height, fit: s.objectFit, pos: s.objectPosition, beside: name.every((l) => l.left >= b.right && l.top < b.bottom), below: lines.some((l) => l.top >= b.bottom && l.left < b.right) };
    });
    expect(r.w, `${w}`).toBeCloseTo(6.5 * REM, 0);
    expect(r.h / r.w, `${w}`).toBeCloseTo(4 / 3, 2);
    expect(r.fit, `${w}`).toBe('cover');
    expect(r.pos, `${w}`).toMatch(/^50% 0(%|px)$/);
    expect(r.beside, `${w} beside`).toBe(true);
    expect(r.below, `${w} below`).toBe(true);
  }
});

test('CHI4-9 · long paragraphs justified with automatic hyphenation; lists and headings left-aligned', async ({ page }) => {
  await open(page);
  await page.locator(`${fig('strati')} .cx-svg`).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight'); // an entry with a summary
  const r = await page.evaluate(() => {
    const st = (sel: string) => [...document.querySelectorAll(sel)].map((e) => { const s = getComputedStyle(e); return `${s.textAlign}/${s.hyphens}`; });
    return {
      justified: [...st('.chi-open p'), ...st('.chi-sum'), ...st('.chi-lenti-intro'), ...st('.cx-lens-frase'), ...st('.cx-lens-line'), ...st('.cx-card-sum')],
      left: [...st('.chi-more li'), ...st('.chi h2'), ...st('.chi h1'), ...st('.cx-lens-count'), ...st('.cx-lens-name')],
      lang: document.documentElement.lang,
    };
  });
  expect(r.lang).toBe('it');
  expect(r.justified.length).toBeGreaterThan(8);
  for (const j of r.justified) expect(j).toBe('justify/auto');
  for (const l of r.left) expect(l.split('/')[0]).toMatch(/^(start|left)$/);
});

// CHI4-10 (the author's own name as heading) and CHI7-5 (the line about the signature) were replaced by RV31A-4
// (author 2026-12-31: «lascia solo Jacob Vame»), tests/visual/rv31.spec.ts.

test('CHI4-4 · a course entry lists its courses in the panel as on the page (author 2026-12-27)', async ({ page }) => {
  // The site's own list (CHI-16): areas and lines of the Claude Academy entry, read in the text markup, which lives on
  // /chi/oltre/ since CHI6 (author 2026-12-28).
  await page.goto('/chi/oltre/', { waitUntil: 'networkidle' });
  const cert = page.locator('.chi-cert').filter({ hasText: 'Claude Academy' });
  const pageAreas = (await cert.locator('h4').allTextContents()).map((a) => a.trim());
  const pageLines = (await cert.locator('li').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
  expect(pageLines).toHaveLength(17);
  await open(page);
  const f = fig('strati');
  await openList(page);
  await page.locator(`${f} .cx-list button`).filter({ hasText: 'Claude Academy' }).first().click();
  const card = page.locator('.cx-card');
  await expect(card).toBeVisible();
  expect((await card.locator('.cx-card-area').allTextContents()).map((a) => a.trim())).toEqual(pageAreas);
  expect((await card.locator('.cx-card-items li').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim())).toEqual(pageLines);
  for (const li of await card.locator('.cx-card-items li').all()) {
    await expect(li.locator('time')).toHaveCount(1);
    await expect(li.locator('a')).toHaveAttribute('href', /^https:\/\/academy\.claude\.com\/verify\/[0-9a-f]{32}$/);
  }
  // An entry with no courses has no list.
  await page.locator(`${f} .cx-list button`).first().click();
  await expect(card.locator('.cx-card-items')).toHaveCount(0);
});
