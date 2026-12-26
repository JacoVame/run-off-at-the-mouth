import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

// «Chi sono», the scene as the opening (spec docs/spec/CHI4-chi-layout.md): CHI4-1 (stage in the first screen), CHI4-2
// (no frame, faded edges), CHI4-3 (focus visible), CHI4-4 (a panel per entry with its own data only, tether, Escape and
// close), CHI4-5 (lists hidden in 3D only), CHI4-6 (no overlap), CHI4-7 (below the first screen), CHI4-8 (photo),
// CHI4-9 (justification), CHI4-10 (name). fps (CHI4-11) is in fps.spec.ts, overflow/axe (CHI4-12) in chi.spec.ts.
const PATH = '/chi/';

async function open(page: Page, { w = 1280, h = 900, theme = 'neon-viola', lens = 'strati' } = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([t, l]) => {
    try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); localStorage.setItem('chi-lente', l); localStorage.removeItem('chi-card'); } catch { /* none */ }
  }, [theme, lens] as const);
  await page.goto(PATH, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
type Box = { x: number; y: number; width: number; height: number };
const meets = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// The entries of the data file, read as text (one block per entry; see chi.spec.ts CHI-4).
// A value is quoted or bare, and may be followed by a `# comment`.
const field = (b: string, k: string) => {
  const m = b.match(new RegExp(`\\n  ${k}: (?:"((?:[^"\\\\]|\\\\.)*)"|([^#\\n]*?))\\s*(?:#[^\\n]*)?\\n`));
  return m ? (m[1] ?? m[2]).replace(/\\"/g, '"') : undefined;
};
const ENTRIES = readFileSync('src/data/chi/voci.yaml', 'utf8').split(/\n(?=- id: )/).filter((b) => b.startsWith('- id: '))
  .map((b) => ({ id: b.match(/^- id: (\S+)/)![1], title: field(b, 'title')!, org: field(b, 'org'), summary: field(b, 'summary'), status: field(b, 'status') }))
  .filter((e) => e.status === 'confermato');

for (const [w, h] of [[1280, 900], [1440, 900]]) {
  test(`CHI4-1/2 · ${w}×${h}: the stage is in the first screen, ≥ 70% of the viewport, with no frame and faded edges`, async ({ page }) => {
    await open(page, { w, h });
    const stage = page.locator('figure.cx-form[data-form="strati"] .cx-stage');
    const b = (await stage.boundingBox())!;
    const visible = Math.max(0, Math.min(b.x + b.width, w) - Math.max(b.x, 0)) * Math.max(0, Math.min(b.y + b.height, h) - Math.max(b.y, 0));
    expect(visible / (w * h)).toBeGreaterThanOrEqual(0.7);
    const st = await stage.evaluate((el) => {
      const c = getComputedStyle(el);
      const f = getComputedStyle(el, '::before');
      return { border: [c.borderTopWidth, c.borderRightWidth, c.borderBottomWidth, c.borderLeftWidth], mask: f.backgroundImage, bg: getComputedStyle(document.body).backgroundColor, inset: [f.top, f.left, f.pointerEvents] };
    });
    expect(st.border).toEqual(['0px', '0px', '0px', '0px']);
    // The edges fade into the page: a still layer over the scene, from the page background to transparent, all round.
    expect(st.mask.match(/linear-gradient\(/g)?.length).toBe(2);
    expect(st.mask).toContain(st.bg);
    expect(st.mask).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(st.inset).toEqual(['0px', '0px', 'none']);
  });
}

test('CHI4-3 · keyboard focus on the scene draws a visible ring (≥ 3:1 is the --hi token, checked by check-contrast)', async ({ page }) => {
  await open(page);
  const svg = page.locator('figure.cx-form[data-form="strati"] .cx-svg');
  const ring = () => svg.evaluate((el) => getComputedStyle(el.closest('.cx-stage')!, '::after').borderTopStyle);
  expect(await ring()).toBe('none');
  await page.locator('.cx-root [data-cx-toggle]').focus();
  await page.keyboard.press('Tab');
  await expect(svg).toBeFocused();
  expect(await ring()).toBe('dashed');
});

test('CHI4-4 · every entry opens a panel with only its own data, tied by a tether; × and Escape close it', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const f = 'figure.cx-form[data-form="strati"]';
  const card = page.locator('.cx-card'), tether = page.locator('.cx-tether');
  const ids = await page.locator(`${f} .cx-list button`).evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.id!));
  const entryOf = await page.evaluate(() => Object.fromEntries((JSON.parse(document.querySelector('.cx-data')!.textContent!).model.segments as { id: string; entry: string }[]).map((s) => [s.id, s.entry])));
  await expect(card).toBeHidden();
  await page.locator(`${f} .cx-svg`).focus();
  const seen = new Set<string>();
  for (const id of ids) {
    await page.keyboard.press('ArrowRight');
    const e = ENTRIES.find((x) => x.id === entryOf[id])!;
    expect(e, id).toBeTruthy();
    await expect(card).toBeVisible();
    await expect(card.locator('.cx-c-title')).toHaveText(e.org ?? e.title);
    if (e.summary) await expect(card).toContainText(e.summary);
    // Only its own data: no other entry's summary is in the panel.
    const text = await card.innerText();
    for (const o of ENTRIES) if (o.id !== e.id && o.summary && o.summary !== e.summary) expect(text.includes(o.summary), `${e.id} shows ${o.id}`).toBe(false);
    await expect(tether).toHaveClass(/\bon\b/);
    seen.add(e.id);
  }
  expect(seen.size).toBe(new Set(Object.values(entryOf)).size);
  await card.locator('.cx-close').click();
  await expect(card).toBeHidden();
  await expect(tether).not.toHaveClass(/\bon\b/);
  await expect(page.locator(`${f} .cx-svg`)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(card).toBeVisible();
  await card.locator('.cx-close').focus();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
});

test('CHI4-4 · an era opens its own panel too', async ({ page }) => {
  await open(page);
  const eras = await page.evaluate(() => JSON.parse(document.querySelector('.cx-data')!.textContent!).model.eras as { id: string; title: string }[]);
  const tpl = await page.locator('template[data-card^="a:"]').evaluateAll((ts) => ts.map((t) => (t as HTMLTemplateElement).dataset.card));
  expect(tpl).toEqual(eras.map((e) => 'a:' + e.id));
  // An era is chosen by a click on its band; the lens that draws the bands most plainly is Strati.
  const band = page.locator('figure.cx-form[data-form="strati"] .cx-svg [data-era]').first();
  await expect(band).toHaveCount(1);
  const id = await band.getAttribute('data-era');
  await band.dispatchEvent('click');
  await expect(page.locator('.cx-card .cx-c-title')).toHaveText(eras.find((e) => e.id === id)!.title);
  await expect(page.locator('.cx-tether')).toHaveClass(/\bon\b/);
});

test('CHI4-5 · the text lists are hidden in the 3D view and shown in the text view', async ({ page }) => {
  await open(page);
  const lists = ['.chi-tl-text', 'section[aria-labelledby="cv-esperienza"]', 'section[aria-labelledby="cv-formazione"]', 'section[aria-labelledby="cv-ricerca"]'];
  for (const s of lists) await expect(page.locator(s), s).toBeHidden();
  await page.locator('.cx-root [data-cx-toggle]').click();
  for (const s of lists) await expect(page.locator(s), s).toBeVisible();
});

for (const [w, h] of [[1280, 900], [1440, 900], [1600, 1000]]) {
  test(`CHI4-6 · ${w}×${h}: header, wheel and texts, panel and view pad do not overlap`, async ({ page }) => {
    for (const lens of ['elica', 'strati', 'sentiero']) {
      await open(page, { w, h, lens });
      await page.locator(`figure.cx-form[data-form="${lens}"] .cx-svg`).focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('.cx-card')).toBeVisible();
      const parts = {
        head: '.chi-first .chi-head', lenses: '.cx-lenses', card: '.cx-card',
        pad: `figure.cx-form[data-form="${lens}"] .x3d-pad`, list: `figure.cx-form[data-form="${lens}"] .cx-list-wrap`,
      };
      const boxes: Record<string, Box> = {};
      for (const [k, s] of Object.entries(parts)) boxes[k] = (await page.locator(s).boundingBox())!;
      const keys = Object.keys(boxes);
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
        expect(meets(boxes[keys[i]], boxes[keys[j]]), `${lens}: ${keys[i]} × ${keys[j]}`).toBe(false);
      }
      for (const [k, b] of Object.entries(boxes)) expect(b.y + b.height, `${lens}: ${k} in the first screen`).toBeLessThanOrEqual(h);
    }
  });
}

