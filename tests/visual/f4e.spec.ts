import { test, expect, type Page } from '@playwright/test';

// F4e (spec docs/spec/F4e-author-fixes-1208.md): the author's fix list of 2026-12-08.

async function go(page: Page, path: string, w = 1280, h = 800) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'off'); } catch { /* none */ } });
  await page.goto(path, { waitUntil: 'networkidle' });
}

test('F4e-2 · the site title is on one line, from 320 to 1920 px, with no overflow', async ({ page }) => {
  for (const w of [320, 390, 820, 1280, 1920]) {
    await go(page, '/', w, 900);
    const r = await page.evaluate(() => {
      const h = document.querySelector('.hero h1')!, cs = getComputedStyle(h);
      return { lines: Math.round(h.getBoundingClientRect().height / parseFloat(cs.lineHeight)), clip: h.scrollWidth - h.clientWidth, ov: document.documentElement.scrollWidth - innerWidth };
    });
    expect(r, `${w}`).toEqual({ lines: 1, clip: 0, ov: 0 });
  }
});

test('F4e-1 · publication dates as given by the author', async ({ page }) => {
  const want: Record<string, string> = { 'p-uguale-np': '2026-12-01', 'un-giro-completo': '2026-12-03', 'legami-che-non-possono-esistere': '2026-12-07', 'il-bottone-dellascensore': '2026-12-08' };
  for (const [slug, iso] of Object.entries(want)) {
    await page.goto(`/p/${slug}/`);
    await expect(page.locator('.post-head time').first(), slug).toHaveAttribute('datetime', new RegExp('^' + iso));
  }
});

test('F4e-11 · theme labels are the colour names only; the saved id still applies', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('theme', 'neon-corallo'); } catch { /* none */ } });
  await go(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'neon-corallo');
  const text = await page.locator('header.site').innerText();
  expect(text).not.toMatch(/neon/i);
  expect(text).toContain('Corallo');
});

// F4e-3 and F4e-4: continuous flow, and the sections menu follows the page shown whatever moves it.
// LEGGI2 (2026-12-28): several sections can start on one page; the current one is then any of them (↓/↑ step through
// them), so «in sync» means: the current section's heading is on the page shown, or, if no heading is on it, the
// current section is the last one that started before it.
const SECTION = (page: Page) => page.evaluate(() => {
  const v = document.querySelector('[data-reader-view]')!.getBoundingClientRect();
  const lab = (h: Element) => h.textContent!.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, ' ').trim();
  const hs = [...document.querySelectorAll('.prose h2')].filter((h) => lab(h) && h.getClientRects().length);
  const on = hs.filter((h) => { const r = h.getClientRects()[0]; return r.left >= v.left - 2 && r.right <= v.right + 2; }).map(lab);
  const before = hs.filter((h) => h.getClientRects()[0].right <= v.left + 2);
  const exp = before.length ? lab(before[before.length - 1]) : 'Inizio';
  const rail = document.querySelector('.reader-rail a[aria-current]')?.textContent ?? '';
  return { exp: on.includes(rail) || (rail === 'Inizio' && !before.length) ? rail : on.length ? on.join(' | ') : exp, rail };
});
for (const slug of ['un-giro-completo', 'legami-che-non-possono-esistere', 'p-uguale-np']) {
  test(`F4e-4 · the sections menu stays in sync with the page (buttons, keys, wheel, index) · ${slug}`, async ({ page }) => {
    await go(page, `/p/${slug}/`, 1280, 900);
    await page.waitForTimeout(800);
    await page.mouse.move(800, 400);
    const steps: [string, () => Promise<unknown>][] = [
      ['page→', () => page.click('[data-go="page-next"]')], ['page→', () => page.click('[data-go="page-next"]')],
      ['key→', () => page.keyboard.press('ArrowRight')], ['wheel', () => page.mouse.wheel(0, 400)],
      ['sec↓', () => page.click('[data-go="sec-next"]')], ['sec↓', () => page.click('[data-go="sec-next"]')],
      ['key↓', () => page.keyboard.press('ArrowDown')], ['index 6', () => page.click('.reader-rail li:nth-child(6) a')],
      ['page←', () => page.click('[data-go="page-prev"]')], ['sec↑', () => page.click('[data-go="sec-prev"]')],
      ['index 2', () => page.click('.reader-rail li:nth-child(2) a')],
    ];
    for (const [name, f] of steps) {
      await f();
      await page.waitForTimeout(500);
      const s = await SECTION(page);
      expect(s.rail, `${slug} after ${name}`).toBe(s.exp);
    }
  });
}

