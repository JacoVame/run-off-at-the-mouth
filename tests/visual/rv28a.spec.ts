import { test, expect, type Page } from '@playwright/test';
import { gateWheel, wheelGesture } from './wheel';

// RV28A (docs/spec/RV28A-shared-gestures-home.md) on the built site: the wheel reads every paged panel through
// (RV28A-1..5), pan steps tween like rotation (RV28A-10), the volume knob (RV28A-8).

async function go(page: Page, path: string, o: { w?: number; h?: number; motion?: 'on' | 'off' } = {}) {
  await page.setViewportSize({ width: o.w ?? 1280, height: o.h ?? 900 });
  await gateWheel(page);
  await page.addInitScript((m) => { try { localStorage.setItem('motion', m); localStorage.setItem('theme', 'neon-viola'); } catch {} }, o.motion ?? 'off');
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}
/** One trackpad-like gesture: `n` wheel events 16 ms apart, decaying (inertia), then the quiet that ends it (wheel.ts). */
const gesture = (page: Page, dy: number, n = 12, timed = true) =>
  wheelGesture(page, Array.from({ length: n }, (_, i): [number, number] => [0, dy * (1 - i / (n + 4))]), { timed });

test('RV28A-1/4/5 · essay reader: page by page with the wheel, through every section and back; Ctrl+wheel turns nothing', async ({ page }) => {
  test.setTimeout(120_000);
  await go(page, '/p/il-terzo-mondo/');
  const st = () => page.evaluate(() => {
    const v = document.querySelector<HTMLElement>('[data-reader-view]')!, f = document.querySelector<HTMLElement>('[data-reader-flow]')!;
    const step = f.clientWidth + parseFloat(getComputedStyle(f).columnGap);
    return { page: Math.round(v.scrollLeft / step), pages: Math.round(f.scrollWidth / step) };
  });
  const b = (await page.locator('[data-reader-view]').boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  const { pages } = await st();
  expect(pages).toBeGreaterThan(3);
  await page.keyboard.down('Control'); await gesture(page, 80, 4, false); await page.keyboard.up('Control');
  expect((await st()).page).toBe(0);
  for (let i = 1; i < pages; i++) { await gesture(page, 80); expect((await st()).page, `forward ${i}`).toBe(i); }
  await gesture(page, 80);
  expect((await st()).page).toBe(pages - 1);
  for (let i = pages - 2; i >= 0; i--) { await gesture(page, -80); expect((await st()).page, `back ${i}`).toBe(i); }
  // A long burst (30 events in about 450 ms) is still one gesture: one page.
  await gesture(page, 60, 30);
  expect((await st()).page).toBe(1);
});

test('RV28A-2 · colophon panel: pages, then the next layer on its first page; back, the previous layer on its last page', async ({ page }) => {
  await go(page, '/colophon/');
  await expect(page.locator('[data-c3d]')).toHaveAttribute('data-ready', 'true');
  const order = await page.locator('.c3d-layer').evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.layer!));
  await page.locator(`.c3d-layer[data-layer="${order[0]}"]`).click();
  const leaf = page.locator('#c3d-panel [data-page]');
  const st = async () => ({ sel: await page.locator('[data-c3d]').getAttribute('data-sel'), page: Number(await leaf.getAttribute('data-page')), pages: Number(await leaf.getAttribute('data-pages')) });
  const b = (await page.locator('#c3d-panel').boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  const seen: string[] = [];
  for (let k = 0; k < 60; k++) {
    const s = await st();
    seen.push(`${s.sel}:${s.page}`);
    if (s.sel === order[order.length - 1] && s.page === s.pages - 1) break;
    await gesture(page, 80);
    const t = await st();
    if (t.sel === s.sel) expect(t.page, `after ${s.sel}:${s.page}`).toBe(s.page + 1);
    else { expect(s.page).toBe(s.pages - 1); expect(order.indexOf(t.sel!)).toBe(order.indexOf(s.sel!) + 1); expect(t.page).toBe(0); }
  }
  expect(seen.at(-1)!.startsWith(order[order.length - 1] + ':')).toBe(true);
  // Back one layer: it opens on its last page.
  for (let k = 0; k < 10 && (await st()).page > 0; k++) await gesture(page, -80);
  await gesture(page, -80);
  const t = await st();
  expect(t.sel).toBe(order[order.length - 2]);
  expect(t.page).toBe(t.pages - 1);
});