test('CHI4-7 · below the first screen: the rest of Apertura (≤ 35rem), the lenses paragraph, then up to 3 columns', async ({ page }) => {
  await open(page, { w: 1440 });
  const first = (await page.locator('.chi-first').boundingBox())!;
  const open_ = page.locator('section.chi-open');
  const ob = (await open_.boundingBox())!;
  expect(ob.y).toBeGreaterThanOrEqual(first.y + first.height - 1);
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  expect(ob.width).toBeLessThanOrEqual(35 * rem + 1);
  await expect(open_.locator('p').last()).toHaveClass(/chi-lenti-intro/);
  await expect(open_.locator('.chi-lenti-intro')).toBeVisible();
  const more = await page.locator('.chi-more').evaluate((el) => ({ cols: getComputedStyle(el).columnCount, w: el.getBoundingClientRect().width,
    h2: [...el.querySelectorAll(':scope > section > h2')].map((h) => h.textContent!.trim()) }));
  expect(more.cols).toBe('3');
  expect(more.w).toBeLessThanOrEqual(64 * rem);
  expect(more.h2).toEqual(['Competenze', 'Certificazioni e corsi', 'Progetti', 'Lingue', 'Fuori dal lavoro', 'Contatti']);
  // In the text view the lenses paragraph goes with the lenses.
  await page.locator('.cx-root [data-cx-toggle]').click();
  await expect(open_.locator('.chi-lenti-intro')).toBeHidden();
});

