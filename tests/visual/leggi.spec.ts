import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { searchCases, shownIds } from './search-helpers';

// /leggi/ (spec F4c, second revision, block R): F4c-52 hexagon background with readable text; F4c-54 the scene, a sphere
// until LEGGI3 and a brain since (data-sphere is now the brain's bounding sphere).
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, theme: string, w: number, h: number, motion = 'on') {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [theme, motion]);
  await page.goto('/leggi/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

// Contrast of every visible text run against the darkest/lightest background pixel actually behind it: the text is
// made transparent, the page is captured, and each text box is scanned pixel by pixel.
async function worstContrast(page: Page) {
  const boxes = await page.evaluate(() => {
    const out: { x: number; y: number; w: number; h: number; c: string; t: string }[] = [];
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent!.trim()) continue;
      const el = n.parentElement!, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden="true"], svg, .sr-only')) continue; // .sr-only: clipped to 1 px, never seen
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue;
        out.push({ x: r.left, y: r.top, w: r.width, h: r.height, c: cs.color, t: n.textContent!.trim().slice(0, 30) });
      }
    }
    return out;
  });
  await page.addStyleTag({ content: '* { color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }' });
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ png, boxes }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d')!; g.drawImage(img, 0, 0);
    const k = img.width / innerWidth;
    const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    let worst = { ratio: Infinity, t: '' };
    for (const b of boxes) {
      const [r, gg, bb] = b.c.match(/[\d.]+/g)!.map(Number);
      const lt = L(r, gg, bb);
      const x0 = Math.max(0, Math.round(b.x * k)), y0 = Math.max(0, Math.round(b.y * k));
      const w = Math.min(cv.width - x0, Math.round(b.w * k)), h = Math.min(cv.height - y0, Math.round(b.h * k));
      if (w <= 0 || h <= 0) continue;
      const d = g.getImageData(x0, y0, w, h).data;
      for (let i = 0; i < d.length; i += 4) {
        const lb = L(d[i], d[i + 1], d[i + 2]), ratio = (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05);
        if (ratio < worst.ratio) worst = { ratio, t: b.t };
      }
    }
    return { ...worst, runs: boxes.length };
  }, { png, boxes });
}

for (const theme of THEMES) for (const [w, h] of [[1280, 800], [390, 844]] as const) {
  test(`F4c-52 · /leggi/ has the hexagon background; text ≥ 4.5:1 on it · ${theme} · ${w}`, async ({ page }) => {
    await open(page, theme, w, h);
    const bg = await page.evaluate(() => {
      const e = document.querySelector('.page-bg'), r = e?.getBoundingClientRect();
      return e && { tiles: [...e.querySelectorAll('path')].reduce((t, p) => t + (p.getAttribute('d')?.match(/M/g)?.length ?? 0), 0), w: r!.width, h: r!.height, op: Number(getComputedStyle(e).opacity) };
    });
    expect(bg).not.toBeNull();
    expect(bg!.tiles).toBeGreaterThan(20); // rhombi (subpaths), grouped by face colour
    expect(bg!.w).toBe(w); // covers the viewport
    expect(bg!.h).toBe(h);
    // The list view (the page without JS, «Elenco» with JS).
    await page.click('[data-l3d-mode]');
    const c = await worstContrast(page);
    console.log(`F4c-52 ${theme} ${w} list: worst text contrast ${c.ratio.toFixed(2)}:1 on "${c.t}" (${c.runs} text runs)`);
    expect(c.runs).toBeGreaterThan(10);
    expect(c.ratio).toBeGreaterThanOrEqual(4.5);
  });

  test(`LEGGI3 / F4c-54a · brain view: lines coloured by lobe, no glass (D3), hexagons kept, text ≥ 4.5:1 with a card open · ${theme} · ${w}`, async ({ page }) => {
    await open(page, theme, w, h, 'off');
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('.l3d-stage')?.dataset.brain) > 0);
    const s = await page.evaluate(() => {
      const st = document.querySelector<HTMLElement>('.l3d-stage')!;
      const len = (q: string) => [...document.querySelectorAll(q)].reduce((t, p) => t + (p.getAttribute('d')?.length ?? 0), 0);
      const lobes = new Set([...document.querySelectorAll('.l3d-svg .l3d-wire')].filter((p) => p.getAttribute('d')).map((p) => p.getAttribute('stroke')));
      return {
        back: len('.x-links .l3d-wire'), near: len('.x-front .l3d-wire'), lobes: lobes.size, detail: st.dataset.detail,
        cubes: document.querySelectorAll('.l3d-svg .x-cube').length, floor: document.querySelectorAll('.l3d-svg .x-quad').length,
        glass: document.querySelectorAll('.l3d-glass').length, sphere: st.dataset.sphere, bg: !!document.querySelector('.page-bg'),
      };
    });
    console.log(`LEGGI3 ${theme} ${w}:`, JSON.stringify(s));
    expect(s.back).toBeGreaterThan(2000);
    expect(s.near).toBeGreaterThan(2000);
    expect(s.lobes).toBeGreaterThanOrEqual(8); // B2: one colour per lobe
    expect(s.detail).toBe('full');
    expect(s.floor).toBe(0);
    expect(s.glass).toBe(0);
    expect(s.bg).toBe(true);
    await page.locator('.l-cube').first().press('Enter');
    const c = await worstContrast(page);
    console.log(`F4c-54a ${theme} ${w} brain + card: worst text contrast ${c.ratio.toFixed(2)}:1 on "${c.t}" (${c.runs} text runs)`);
    expect(c.runs).toBeGreaterThan(5);
    expect(c.ratio).toBeGreaterThanOrEqual(4.5);
  });
}