test('RV28A-3 · Esplora panels: the pane scrolls first, then the next pane; no wrap', async ({ page }) => {
  test.setTimeout(90_000);
  await go(page, '/esplora/');
  await page.waitForSelector('[data-x3d][data-ready]');
  // Author 2026-12-28 (Esplora phase): no «Pannelli» button; a cube opens the panels.
  await page.locator('.x-key').first().focus();
  await page.keyboard.press('Enter');
  await page.locator('.x3d-panels').waitFor({ state: 'visible' });
  const label = page.locator('.x3d-pnav-label');
  const n = async () => Number(/(\d+)\/(\d+)/.exec((await label.textContent())!)![1]);
  const total = Number(/(\d+)\/(\d+)/.exec((await label.textContent())!)![2]);
  const leaf = page.locator('.x3d-leaf');
  const b = (await leaf.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  for (let k = 1; k < total; ) {
    const before = await n();
    const top0 = await leaf.evaluate((e) => e.scrollTop);
    await gesture(page, 80);
    const after = await n(), top1 = await leaf.evaluate((e) => e.scrollTop);
    if (after === before) expect(top1, 'a gesture that does not turn scrolls the pane').toBeGreaterThan(top0);
    else { expect(after).toBe(before + 1); k++; }
  }
  for (let k = 0; k < 30; k++) await gesture(page, 80, 3);
  expect(await n()).toBe(total);
  for (let k = 0; k < 60 && (await n()) > 1; k++) await gesture(page, -80);
  expect(await n()).toBe(1);
  for (let k = 0; k < 3; k++) await gesture(page, -80);
  expect(await n()).toBe(1);
});

for (const path of ['/', '/esplora/', '/leggi/', '/chi/']) {
  test(`RV28A-10 · pan steps tween like rotation; one frame with Movimento off · ${path}`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const motion of ['on', 'off'] as const) {
      await go(page, path, { motion });
      await page.waitForTimeout(1500);
      for (const cam of ['right', 'up', 'rot+']) {
        const frames = await page.evaluate((cam) => new Promise<number | string>((res) => {
          const pad = [...document.querySelectorAll<HTMLElement>('.x3d-pad')].find((e) => e.getClientRects().length);
          if (!pad) return res('no pad');
          if (pad.classList.contains('closed')) pad.querySelector<HTMLElement>('.x3d-pad-toggle')!.click();
          let host = pad.parentElement!;
          while (!host.querySelector('svg:not(.x3d-pad svg) path')) host = host.parentElement!;
          const svg = [...host.querySelectorAll('svg')].find((s) => !pad.contains(s) && s.querySelector('path'))!;
          // Every character: on Leggi a pan changes only the few digits of one transform, and one in seven missed frames.
          const read = () => { let h = 0; const s = svg.innerHTML; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
          setTimeout(() => {
            const seen = new Set([read()]);
            let f = 0;
            pad.querySelector<HTMLElement>(`[data-cam="${cam}"]`)!.click();
            const tick = () => { seen.add(read()); if (++f < 90) requestAnimationFrame(tick); else res(seen.size - 1); };
            requestAnimationFrame(tick);
          }, 1300);
        }), cam);
        if (motion === 'on') expect(frames, `${cam} with motion`).toBeGreaterThanOrEqual(30);
        else expect(frames, `${cam} without motion`).toBeLessThanOrEqual(2);
      }
    }
  });
}