test('F4e-3 · continuous flow: no page under half full, except before a block without pictures (F4e-F7)', async ({ page }) => {
  const report: string[] = [];
  for (const slug of ['p-uguale-np', 'legami-che-non-possono-esistere', 'un-giro-completo', 'il-bottone-dellascensore', 'lo-stesso-fiume', 'il-test-che-puo-fallire', 'riemann-e-le-macchine', 'il-vuoto-ha-un-brutto-carattere', 'il-terzo-mondo']) {
    await go(page, `/p/${slug}/`, 1280, 900);
    await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const f = document.querySelector('.reader-flow')!, vr = f.getBoundingClientRect(), st = vr.width + parseFloat(getComputedStyle(f).columnGap);
      const col = (x: number) => Math.floor((x - vr.left + 2) / st);
      const fill: number[] = [];
      const add = (rs: DOMRectList | DOMRect[]) => { for (const q of rs) if (q.width >= 1 && q.height >= 1) { const k = col(q.left); fill[k] = Math.max(fill[k] ?? 0, q.bottom - vr.top); } };
      const prose = document.querySelector('.reader-flow .prose')!;
      const tw = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT), rg = document.createRange();
      while (tw.nextNode()) { if (!tw.currentNode.textContent!.trim()) continue; rg.selectNodeContents(tw.currentNode); add(rg.getClientRects()); }
      prose.querySelectorAll('img, svg, canvas, pre, table, hr').forEach((e) => add(e.getClientRects()));
      const blocks = [...prose.querySelectorAll(':scope > *, :scope .essay > *')];
      const firstOn = (k: number) => {
        for (const e of blocks) {
          const rs = [...e.getClientRects()];
          if (rs.length && col(rs[0].left) === k) return { tag: e.tagName, h: rs.filter((q) => col(q.left) === k).reduce((a, q) => a + q.height, 0) };
        }
        return null;
      };
      const out: { page: number; pct: number; next: string; nextH: number; wide: boolean }[] = [];
      for (let k = 0; k < fill.length - 1; k++) {
        const pct = (fill[k] ?? 0) / vr.height;
        if (pct >= 0.5) continue;
        let n = firstOn(k + 1);
        // A heading is kept with what follows it (break-after: avoid): look at the block after it.
        if (n && /^H[23]$/.test(n.tag)) { const m = blocks.findIndex((e) => e.getClientRects()[0] && col(e.getClientRects()[0].left) === k + 1); const nx = blocks[m + 1]; if (nx) n = { tag: n.tag + '+' + nx.tagName, h: n.h + [...nx.getClientRects()].filter((q) => col(q.left) === k + 1).reduce((a, q) => a + q.height, 0) }; }
        let first = blocks.find((e) => e.getClientRects()[0] && col(e.getClientRects()[0].left) === k + 1);
        while (first && /^H[2-4]$/.test(first.tagName)) first = first.nextElementSibling ?? undefined;
        // Blocks that can neither shrink (no pictures) nor split (F4c-8): a code block, a text-only figure.
        const wide = !!first && /^(PRE|FIGURE)$/.test(first.tagName) && !first.querySelector('img, svg');
        out.push({ page: k + 1, pct: Math.round(pct * 100), next: n?.tag ?? '?', nextH: Math.round(((n?.h ?? 0) / vr.height) * 100), wide });
      }
      return { pages: fill.length, low: out };
    });
    report.push(`${slug}: ${r.pages} pages, under 50%: ${JSON.stringify(r.low)}`);
    // Author 2026-12-08: pictures shrink into what is left of a page, so no page is under half full. Exceptions left
    // (finding F4e-F7, awaiting the author): a block without pictures, which cannot shrink and may not split (F4c-8).
    for (const l of r.low) expect(l.wide, `${slug} page ${l.page}: ${l.pct}% before ${l.next}`).toBe(true);
  }
  console.log('F4e-3\n' + report.join('\n'));
});

