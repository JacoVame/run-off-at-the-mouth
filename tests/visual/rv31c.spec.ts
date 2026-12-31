import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// RV31C (spec docs/spec/RV31C-panels.md): every reading panel moves, closes and maximizes with the same three controls.
type Panel = { name: string; path: string; sel: string; stage: string; close: string; noun: string; opener: string; back: string; tall?: boolean };
const PANELS: Panel[] = [
  { name: 'Leggi', path: '/leggi/', sel: '.l3d-card', stage: '.l3d-stage', close: 'Chiudi la scheda', noun: 'la scheda', opener: '.l-cube >> nth=3', back: '.l-cube >> nth=3' },
  { name: 'Colophon', path: '/colophon/', sel: '#c3d-panel', stage: '.c3d-app', close: 'Chiudi il pannello', noun: 'il pannello', opener: '.c3d-layer[data-layer="5"]', back: '.c3d-layer[data-layer="5"]' },
  { name: 'Esplora', path: '/esplora/', sel: '.x3d-panels', stage: '.x3d-stage', close: 'Chiudi i pannelli', noun: 'i pannelli', opener: '.x-key >> nth=0', back: '.x-key >> nth=0' },
  { name: 'Chi sono, scheda', path: '/chi/', sel: '.cx-card', stage: '[data-cx]', close: 'Chiudi la scheda', noun: 'la scheda', opener: 'figure.cx-form:not([hidden]) .cx-list button >> nth=3', back: 'figure.cx-form:not([hidden]) .cx-svg' },
  { name: 'Chi sono, racconto', path: '/chi/', sel: '#chi-storia', stage: '.chi-storia-bg', close: 'Chiudi il racconto', noun: 'il racconto', opener: '.chi-dots', back: '.chi-dots', tall: true },
];
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'];
const WIDTHS: [number, number][] = [[360, 740], [390, 844], [700, 840], [840, 900], [1280, 800]];