// ---- F4c-54b…e
const posts = (page: Page) => page.locator('.l3d-list .card').count();
const sel = (page: Page) => page.locator('.l3d-stage').evaluate((st: HTMLElement) => ({
  zoom: Number(st.dataset.zoom), pan: st.dataset.pan!.split(' ').map(Number), az: Number(st.dataset.az), tilt: Number(st.dataset.tilt),
  sphere: st.dataset.sphere!.split(' ').map(Number),
}));

test('F4c-54b · one neuron per article (LEGGI4; a cube before), placed deterministically, its colour = level', async ({ page }) => {
  await open(page, 'neon-viola', 1280, 800, 'off');
  const n = await posts(page);
  await expect(page.locator('.l3d-svg .x-cube')).toHaveCount(n);
  await expect(page.locator('.l-cube')).toHaveCount(n);
  const where = () => page.evaluate(() => [...document.querySelectorAll<SVGGElement>('.l3d-svg .x-cube')].map((g) => `${g.dataset.n}:${g.dataset.w}`).sort());
  const a = await where(); // world positions (oldest article first)
  expect(new Set(a.map((s) => s.split(':')[1])).size).toBe(n);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  expect(await where()).toEqual(a);
  const tops = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.l-cube')].map((b) => [b.dataset.lv, document.querySelector<SVGGElement>(`.l3d-svg .x-cube[data-n="${b.dataset.n}"]`)!.style.getPropertyValue('--top')]));
  const face: Record<string, string> = { 'per-chiunque': 'var(--cell1)', tecnico: 'var(--cell2)', scavare: 'var(--cell3)' };
  for (const [lv, t] of tops) expect(t).toBe(face[lv!]);
});