test('F4e-8/10 · «Elenco» and the colophon text view use the full container width', async ({ page }) => {
  for (const w of [1280, 390]) {
    await go(page, '/leggi/', w, 900);
    await page.locator('[data-l3d-mode]').click();
    const l = await page.evaluate(() => { const c = document.querySelector('.l3d-list')!, p = c.parentElement!, cs = getComputedStyle(p); return [c.getBoundingClientRect().width, p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)]; });
    expect(Math.abs(l[0] - l[1]), `elenco ${w}`).toBeLessThan(1);
    await page.addInitScript(() => { try { localStorage.setItem('colophon-view', 'text'); } catch { /* none */ } });
    await page.goto('/colophon/', { waitUntil: 'networkidle' });
    const c = await page.evaluate(() => { const c = document.querySelector('.colophon')!, p = c.parentElement!, cs = getComputedStyle(p); return [c.getBoundingClientRect().width, p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), document.documentElement.scrollWidth - innerWidth]; });
    expect(Math.abs(c[0] - c[1]), `colophon ${w}`).toBeLessThan(1);
    expect(c[2]).toBe(0);
  }
});

// F4e-6: the view pad moves with a drag, closed and open, stays in the stage, and a drag is not a press.
for (const [path, stageSel] of [['/leggi/', '.l3d-stage'], ['/esplora/', '.x3d-stage:not(.l3d-stage)'], ['/', '[data-scene] .x3d-stage']] as const) {
  test(`F4e-6 · the view pad is dragged, closed and open · ${path}`, async ({ page }) => {
    await go(page, path, 1280, 800);
    const pad = page.locator(`${stageSel} .x3d-pad`);
    await expect(pad).toBeVisible();
    const box = async () => (await pad.boundingBox())!;
    const st = (await page.locator(stageSel).boundingBox())!;
    const cam = () => page.locator(stageSel).evaluate((s: HTMLElement) => s.dataset.pan);
    const pan0 = await cam();
    // Closed: drag the circle.
    const b0 = await box();
    await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2);
    await page.mouse.down();
    await page.mouse.move(b0.x - 200, b0.y - 150, { steps: 8 });
    await page.mouse.up();
    const b1 = await box();
    expect(b0.x - b1.x).toBeGreaterThan(150);
    expect(b0.y - b1.y).toBeGreaterThan(100);
    await expect(pad).toHaveClass(/closed/); // the drag did not open it
    // A plain click still opens it.
    await page.locator(`${stageSel} .x3d-pad-toggle`).click();
    await expect(pad).not.toHaveClass(/closed/);
    await page.waitForTimeout(150); // the open pad settles (ResizeObserver) before it is measured
    const bo = await box();
    // Open: drag from a button; the button does not act, the camera does not move.
    const up = page.locator(`${stageSel} .x3d-pad [data-cam="up"]`);
    const u = (await up.boundingBox())!;
    await page.mouse.move(u.x + u.width / 2, u.y + u.height / 2);
    await page.mouse.down();
    await page.mouse.move(u.x + 140, u.y + 90, { steps: 8 });
    await page.mouse.up();
    const b2 = await box();
    expect(b2.x - bo.x).toBeGreaterThan(80);
    expect(await cam()).toBe(pan0);
    // Far out: kept in the stage.
    await page.mouse.move(b2.x + 10, b2.y + 10);
    await page.mouse.down();
    await page.mouse.move(st.x + st.width + 400, st.y + st.height + 400, { steps: 6 });
    await page.mouse.up();
    const b3 = await box();
    expect(b3.x + b3.width).toBeLessThanOrEqual(st.x + st.width + 0.5);
    expect(b3.y + b3.height).toBeLessThanOrEqual(st.y + st.height + 0.5);
    // Keyboard: Alt+arrow on a pad button moves it.
    await up.focus();
    await page.keyboard.press('Alt+ArrowLeft');
    expect((await box()).x).toBeCloseTo(b3.x - 16, 0);
    // A plain click on a pad button still acts.
    await up.click();
    expect(await cam()).not.toBe(pan0);
    // The moved position is remembered.
    const b4 = await box();
    await page.reload({ waitUntil: 'networkidle' });
    const b5 = await box();
    expect(Math.abs(b5.x + b5.width - (b4.x + b4.width))).toBeLessThan(60); // closed after reload: same corner region
  });
}