async function open(page: Page, p: Panel, w: number, h: number, theme = 'neon-viola') {
  await page.setViewportSize({ width: w, height: h });
  // The texts of «Chi sono» start open here, so the story's dots are on the page at every size.
  await page.addInitScript((t) => { try { localStorage.setItem('motion', 'off'); localStorage.setItem('theme', t); if (!localStorage.getItem('chi-min-testa')) { localStorage.setItem('chi-min-testa', '0'); localStorage.setItem('chi-min-lente', '1'); } } catch { /* none */ } }, theme);
  await page.goto(p.path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await show(page, p);
}
async function show(page: Page, p: Panel) {
  await page.locator(p.opener).evaluate((b: HTMLElement) => { b.focus(); b.click(); });
  await expect(page.locator(p.sel)).toBeVisible();
  await frames(page);
}
const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const box = async (page: Page, sel: string) => { await frames(page); return (await page.locator(sel).boundingBox())!; };
async function inside(page: Page, p: Panel, what: string) {
  const b = await box(page, p.sel), s = await box(page, p.stage);
  expect(b.x, `${what} left`).toBeGreaterThanOrEqual(s.x - 1);
  expect(b.y, `${what} top`).toBeGreaterThanOrEqual(s.y - 1);
  expect(b.x + b.width, `${what} right`).toBeLessThanOrEqual(s.x + s.width + 1);
  expect(b.y + b.height, `${what} bottom`).toBeLessThanOrEqual(s.y + s.height + 1);
  return b;
}
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

for (const p of PANELS) {
  test(`RV31C-1 · ${p.name}: handle, maximize and close, at least 44 px, named in Italian, nothing over them`, async ({ page }) => {
    for (const [w, h] of WIDTHS) for (const theme of w === 1280 ? THEMES : THEMES.slice(0, 1)) {
      const what = `${w} ${theme}`;
      await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch { /* none */ } }, theme);
      await open(page, p, w, h, theme);
      const panel = page.locator(p.sel);
      const names = [new RegExp(`^Sposta ${p.noun}: `), `Massimizza ${p.noun}`, p.close];
      for (const name of names) {
        const b = panel.getByRole('button', { name, exact: true });
        await expect(b, what).toHaveCount(1);
        const r = (await b.boundingBox())!;
        expect(r.width, `${what} ${name}`).toBeGreaterThanOrEqual(44);
        expect(r.height, `${what} ${name}`).toBeGreaterThanOrEqual(44);
        expect(await b.evaluate((e) => { const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!t && e.contains(t); }), `${what} ${name} on top`).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), what).toBeLessThanOrEqual(0);
    }
  });

  test(`RV31C-2 · ${p.name}: moves by drag, one press and the keyboard, stays in its stage, and its place is remembered`, async ({ page }) => {
    for (const [w, h] of WIDTHS) {
      const what = `${p.name} ${w}`;
      await open(page, p, w, h);
      const grip = page.locator(`${p.sel} .pw-grip`), b0 = await box(page, p.sel);
      // One press: another place; four presses never leave the stage.
      await grip.click();
      const b1 = await inside(page, p, `${what} press`);
      expect(dist(b0, b1), `${what} press`).toBeGreaterThan(5);
      for (let k = 0; k < 3; k++) { await grip.click(); await inside(page, p, `${what} press ${k + 2}`); }
      // Drag far beyond each corner: it stops at the edges, and the release is not a press.
      const drag = async (x: number, y: number) => {
        const g = await box(page, `${p.sel} .pw-grip`);
        await page.mouse.move(g.x + 22, g.y + 22); await page.mouse.down(); await page.mouse.move(x, y, { steps: 6 }); await page.mouse.up();
        return inside(page, p, `${what} drag`);
      };
      const a = await drag(-2000, -2000), z = await drag(3000, 3000), s = await box(page, p.stage);
      expect(Math.abs(a.x - s.x) + Math.abs(a.y - s.y), `${what} top left`).toBeLessThanOrEqual(2);
      expect(Math.abs(z.x + z.width - s.x - s.width) + Math.abs(z.y + z.height - s.y - s.height), `${what} bottom right`).toBeLessThanOrEqual(2);
      // Keyboard: the arrows on the handle.
      await grip.focus();
      for (const k of ['ArrowLeft', 'ArrowUp']) await page.keyboard.press(k);
      const c = await inside(page, p, `${what} keys`);
      expect(dist(z, c), `${what} keys`).toBeGreaterThan(5);
      for (let k = 0; k < 40; k++) await page.keyboard.press('Shift+ArrowUp');
      await inside(page, p, `${what} keys to the edge`);
      await page.keyboard.press('Shift+ArrowDown');
      const last = await box(page, p.sel);
      // The place comes back on the next visit.
      await page.reload({ waitUntil: 'networkidle' });
      await show(page, p);
      expect(dist(last, await inside(page, p, `${what} again`)), `${what} remembered`).toBeLessThanOrEqual(2);
      await page.evaluate(() => { for (const k of ['l3d-card', 'c3d-panel', 'x3d-panels', 'chi-scheda', 'chi-storia']) localStorage.removeItem(k); });
    }
  });

  test(`RV31C-3 · ${p.name}: maximized it covers the window under the header and cuts no text; it is not remembered`, async ({ page }) => {
    for (const [w, h] of WIDTHS) {
      const what = `${p.name} ${w}`;
      await open(page, p, w, h);
      await page.getByRole('button', { name: `Massimizza ${p.noun}` }).click();
      const b = await box(page, p.sel), hdr = (await page.locator('header.site').boundingBox())!, top = hdr.y + hdr.height;
      expect(b.width / w, what).toBeGreaterThanOrEqual(0.9);
      expect(b.height / (h - top), what).toBeGreaterThanOrEqual(0.9);
      expect(b.y, what).toBeGreaterThanOrEqual(top - 1);
      const r = await page.locator(p.sel).evaluate((panel) => {
        // Every element that clips its content must let it scroll; nothing sticks out sideways.
        const cut = [panel, ...panel.querySelectorAll<HTMLElement>('*')].filter((e) => {
          const c = getComputedStyle(e);
          if (!e.getClientRects().length || e.closest('svg, select, .sr-only') || c.display === 'inline') return false;
          return (c.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 1) || (c.overflowX !== 'visible' && c.overflowX !== 'auto' && e.scrollWidth > e.clientWidth + 1);
        }).map((e) => e.className);
        const text = [...panel.querySelectorAll('p, li')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().width);
        return { cut, sideways: panel.scrollWidth - panel.clientWidth, line: Math.max(...text), rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
      });
      expect(r.cut, what).toEqual([]);
      expect(r.sideways, what).toBeLessThanOrEqual(1);
      expect(r.line / r.rem, `${what}: a readable line`).toBeLessThanOrEqual(46.1);
      // The rest of the page cannot be reached behind it (the story is a modal dialog with its own focus loop).
      for (let k = 0; k < 12; k++) {
        await page.keyboard.press('Tab');
        expect(await page.evaluate((s) => { const e = document.activeElement!; return e === document.body || !!e.closest(`${s}, header.site`); }, p.sel), `${what} tab ${k}`).toBe(true);
      }
      await page.reload({ waitUntil: 'networkidle' });
      await show(page, p);
      await expect(page.locator(p.sel)).not.toHaveClass(/pw-on/);
    }
  });

  test(`RV31C-4 · ${p.name}: Escape restores, then closes, and the focus goes back to what opened it`, async ({ page }) => {
    for (const [w, h] of [[390, 844], [1280, 800]]) {
      const what = `${p.name} ${w}`, panel = page.locator(p.sel);
      await open(page, p, w, h);
      const b0 = await box(page, p.sel);
      const max = panel.getByRole('button', { name: `Massimizza ${p.noun}` }), min = panel.getByRole('button', { name: `Ripristina ${p.noun}` });
      await max.focus(); await page.keyboard.press('Enter');
      await expect(min, what).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(panel, what).toBeVisible();
      await expect(max, what).toBeFocused();
      expect(dist(b0, await box(page, p.sel)), `${what} where it was`).toBeLessThanOrEqual(1.5);
      expect(await page.locator('[inert]').count(), what).toBe(0);
      await page.keyboard.press('Escape');
      await expect(panel, what).toBeHidden();
      await expect(page.locator(p.back), what).toBeFocused();
      // × closes a maximized panel at once, and leaves the page as it was.
      await show(page, p);
      await max.click();
      await panel.getByRole('button', { name: p.close }).click();
      await expect(panel, what).toBeHidden();
      await expect(page.locator(p.back), what).toBeFocused();
      expect(await page.evaluate(() => [document.querySelectorAll('[inert]').length, document.documentElement.classList.contains('pw-max')]), what).toEqual([0, false]);
    }
  });

  for (const theme of THEMES) test(`RV31C-5 · ${p.name}: no axe violation, open and maximized · ${theme}`, async ({ page }) => {
    for (const [w, h] of [[390, 844], [1280, 800]]) {
      await open(page, p, w, h, theme);
      const check = async (what: string) => { const r = await new AxeBuilder({ page }).analyze(); expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${p.name} ${w} ${what}`).toEqual([]); };
      await check('open');
      await page.getByRole('button', { name: `Massimizza ${p.noun}` }).click();
      await check('maximized');
    }
  });
}

test('RV31C-D5 · Esplora: moved, the panels float and the map takes the room back; «Aggancia» docks them', async ({ page }) => {
  const p = PANELS[2], sw = async () => (await box(page, p.stage)).width;
  await open(page, p, 1280, 800);
  const docked = await sw(), dock = page.getByRole('button', { name: 'Aggancia' });
  await expect(dock).toBeHidden();
  await page.locator(`${p.sel} .pw-grip`).click();
  expect(await sw()).toBeGreaterThan(docked + 300);
  await dock.click();
  await expect(dock).toBeHidden();
  await expect(page.locator(`${p.sel} .pw-grip`)).toBeFocused();
  expect(Math.abs((await sw()) - docked)).toBeLessThanOrEqual(1);
  await page.reload({ waitUntil: 'networkidle' });
  await show(page, p);
  expect(Math.abs((await sw()) - docked)).toBeLessThanOrEqual(1); // forgotten with the place
});

test('RV31C-2 · Leggi: with the card in any corner a chosen neuron leaves the whole brain in sight', async ({ page }) => {
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    await open(page, PANELS[0], w, h);
    for (let k = 0; k < 4; k++) {
      await page.locator('.l3d-card .pw-grip').click();
      await page.locator('.l-cube').nth(4 + k).evaluate((b: HTMLElement) => b.click());
      await frames(page);
      const r = await page.evaluate(() => {
        const s = document.querySelector<HTMLElement>('.l3d-stage')!, [x, y, q] = s.dataset.sphere!.split(' ').map(Number), a = s.getBoundingClientRect(), c = document.querySelector('.l3d-card')!.getBoundingClientRect();
        const px = Math.max(c.left - a.left, Math.min(c.right - a.left, x)), py = Math.max(c.top - a.top, Math.min(c.bottom - a.top, y));
        return { q, gap: Math.hypot(px - x, py - y) - q, l: x - q, t: y - q, r: a.width - x - q, b: a.height - y - q };
      });
      expect(r.q, `${w} corner ${k}`).toBeGreaterThan(40);
      for (const side of ['gap', 'l', 't', 'r', 'b'] as const) expect(r[side], `${w} corner ${k} ${side}`).toBeGreaterThanOrEqual(-1);
    }
  }
});

test('RV31C-3 · Esplora, «Matrice»: docked, floating and maximized the matrix fits and a square still tells the strength', async ({ page }) => {
  for (const [w, h] of [[390, 844], [840, 900], [1280, 800]]) {
    await open(page, PANELS[2], w, h);
    const pane = page.locator('[data-matrix-pane]');
    for (let k = 0; k < 12 && !(await pane.isVisible()); k++) await page.locator('[data-act="pnext"]').click();
    const check = async (what: string) => {
      await frames(page);
      const r = await pane.evaluate((p) => {
        const g = p.querySelector('.x-mx')!, marks = [...g.querySelectorAll<HTMLElement>('td i:not(.via)')].map((e) => ({ s: Number(getComputedStyle(e).getPropertyValue('--s')), w: e.getBoundingClientRect().width }));
        return { over: g.scrollWidth - g.clientWidth, k: marks.map((m) => m.w / m.s), kinds: new Set(marks.map((m) => m.s)).size };
      });
      expect(r.over, `${w} ${what}`).toBeLessThanOrEqual(1);
      expect(r.kinds, `${w} ${what}`).toBeGreaterThan(1);
      expect(Math.max(...r.k) - Math.min(...r.k), `${w} ${what}: width in proportion to the strength`).toBeLessThan(1);
    };
    await check('docked');
    await page.locator('.x3d-panels .pw-grip').click();
    await check('floating');
    await page.getByRole('button', { name: 'Massimizza i pannelli' }).click();
    await check('maximized');
  }
});

test('RV31C-2 · Esplora, «Gravità»: docked, floating and maximized its slider and boxes work and never move the panel', async ({ page }) => {
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    await open(page, PANELS[2], w, h);
    const pane = page.locator('[data-gravity-pane]'), slider = pane.locator('input[type="range"]').first(), power = pane.locator('input[type="checkbox"]').first();
    for (let k = 0; k < 12 && !(await pane.isVisible()); k++) await page.locator('[data-act="pnext"]').click();
    const check = async (what: string) => {
      const on = await power.isChecked(), b0 = await box(page, PANELS[2].sel);
      await power.click();
      expect(await power.isChecked(), `${w} ${what} box`).toBe(!on);
      await slider.scrollIntoViewIfNeeded();
      const s = (await slider.boundingBox())!, v0 = await slider.inputValue();
      await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await page.mouse.down();
      await page.mouse.move(s.x + s.width * (what === 'floating' ? 0.15 : 0.85), s.y + s.height / 2 + 30, { steps: 5 }); await page.mouse.up();
      expect(await slider.inputValue(), `${w} ${what} slider`).not.toBe(v0);
      expect(dist(b0, await box(page, PANELS[2].sel)), `${w} ${what} stays`).toBeLessThanOrEqual(0.5);
      await expect(pane).toBeVisible();
      expect(await page.locator('.x3d-leaf').evaluate((l) => l.scrollWidth - l.clientWidth), `${w} ${what} sideways`).toBeLessThanOrEqual(0);
    };
    await check('docked');
    await page.locator('.x3d-panels .pw-grip').click();
    await check('floating');
    await page.getByRole('button', { name: 'Massimizza i pannelli' }).click();
    await check('maximized');
  }
});