test('RV28A-8 · volume knob: keys, PageUp/PageDown, Home/End, wheel and drag; volume = knob × track; kept after reload', async ({ page }) => {
  await go(page, '/p/lo-stesso-fiume/');
  const k = page.locator('[data-audio-vol]');
  await expect(k).toBeVisible();
  await expect(k).toHaveAttribute('role', 'slider');
  await expect(k).toHaveAttribute('aria-valuenow', '100');
  await k.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  await expect(k).toHaveAttribute('aria-valuenow', '80');
  await page.keyboard.press('PageDown');
  await expect(k).toHaveAttribute('aria-valuenow', '60');
  await page.keyboard.press('ArrowUp');
  await expect(k).toHaveAttribute('aria-valuenow', '65');
  await page.keyboard.press('Home');
  await expect(k).toHaveAttribute('aria-valuenow', '0');
  await page.keyboard.press('End');
  await expect(k).toHaveAttribute('aria-valuenow', '100');
  const b = (await k.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 100); await page.waitForTimeout(50);
  await expect(k).toHaveAttribute('aria-valuenow', '95');
  expect(await page.evaluate(() => scrollY)).toBe(y0);
  await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 30, { steps: 5 }); await page.mouse.up();
  await expect(k).toHaveAttribute('aria-valuenow', '70');
  // The playback volume: the knob times the track's normalised volume (FA-7). The audio element is not in the DOM:
  // record what is written to `volume` (the probe writes 0.5 first, then the player its own value).
  const want = await page.evaluate(() => JSON.parse(document.querySelector<HTMLElement>('.audio-ctl')!.dataset.audioPlaylist!)[0].v * 0.7);
  await page.route('**/audio/**', (r) => r.abort());
  await page.addInitScript(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'volume', { configurable: true, get() { return d.get!.call(this); }, set(v: number) { (window as unknown as { __vol: number }).__vol = v; d.set!.call(this, v); } });
  });
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('[data-audio-vol]')).toHaveAttribute('aria-valuenow', '70');
  await page.locator('[data-audio-play]').click();
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as unknown as { __vol: number }).__vol)).toBeCloseTo(want, 3);
});

for (const w of [390, 768, 1280, 1600]) {
  test(`RV28A-12/13 · Home: explicit legend with the cubes' colours; choosing a cube and resetting move nothing below · ${w}`, async ({ page }) => {
    await go(page, '/', { w });
    const top = () => page.evaluate(() => document.querySelector('[data-feature]')!.getBoundingClientRect().top);
    const t0 = await top();
    await page.evaluate(() => document.querySelector<HTMLButtonElement>('.h-keys button')!.click());
    await expect(page.locator('[data-art-text]')).toBeVisible();
    await expect(page.locator('[data-art-text]')).toContainText('Altezza della colonna: minuti di lettura');
    await expect(page.locator('[data-art-text]')).toContainText('In cima, il livello:');
    await expect(page.locator('[data-art-text]')).toContainText('Lato sinistro, la rubrica:');
    expect(await top()).toBe(t0);
    await page.click('[data-scene-reset]');
    await expect(page.locator('[data-scene-reset]')).toBeHidden();
    expect(await top()).toBe(t0);
    // The hidden reset button is out of the Tab order (visibility: hidden).
    expect(await page.locator('[data-scene-reset]').evaluate((b) => getComputedStyle(b).visibility)).toBe('hidden');
  });
}

test('RV28A · a drag released outside the scene does not swallow the next cube click (finding EX-F2)', async ({ page }) => {
  await go(page, '/');
  const stage = (await page.locator('.x3d-stage').boundingBox())!;
  const legend = (await page.locator('[data-scene-legend]').boundingBox())!;
  await page.mouse.move(stage.x + stage.width * 0.2, stage.y + stage.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width * 0.3, stage.y + stage.height * 0.85, { steps: 4 });
  await page.mouse.move(legend.x + legend.width / 2, legend.y + legend.height / 2, { steps: 6 }); // out of the SVG
  await page.mouse.up();
  await page.waitForTimeout(100);
  const at = await page.evaluate(() => { const g = document.querySelector<SVGGElement>('.x-cubes .x-cube')!; const r = document.querySelector('.x3d-stage')!.getBoundingClientRect(); return { x: r.left + Number(g.dataset.sx), y: r.top + Number(g.dataset.sy), n: g.dataset.n }; });
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-view', 'article');
});