test('F4e-7 · the sliders panel is dragged also when closed; a click still opens it', async ({ page }) => {
  await go(page, '/esplora/', 1280, 800);
  const lev = page.locator('.x3d-levers'), fold = page.locator('[data-act="levers"]');
  await expect(lev).toHaveClass(/closed/); // F4f-3: closed at start
  const b0 = (await lev.boundingBox())!;
  await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2);
  await page.mouse.down();
  await page.mouse.move(b0.x + 300, b0.y + 200, { steps: 8 });
  await page.mouse.up();
  const b1 = (await lev.boundingBox())!;
  expect(b1.x - b0.x).toBeGreaterThan(250);
  expect(b1.y - b0.y).toBeGreaterThan(150);
  await expect(lev).toHaveClass(/closed/);
  await fold.click();
  await expect(lev).not.toHaveClass(/closed/);
  // Open: by its fold button too.
  const f = (await fold.boundingBox())!;
  await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2);
  await page.mouse.down();
  await page.mouse.move(f.x - 120, f.y - 60, { steps: 8 });
  await page.mouse.up();
  const b2 = (await lev.boundingBox())!;
  expect(b1.x - b2.x).toBeGreaterThan(80);
  await expect(lev).not.toHaveClass(/closed/);
});

test('F4e-9 · the Esplora legend is a list on the left of the scene', async ({ page }) => {
  await go(page, '/esplora/', 1280, 800);
  const r = await page.evaluate(() => {
    const l = document.querySelector('.x3d-legend')!, s = document.querySelector('.x3d-stage')!.getBoundingClientRect(), b = l.getBoundingClientRect();
    return { tag: l.tagName, items: l.querySelectorAll('li').length, left: b.left - s.left, right: s.right - b.right };
  });
  expect(r.tag).toBe('UL');
  expect(r.items).toBeGreaterThanOrEqual(4);
  expect(r.left).toBeLessThan(20);
  expect(r.right).toBeGreaterThan(r.left);
});

// F4e-17/18 (author 2026-12-08): every figure with pictures has a magnifier; the modal zooms with − / +, closes with
// Esc and gives focus back; it offers no download and no link to the file (F4a-7: no copy blocking either).
test('F4e-17/18 · figure magnifier and full-page zoom modal', async ({ page }) => {
  for (const [slug, w] of [['riemann-e-le-macchine', 1280], ['un-giro-completo', 390], ['il-bottone-dellascensore', 1280]] as const) {
    await go(page, `/p/${slug}/`, w, 900);
    const c = await page.evaluate(() => {
      const flow = document.querySelector('.reader-flow')!;
      const pics = [...flow.querySelectorAll('figure, p, .fz-wrap')].filter((e) => e.tagName === 'FIGURE' ? !!e.querySelector('img, svg') : e.children.length <= 2 && !!e.querySelector(':scope > img'));
      return { pics: pics.length, withBtn: pics.filter((e) => e.querySelector(':scope > .fz-open')).length };
    });
    expect(c.pics, slug).toBeGreaterThan(0);
    expect(c.withBtn, slug).toBe(c.pics);
    const btn = page.locator('.fz-open').first();
    await btn.evaluate((e) => (e as HTMLElement).click());
    const dlg = page.locator('dialog.fz');
    await expect(dlg).toBeVisible();
    await expect(page.locator('.fz-pct')).toHaveText('100%');
    await expect(page.locator('[data-fz="-"]')).toBeDisabled();
    const s0 = await page.locator('.fz-stage').evaluate((e) => e.getBoundingClientRect().width);
    await page.click('[data-fz="+"]');
    await page.keyboard.press('+');
    await expect(page.locator('.fz-pct')).toHaveText('200%');
    const s1 = await page.locator('.fz-stage').evaluate((e) => e.getBoundingClientRect().width);
    expect(s1 / s0).toBeCloseTo(2, 1);
    const links = await dlg.evaluate((d) => [...d.querySelectorAll('a')].map((a) => a.getAttribute('rel') ?? '') );
    expect(links).toEqual(['license']); // only the licence: no download, no link to the original file
    expect(await dlg.evaluate((d) => !!d.querySelector('[download]'))).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.className ?? '')).toContain('fz-open');
  }
});