for (const [w, h] of [[1280, 800], [390, 844]] as const) {
  test(`F4c-54c/e, F4e-5 · choosing a cube: translucent sphere, no dashed ring, the whole sphere centred in the free area, rotation and tilt towards the cube, card bounds; motion off = no tween · ${w}`, async ({ page }) => {
    await open(page, 'neon-viola', w, h, 'off');
    const s0 = await sel(page);
    const z0 = s0.zoom;
    // Click a visible point of a painted cube.
    const pt = await page.evaluate(() => {
      for (const g of document.querySelectorAll('.l3d-svg .x-cube')) {
        const r = g.querySelector('.x-top')!.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (document.elementFromPoint(x, y)?.closest('.x-cube') === g) return { x, y, n: (g as SVGGElement).dataset.n };
      }
      return null;
    });
    expect(pt).not.toBeNull();
    await page.mouse.click(pt!.x, pt!.y);
    await expect(page.locator(`.l-cube[data-n="${pt!.n}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.l3d-card')).toBeVisible();
    // Movimento off: the pan is already final on the next frame (no tween).
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const r = await page.evaluate((n) => {
      const st = document.querySelector('.l3d-stage')!.getBoundingClientRect(), cd = document.querySelector('.l3d-card')!.getBoundingClientRect();
      const g = document.querySelector<SVGGElement>(`.l3d-svg .x-cube[data-n="${n}"]`)!, c = document.querySelector<SVGCircleElement>('.l3d-sel')!;
      return { sw: st.width, sh: st.height, sl: st.left, stp: st.top, cw: cd.width, ch: cd.height, cl: cd.left, ct: cd.top,
        gx: Number(g.dataset.sx), gy: Number(g.dataset.sy), cx: Number(c.getAttribute('cx')), cy: Number(c.getAttribute('cy')), cr: Number(c.getAttribute('r')),
        dash: getComputedStyle(c).strokeDasharray, fill: getComputedStyle(c).fill, shown: c.style.display !== 'none',
        dashedRings: [...document.querySelectorAll('.l3d-svg *')].filter((e) => { const d = getComputedStyle(e).strokeDasharray; return d && d !== 'none'; }).length };
    }, pt!.n);
    console.log(`F4c-54c ${w}:`, JSON.stringify(r));
    expect(r.shown).toBe(true);
    expect(r.dash).toBe('none');
    expect(r.dashedRings).toBe(0);
    expect(r.fill).toContain('url');
    expect(Math.hypot(r.cx - r.gx, r.cy - r.gy)).toBeLessThan(20); // the sphere wraps the cube
    // F4e-5 (author 2026-12-08): the sphere stays whole and centred in the part of the stage the card leaves free;
    // rotation and tilt change to bring the cube towards the reader; the zoom never grows.
    const s1 = await sel(page);
    console.log(`F4e-5 ${w}: before`, JSON.stringify(s0), 'after', JSON.stringify(s1));
    expect(s1.zoom).toBeLessThanOrEqual(z0);
    const [sx, sy, sr] = s1.sphere;
    const free = w > 640 ? { x0: 0, y0: 0, x1: r.cl - r.sl, y1: r.sh } : { x0: 0, y0: 0, x1: r.sw, y1: r.ct - r.stp };
    expect(sx).toBeCloseTo((free.x0 + free.x1) / 2, -1);
    expect(sy).toBeCloseTo((free.y0 + free.y1) / 2, -1);
    expect(sx - sr).toBeGreaterThanOrEqual(free.x0 - 1);
    expect(sx + sr).toBeLessThanOrEqual(free.x1 + 1);
    expect(sy - sr).toBeGreaterThanOrEqual(free.y0 - 1);
    expect(sy + sr).toBeLessThanOrEqual(free.y1 + 1);
    expect(s1.az !== s0.az || s1.tilt !== s0.tilt).toBe(true);
    // Nothing in the card is cut off: it never needs its own scroll.
    expect(await page.locator('.l3d-card').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
    if (w > 640) expect(r.cw / r.sw).toBeLessThanOrEqual(0.4);
    else expect(r.ch / r.sh).toBeLessThanOrEqual(0.55);
    // The cube is inside the free part (not under the card).
    if (w > 640) expect(r.gx).toBeLessThan(r.cl - r.sl); else expect(r.gy).toBeLessThan(r.ct - r.stp);
    // Escape closes the card and pans back.
    await page.keyboard.press('Escape');
    await expect(page.locator('.l3d-card')).toBeHidden();
    await expect.poll(async () => (await sel(page)).pan).toEqual([0, 0]);
  });
}

for (const [w, h] of [[1280, 800], [390, 844]] as const) {
  test(`F4c-54d · no page scroll, keyboard reaches every article, axe clean · ${w}`, async ({ page }) => {
    await open(page, 'neon-viola', w, h, 'off');
    expect(await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth])).toEqual([0, 0]);
    const n = await posts(page);
    // Tab from the «Elenco» button walks the cubes in order, newest first, each showing its focus on the painted cube.
    await page.locator('[data-l3d-mode]').focus();
    const seen: string[] = [];
    for (let i = 0; i < n; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => { const a = document.activeElement as HTMLElement; return a.classList.contains('l-cube') ? a.dataset.iso! + '|' + document.querySelector(`.l3d-svg .x-cube[data-n="${a.dataset.n}"]`)!.classList.contains('kfocus') : 'other:' + a.className; });
      seen.push(f);
    }
    expect(seen.every((s) => s.endsWith('|true'))).toBe(true);
    const iso = seen.map((s) => s.split('|')[0]);
    expect(iso).toEqual([...iso].sort().reverse());
    await page.keyboard.press('Enter');
    await expect(page.locator('.l3d-card')).toBeVisible();
    const axe = await new AxeBuilder({ page }).include('main').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });
}

test('F4c-54d · without JS: the list, no sphere, every article linked', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4329' });
  const page = await ctx.newPage();
  await page.goto('/leggi/');
  await expect(page.locator('[data-l3d]')).toBeHidden();
  await expect(page.locator('[data-l3d-mode]')).toBeHidden();
  const cards = page.locator('.l3d-list .card');
  const n = await cards.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) { await expect(cards.nth(i)).toBeVisible(); await expect(cards.nth(i).locator('a').first()).toHaveAttribute('href', /^\/p\//); }
  await ctx.close();
});

test('F4c-54 · «Elenco» switches to the list and back', async ({ page }) => {
  await open(page, 'neon-viola', 1280, 800, 'off');
  await expect(page.locator('.l3d-list')).toBeHidden();
  await page.click('[data-l3d-mode]');
  await expect(page.locator('[data-l3d-mode]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.l3d-list .card').first()).toBeVisible();
  await expect(page.locator('[data-l3d]')).toBeHidden();
  await page.click('[data-l3d-mode]');
  await expect(page.locator('[data-l3d]')).toBeVisible();
  await expect(page.locator('.l3d-list')).toBeHidden();
});

// ---- F4-S (spec F4, author 2026-12-07): search at the top of /leggi/, over title, description, tags, series, level.
test('F4-S1 · typing filters list and sphere by title, description, tag, series and level; no match says so; clearing restores', async ({ page }) => {
  await open(page, 'neon-viola', 1280, 800, 'off');
  const { idx, search, cases } = await searchCases(page);
  const q = page.locator('#l-q');
  for (const [kind, text] of cases) {
    const want = search(idx, text).sort();
    await q.fill(text);
    const got = await shownIds(page);
    console.log(`F4-S1 ${kind} «${text}» → ${want.length} (${want.join(', ')})`);
    if (kind !== 'no match') expect(want.length, kind).toBeGreaterThan(0);
    expect(got.list).toEqual(want);
    expect(got.keys).toEqual(want);
    expect(got.lit).toBe(want.length);
    const status = await page.locator('.l-status').textContent();
    if (!want.length) expect(status).toContain('Nessun articolo corrisponde');
    else expect(status).toMatch(new RegExp(`^(${want.length} articol|Tutti i ${idx.length})`));
  }
  await q.fill('');
  const all = await shownIds(page);
  expect(all.list.length).toBe(idx.length);
  expect(all.keys.length).toBe(idx.length);
  await expect(page.locator('.l-status')).toBeEmpty();
  // Escape in the field clears it; a chosen article that stops matching closes its card.
  await page.locator('.l-cube').first().press('Enter');
  await expect(page.locator('.l3d-card')).toBeVisible();
  await q.fill('qqqzzz');
  await expect(page.locator('.l3d-card')).toBeHidden();
  await q.press('Escape');
  await expect(q).toHaveValue('');
});

test('F4-S2 · without JS there is no search field and the whole list is there', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4329' });
  const page = await ctx.newPage();
  await page.goto('/leggi/');
  await expect(page.locator('[data-l-search]')).toBeHidden();
  const n = (await page.evaluate(() => JSON.parse(document.getElementById('l-index')!.textContent!).length)) as number;
  await expect(page.locator('.l3d-list .l-item')).toHaveCount(n);
  for (const it of await page.locator('.l3d-list .l-item').all()) await expect(it).toBeVisible();
  await ctx.close();
});

for (const theme of THEMES) for (const [w, h] of [[1280, 800], [390, 844]] as const) {
  test(`F4-S3 · search is labelled, keyboard-only, announced, axe clean, text ≥ 4.5:1, no page scroll · ${theme} · ${w}`, async ({ page }) => {
    await open(page, theme, w, h, 'off');
    const q = page.locator('#l-q');
    await expect(q).toHaveAccessibleName('Cerca fra gli articoli');
    await expect(page.locator('.l-status')).toHaveAttribute('role', 'status');
    // Keyboard only: Tab reaches the field, typing filters, Tab goes on to the matching cubes only.
    await page.locator('h1').click();
    for (let i = 0; i < 10 && !(await q.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(q).toBeFocused();
    await page.keyboard.type('trucco');
    const want = (await shownIds(page)).keys;
    await page.keyboard.press('Tab'); // «Elenco»
    const tabbed: string[] = [];
    for (let i = 0; i < want.length; i++) { await page.keyboard.press('Tab'); tabbed.push(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.url ?? 'other')); }
    expect(tabbed.map((u) => u.replace(/^\/p\/|\/$/g, '')).sort()).toEqual(want);
    expect(await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth])).toEqual([0, 0]);
    const axe = await new AxeBuilder({ page }).include('main').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
    await q.fill('qqqzzz'); // the longest status line
    const c = await worstContrast(page);
    console.log(`F4-S3 ${theme} ${w}: worst text contrast ${c.ratio.toFixed(2)}:1 on "${c.t}" (${c.runs} text runs)`);
    expect(c.ratio).toBeGreaterThanOrEqual(4.5);
  });
}