test('RV28A-6 · no text selection on scenes and panels; essays and code still select (author: option «solo scene e pannelli»)', async ({ page }) => {
  const dragSel = async (sel: string) => {
    const b = (await page.locator(sel).first().boundingBox())!;
    await page.evaluate(() => getSelection()!.removeAllRanges());
    await page.mouse.move(b.x + b.width * 0.3, b.y + Math.min(40, b.height / 3));
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.7, b.y + Math.min(b.height - 10, 160), { steps: 8 });
    await page.mouse.up();
    return page.evaluate(() => getSelection()!.toString().trim().length);
  };
  const css = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).userSelect);
  await go(page, '/esplora/');
  await page.waitForSelector('[data-x3d][data-ready]');
  // Author 2026-12-28 (Esplora phase): no «Pannelli» button; a cube opens the panels.
  await page.locator('.x-key').first().focus();
  await page.keyboard.press('Enter');
  await page.locator('.x3d-panels').waitFor({ state: 'visible' });
  expect(await dragSel('.x3d-leaf')).toBe(0);
  await go(page, '/colophon/');
  await expect(page.locator('[data-c3d]')).toHaveAttribute('data-ready', 'true');
  await page.locator('.c3d-layer').nth(2).click();
  expect(await dragSel('#c3d-panel')).toBe(0);
  expect(await css('.c3d-layers')).toBe('none');
  await go(page, '/leggi/');
  expect(await css('.l3d-stage')).toBe('none');
  await go(page, '/chi/');
  expect(await css('.cx-stage')).toBe('none');
  expect(await css('.cx-card')).toBe('none');
  await go(page, '/');
  expect(await css('.x3d-stage')).toBe('none');
  // Essays keep selection, code blocks too.
  await go(page, '/p/il-test-che-puo-fallire/');
  expect(await dragSel('.reader-flow .prose p')).toBeGreaterThan(0);
  expect(await css('.prose pre')).not.toBe('none');
  expect(await css('.prose p')).not.toBe('none');
});

test('RV28A-11 · a drag during a pan-step tween moves the picture 1:1 (review on PR 59)', async ({ page }) => {
  await go(page, '/', { motion: 'on' });
  await page.waitForTimeout(1500);
  const stage = (await page.locator('.x3d-stage').boundingBox())!;
  const sx = () => page.evaluate(() => new Promise<number>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(Number(document.querySelector<SVGGElement>('.x-cubes .x-cube')!.dataset.sx))))));
  await page.evaluate(() => { const pad = document.querySelector('.x3d-pad')!; if (pad.classList.contains('closed')) pad.querySelector<HTMLElement>('.x3d-pad-toggle')!.click(); });
  await page.waitForTimeout(300);
  const x0 = stage.x + stage.width * 0.25, y0 = stage.y + stage.height * 0.85;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x0 + 10, y0, { steps: 2 }); // past the drag threshold
  await page.evaluate(() => document.querySelector<HTMLElement>('.x3d-pad [data-cam="right"]')!.click());
  await page.waitForTimeout(250); // mid-tween
  const a = await sx();
  const b0 = await sx(); // the tween's own motion over the same two frames
  await page.mouse.move(x0 + 50, y0);
  const b = await sx();
  await page.mouse.up();
  const tweenStep = b0 - a;
  expect(b - b0 - tweenStep).toBeGreaterThan(34);
  expect(b - b0 - tweenStep).toBeLessThan(46);
});