test('CHI4-8 · the photo: 6.5rem wide, cropped 3:4 from the top, the text beside it and then below', async ({ page }) => {
  for (const w of [390, 1280]) {
    await open(page, { w });
    const r = await page.locator('.chi-foto').evaluate((img) => {
      const c = getComputedStyle(img), b = img.getBoundingClientRect();
      const p = img.closest('.chi-head')!.querySelector('p.chi-long')!.getBoundingClientRect();
      return { rem: parseFloat(getComputedStyle(document.documentElement).fontSize), w: b.width, ratio: b.width / b.height, fit: c.objectFit, pos: c.objectPosition, float: c.float, top: b.top, bottom: b.bottom, right: b.right, pBottom: p.bottom, pLeft: p.left, h1Left: (() => { const r = document.createRange(); r.selectNodeContents(img.parentElement!.querySelector('h1')!); return r.getClientRects()[0].left; })() };
    });
    expect(r.w, `${w}`).toBeCloseTo(6.5 * r.rem, 0);
    expect(r.ratio, `${w}`).toBeCloseTo(0.75, 2);
    expect(r.fit).toBe('cover');
    expect(r.pos).toMatch(/^50% 0(%|px)$/);
    expect(r.float).toBe('left');
    expect(r.h1Left, `${w}: the name beside the photo`).toBeGreaterThan(r.right);
    expect(r.pBottom, `${w}: the text continues below the photo`).toBeGreaterThan(r.bottom);
  }
});

test('CHI4-9 · long paragraphs are justified and hyphenated; short lines are not', async ({ page }) => {
  await open(page, { w: 1440 });
  const long = await page.locator('p.chi-long:visible').evaluateAll((ps) => ps.map((p) => { const c = getComputedStyle(p); return [c.textAlign, c.hyphens]; }));
  expect(long.length).toBeGreaterThanOrEqual(5);
  for (const l of long) expect(l).toEqual(['justify', 'auto']);
  for (const s of ['.chi-head .lede', 'section[aria-labelledby="chi-fuori"] p, .chi-more section:has(h2:text("Fuori dal lavoro")) p', '.chi-cv li > div']) {
    const al = await page.locator(s).first().evaluate((p) => getComputedStyle(p).textAlign).catch(() => null);
    if (al) expect(al, s).not.toBe('justify');
  }
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('it');
});

test('CHI4-10 · the name is «Luca Gagliano»; the signature line and the photo text are unchanged', async ({ page }) => {
  await open(page);
  await expect(page.locator('main h1')).toHaveText('Luca Gagliano');
  await expect(page.locator('.chi-head .lede')).toHaveText('I testi di questo sito sono firmati Jacob Vame.');
  await expect(page.locator('.chi-foto')).toHaveAttribute('alt', 'Jacob Vame');
});
