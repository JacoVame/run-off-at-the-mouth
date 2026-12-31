import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page, type Browser } from '@playwright/test';
import { gateWheel, wheelGesture } from './wheel';

// Paged reader on the built site (spec F4c-c): F4c-5, 6, 7, 8, 9, 22, 23; follow-up F4c-25, 26.
const ARTICLE = '/p/lo-stesso-fiume/';
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, path = ARTICLE, opts: { theme?: string; motion?: 'on' | 'off'; w?: number; h?: number } = {}) {
  await page.setViewportSize({ width: opts.w ?? 1280, height: opts.h ?? 800 });
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [opts.theme ?? 'neon-viola', opts.motion ?? 'off']);
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250); // layout after fonts
}
const state = (page: Page) => page.evaluate(() => {
  const v = document.querySelector<HTMLElement>('[data-reader-view]')!;
  const f = document.querySelector<HTMLElement>('[data-reader-flow]')!;
  const step = f.clientWidth + parseFloat(getComputedStyle(f).columnGap);
  return { page: Math.round(v.scrollLeft / step), status: document.querySelector('.st-long')?.textContent ?? '' };
});
const section = (s: string) => Number(/Sezione (\d+)/.exec(s)?.[1]);

function lum(r: number, g: number, b: number) {
  const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a[0], a[1], a[2]), lum(b[0], b[1], b[2])].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const theme of THEMES) for (const [w, h] of [[1280, 800], [390, 844]]) {
  test(`F4c-5/25 · hexagon background covers the page, fades 80%→20%; body text ≥ 4.5:1 at sampled points · ${theme} · ${w}`, async ({ page }) => {
    await open(page, ARTICLE, { theme, w, h });
    const bg = await page.locator('.reader-bg').evaluate((el) => {
      const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      return { d: s.display, mask: s.maskImage || (s as any).webkitMaskImage, polys: el.querySelectorAll('polygon, path').length,
        cover: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight };
    });
    expect(bg.d).toBe('block');
    expect(bg.polys).toBeGreaterThan(10);
    // F4c-25: whole viewport, vertical fade from 80% to 20% of the base intensity (never zero).
    expect(bg.cover).toBe(true);
    const stops = /linear-gradient\((.*)\)/.exec(bg.mask)?.[1] ?? '';
    // Alpha from either serialisation: rgba(0, 0, 0, 0.8) or rgb(0 0 0 / 0.8).
    const alphas = [...stops.matchAll(/rgba?\([^)]*?[,/]\s*([\d.]+%?)\s*\)/g)].map((m) => (m[1].endsWith('%') ? parseFloat(m[1]) / 100 : Number(m[1])));
    console.log(`F4c-25 ${theme} ${w}: mask ${bg.mask}`);
    expect(alphas).toEqual([0.8, 0.2]);
    // Hide the glyphs, keep the boxes: sample the background under every visible text box, on the page
    // (two pages) and in the title column that sits over the hexagons (title, meta, section rail).
    const sample = async () => {
      const boxes = await page.evaluate(() => {
        const view = document.querySelector('[data-reader-view]')!.getBoundingClientRect();
        const inView = (r: DOMRect) => r.left >= view.left - 1 && r.right <= view.right + 1 && r.top >= view.top && r.bottom <= view.bottom;
        const rgb = (e: Element) => getComputedStyle(e).color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
        const flow = [...document.querySelectorAll<HTMLElement>('[data-reader-flow] :is(p, li, h2, h3, blockquote)')].filter((e) => inView(e.getBoundingClientRect()));
        const side = [...document.querySelectorAll<HTMLElement>('.post-head :is(.series-label a, h1, .meta time, .meta .badge), .reader-rail a')];
        return [...flow, ...side].map((e) => ({ r: e.getBoundingClientRect(), fg: rgb(e) })).filter((b) => b.r.width > 0 && b.r.height > 0)
          .map((b) => ({ box: [b.r.left, b.r.top, b.r.width, b.r.height], fg: b.fg }));
      });
      const css = await page.addStyleTag({ content: '[data-reader-flow] *, .post-head *, .reader-rail * { color: transparent !important; text-shadow: none !important; border-color: transparent !important; }' });
      const png = (await page.screenshot()).toString('base64');
      await css.evaluate((el) => el.remove());
      return page.evaluate(async ([data, boxes]) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
        const out: { fg: number[]; px: number[] }[] = [];
        for (const { box: [x, y, w, h], fg } of boxes as { box: number[]; fg: number[] }[]) for (const fx of [0.1, 0.5, 0.9]) for (const fy of [0.2, 0.5, 0.8]) {
          const d = g.getImageData(Math.round(x + w * fx), Math.round(y + h * fy), 1, 1).data; out.push({ fg, px: [d[0], d[1], d[2]] });
        }
        return out;
      }, [png, boxes] as const);
    };
    const pts = await sample();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    pts.push(...(await sample()));
    expect(pts.length).toBeGreaterThan(40);
    const worst = Math.min(...pts.map((p) => ratio(p.fg, p.px)));
    const w0 = pts.find((p) => ratio(p.fg, p.px) === worst)!;
    console.log(`F4c-5 ${theme} ${w}: worst fg ${w0.fg} on ${w0.px}`);
    console.log(`F4c-5 ${theme} ${w}: ${pts.length} points, min contrast ${worst.toFixed(2)}`);
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
}

test('F4c-6 · no scrollbar; one gesture = one turn; vertical and horizontal = page (RV28A-1); keyboard', async ({ page }) => {
  await gateWheel(page);
  await open(page);
  expect(await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth])).toEqual([0, 0]);
  const v = page.locator('[data-reader-view]');
  const box = (await v.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  // A trackpad gesture with inertia: 20 horizontal wheel events 16 ms apart = one page.
  let s0 = await state(page);
  await wheelGesture(page, Array.from({ length: 20 }, (_, i): [number, number] => [40 - i, 0]));
  let s1 = await state(page);
  expect(s1.page - s0.page).toBe(1);
  // Vertical gesture = next page, exactly one (RV28A-1, author 2026-12-28: «prima pagina e poi sezione»; until then
  // a vertical gesture jumped to the next section).
  s0 = s1;
  await wheelGesture(page, Array.from({ length: 20 }, (_, i): [number, number] => [0, 60 - i * 2]));
  s1 = await state(page);
  expect(s1.page - s0.page).toBe(1);
  // Keyboard equivalents.
  await page.locator('body').click({ position: { x: 5, y: 790 } }).catch(() => {});
  s0 = await state(page); await page.keyboard.press('ArrowRight'); s1 = await state(page);
  expect(s1.page - s0.page).toBe(1);
  s0 = s1; await page.keyboard.press('ArrowLeft'); s1 = await state(page);
  expect(s1.page - s0.page).toBe(-1);
  s0 = s1; await page.keyboard.press('ArrowDown'); s1 = await state(page);
  expect(section(s1.status) - section(s0.status)).toBe(1);
  await page.keyboard.press('Home'); expect((await state(page)).page).toBe(0);
  // Touch: a swipe left turns one page; a swipe from the screen edge (< 24 px) is left to the browser.
  const swipe = (x0: number, x1: number, y: number) => page.evaluate(([x0, x1, y]) => {
    const v = document.querySelector('[data-reader-view]')!;
    const t = (x: number) => new Touch({ identifier: 1, target: v, clientX: x, clientY: y });
    v.dispatchEvent(new TouchEvent('touchstart', { touches: [t(x0)], changedTouches: [t(x0)], bubbles: true }));
    v.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(x1)], bubbles: true }));
  }, [x0, x1, y]);
  const y = box.y + box.height / 2;
  s0 = await state(page); await swipe(box.x + box.width - 60, box.x + 60, y); s1 = await state(page);
  expect(s1.page - s0.page).toBe(1);
  s0 = s1; await swipe(1270, 1100, y); s1 = await state(page);
  expect(s1.page).toBe(s0.page);
});

async function continuous(page: Page) {
  return page.evaluate(() => ({
    bar: getComputedStyle(document.querySelector('[data-reader-bar]')!).display,
    scroll: document.documentElement.scrollHeight - innerHeight,
    over: document.documentElement.scrollWidth - innerWidth,
  }));
}
test('F4c-7 · continuous without JS, at 320 CSS px and at 200% zoom', async ({ browser }) => {
  const cases: [string, Parameters<Browser['newContext']>[0]][] = [
    ['no JS', { javaScriptEnabled: false, viewport: { width: 1280, height: 800 } }],
    ['320 px', { viewport: { width: 320, height: 640 } }],
    ['200% zoom', { viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 }],
  ];
  for (const [name, opts] of cases) {
    const ctx = await browser.newContext({ ...opts, baseURL: 'http://localhost:4329' });
    const page = await ctx.newPage();
    await page.goto(ARTICLE, { waitUntil: 'networkidle' });
    const c = await continuous(page);
    expect(c.bar, name).toBe('none');
    expect(c.scroll, name).toBeGreaterThan(1000); // the article scrolls as one column
    expect(c.over, name).toBeLessThanOrEqual(0);
    await ctx.close();
  }
});
test('F4c-7 · reduced motion: pages stay, turns are instant', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, baseURL: 'http://localhost:4329' });
  const page = await ctx.newPage();
  await page.goto(ARTICLE, { waitUntil: 'networkidle' });
  expect((await continuous(page)).bar).toBe('flex');
  const s0 = await state(page);
  await page.click('[data-go="page-next"]');
  const r = await page.evaluate(() => ({ turning: document.documentElement.hasAttribute('data-turn'), anims: document.getAnimations().filter((a) => (a.effect as KeyframeEffect).pseudoElement).length }));
  expect(r).toEqual({ turning: false, anims: 0 });
  expect((await state(page)).page).toBe(s0.page + 1);
  await ctx.close();
});

for (const slug of ['riemann-e-le-macchine', 'il-vuoto-ha-un-brutto-carattere', 'lo-stesso-fiume']) {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    test(`F4c-8 · no figure, table or code block split across pages · ${slug} · ${w}`, async ({ page }) => {
      await open(page, `/p/${slug}/`, { w, h });
      const bad = await page.evaluate(() => {
        const f = document.querySelector<HTMLElement>('[data-reader-flow]')!;
        const step = f.clientWidth + parseFloat(getComputedStyle(f).columnGap);
        const x0 = f.getBoundingClientRect().left;
        const pg = (x: number) => Math.floor((x - x0 + 2) / step);
        const els = [...f.querySelectorAll<HTMLElement>('figure, pre, table, .e-plot, .e-tablewrap, .katex-display, .prose img')];
        return { n: els.length, bad: els.filter((e) => { const rs = [...e.getClientRects()]; return rs.length > 1 || (rs[0] && pg(rs[0].left) !== pg(rs[0].right - 3)); }).map((e) => e.tagName + '.' + e.className) };
      });
      expect(bad.n).toBeGreaterThan(0);
      expect(bad.bad).toEqual([]);
    });
  }
}

test('F4c-9 · title cube rotates with a running edge; stops with Movimento and with reduced motion', async ({ page, browser }) => {
  await open(page, ARTICLE, { motion: 'on' });
  const running = () => page.evaluate(() => document.querySelector('.tc')!.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').map((a) => (a as CSSAnimation).animationName));
  const names = await running();
  expect(names).toEqual(expect.arrayContaining(['tc-tumble', 'tc-current', 'tc-jitter']));
  await page.evaluate(() => { const m = document.querySelector<HTMLButtonElement>('.motion-switch')!; m.click(); });
  await page.waitForTimeout(50);
  expect(await running()).toEqual([]);
  const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL: 'http://localhost:4329' });
  const p2 = await ctx.newPage();
  await p2.goto(ARTICLE, { waitUntil: 'networkidle' });
  expect(await p2.evaluate(() => document.querySelector('.tc')!.getAnimations({ subtree: true }).length)).toBe(0);
  await ctx.close();
});

test('F4c-9 · the tumbling title cube is never clipped by its scrolling column (full cycle, desktop and phone)', async ({ page }) => {
  for (const w of [1280, 390]) {
    await open(page, '/p/riemann-e-le-macchine/', { motion: 'on', w, h: w > 500 ? 800 : 844 });
    const r = await page.evaluate(() => {
      const tc = document.querySelector('.tc')!;
      let clip: Element | null = tc.parentElement;
      while (clip && getComputedStyle(clip).overflow === 'visible') clip = clip.parentElement;
      const cb = clip!.getBoundingClientRect();
      const tumble = tc.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'tc-tumble');
      tumble.forEach((a) => a.pause());
      const dur = Number(tumble[0].effect!.getComputedTiming().duration);
      let worst = 0;
      for (let t = 0; t < dur; t += dur / 240) {
        tumble.forEach((a) => (a.currentTime = t));
        for (const f of tc.querySelectorAll('i')) { const b = f.getBoundingClientRect(); worst = Math.max(worst, cb.top - b.top, cb.left - b.left, b.right - cb.right); }
      }
      return { worst, clip: clip!.tagName + '.' + clip!.className };
    });
    console.log(`F4c-9 title cube overhang beyond ${r.clip} at ${w}px:`, r.worst.toFixed(2));
    expect(r.worst, `${w}px`).toBeLessThanOrEqual(0.5);
  }
});

test('F4c-22 · reading header is one row from 320 to 1600 px; options menu below 60rem', async ({ page }) => {
  const heights = new Set<number>();
  const byWidth: string[] = [];
  for (let w = 320; w <= 1600; w += 80) {
    await open(page, ARTICLE, { w, h: 800 });
    const r = await page.evaluate(() => {
      const bar = document.querySelector('.bar')!;
      const kids = [...bar.children].map((k) => k.getBoundingClientRect()).filter((b) => b.width > 0);
      const tops = kids.map((b) => Math.round(b.top + b.height / 2));
      return { h: Math.round(bar.getBoundingClientRect().height), spread: Math.max(...tops) - Math.min(...tops),
        toggle: getComputedStyle(document.querySelector('.opts-toggle')!).display, opts: getComputedStyle(document.querySelector('.opts')!).display };
    });
    expect(r.spread, `${w}px: items on one row`).toBeLessThanOrEqual(4);
    heights.add(r.h);
    byWidth.push(`${w}:${r.h}`);
    if (w <= 960) { // 60rem (47.5rem until 2026-12-07, 53rem until 2026-12-08, author decisions FA)
      expect(r.toggle, `${w}px`).not.toBe('none');
      expect(r.opts, `${w}px`).toBe('none');
      await page.locator('.opts-toggle').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('.opts')).toBeVisible();
      await expect(page.locator('.opts-toggle')).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(page.locator('.opts')).toBeHidden();
      await page.locator('.opts-toggle').click();
      await expect(page.locator('.opts')).toBeVisible();
      await page.locator('.opts-toggle').click();
      await expect(page.locator('.opts')).toBeHidden();
    } else {
      expect(r.toggle, `${w}px`).toBe('none');
    }
  }
  console.log('F4c-22 header heights:', [...heights].join(', '), 'by width:', byWidth.join(' '));
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1); // constant header height
});

const curlAnim = `document.getAnimations().find((a) => a.effect.target?.classList?.contains('reader-curl'))`;
const curlState = (page: Page) => page.evaluate(() => {
  const o = document.querySelector<HTMLElement>('.reader-curl');
  return o ? { q: Number(o.dataset.q), fold: Number(o.dataset.fold), left: o.getBoundingClientRect().left, w: o.getBoundingClientRect().width } : null;
});

test('F4c-23/26 · page curl: 1.0–1.3 s, eased, shaded fold, no jump between frames', async ({ page }, info) => {
  await open(page, ARTICLE, { motion: 'on' });
  await page.click('[data-go="page-next"]');
  await page.waitForFunction(`!!(${curlAnim})`);
  const t = await page.evaluate(`(() => { const a = ${curlAnim}; a.pause(); const tm = a.effect.getTiming();
    const o = document.querySelector('.reader-curl');
    return { dur: Number(tm.duration), easing: tm.easing, back: !!o.querySelector('.rc-paper'), shade: o.querySelector('.rc-shade').getAttribute('fill'),
      clip: getComputedStyle(o.querySelector('.reader-leaf')).clipPath }; })()`) as { dur: number; easing: string; back: boolean; shade: string; clip: string };
  expect(t.dur).toBeGreaterThanOrEqual(1000);
  expect(t.dur).toBeLessThanOrEqual(1300);
  expect(t.easing).not.toBe('linear');
  expect(t.back).toBe(true); // the back of the page is drawn
  expect(t.shade).toContain('url(#rc-back)'); // cylinder shading across the fold
  expect(t.clip).toContain('polygon'); // the page is cut along the fold
  const qs: number[] = [];
  for (let k = 1; k <= 10; k++) {
    await page.evaluate(`(() => { const a = ${curlAnim}; a.currentTime = a.effect.getTiming().duration * ${k / 10}; })()`);
    await page.waitForTimeout(60);
    qs.push((await curlState(page))!.q);
    if (k === 3 || k === 5 || k === 7) await page.screenshot({ path: info.outputPath(`curl-${k * 10}.png`) });
  }
  console.log('F4c-26 curl progress at 10…100%:', qs.join(', '));
  for (let k = 1; k < qs.length; k++) expect(qs[k]).toBeGreaterThanOrEqual(qs[k - 1]);
  expect(Math.max(...qs.map((q, k) => q - (k ? qs[k - 1] : 0)))).toBeLessThan(0.35); // no abrupt jump
  await page.evaluate(`(() => { ${curlAnim}.play(); })()`);
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(1);
});

test('F4c-26 · drag: the fold follows the mouse; release before half returns, past half turns', async ({ page }) => {
  await open(page, ARTICLE, { motion: 'on' });
  const r = (await page.locator('[data-reader-view]').boundingBox())!;
  const y = r.y + r.height * 0.7, x0 = r.x + r.width - 12;
  // Short drag: 30% of the width, then release.
  await page.mouse.move(x0, y);
  await page.mouse.down();
  const seen: { d: number; fold: number; q: number }[] = [];
  for (const f of [0.1, 0.2, 0.3]) {
    await page.mouse.move(x0 - r.width * f, y, { steps: 3 });
    const s = (await curlState(page))!;
    seen.push({ d: f, fold: s.fold, q: s.q });
  }
  console.log('F4c-26 drag (fraction, fold x, q):', JSON.stringify(seen));
  for (const s of seen) expect(Math.abs(s.q - s.d)).toBeLessThan(0.03); // q = drag distance / page width
  expect(seen[0].fold).toBeGreaterThan(seen[1].fold); // the fold moves with the pointer
  expect(seen[1].fold).toBeGreaterThan(seen[2].fold);
  await page.waitForTimeout(160); // the pointer rests before release: no flick, the half-page rule decides
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(0);
  // Long drag: 70%, release: the page turns.
  await page.mouse.move(x0, y);
  await page.mouse.down();
  await page.mouse.move(x0 - r.width * 0.7, y, { steps: 6 });
  expect((await curlState(page))!.q).toBeGreaterThan(0.5);
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(1);
  // Back: drag rightwards from the left edge past half brings the previous page down.
  await page.mouse.move(r.x + 12, y);
  await page.mouse.down();
  await page.mouse.move(r.x + 12 + r.width * 0.6, y, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(0);
});

test('F4c-26 · touch drag curls under the finger; motion off turns at once', async ({ page }) => {
  await open(page, ARTICLE, { motion: 'on', w: 390, h: 844 });
  const r = (await page.locator('[data-reader-view]').boundingBox())!;
  const touch = (type: string, x: number, y: number) => page.evaluate(([type, x, y]) => {
    const v = document.querySelector('[data-reader-view]')!;
    const t = new Touch({ identifier: 1, target: v, clientX: x as number, clientY: y as number });
    v.dispatchEvent(new TouchEvent(type as string, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }));
  }, [type, x, y] as const);
  const y = r.y + r.height / 2, x0 = r.x + r.width - 40;
  await touch('touchstart', x0, y);
  for (const f of [0.15, 0.3, 0.45]) await touch('touchmove', x0 - r.width * f, y);
  const s = (await curlState(page))!;
  expect(Math.abs(s.q - 0.45)).toBeLessThan(0.03);
  await page.waitForTimeout(160); // the finger rests before lifting: no flick
  await touch('touchend', x0 - r.width * 0.45, y);
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(0);
  await touch('touchstart', x0, y);
  for (const f of [0.2, 0.4, 0.6]) await touch('touchmove', x0 - r.width * f, y);
  await touch('touchend', x0 - r.width * 0.6, y);
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(1);
  // Motion off: no curl, a 40 px swipe turns at once.
  await page.evaluate(() => { document.documentElement.dataset.motion = 'off'; });
  await touch('touchstart', x0, y);
  await touch('touchmove', x0 - 80, y);
  expect(await curlState(page)).toBeNull();
  await touch('touchend', x0 - 80, y);
  expect((await state(page)).page).toBe(2);
});

test('F4c-35 · tables with an empty corner have row headers; axe finds no table-header violation', async ({ page }) => {
  await open(page, ARTICLE);
  const t = await page.evaluate(() => { const tb = document.querySelector('.prose table')!; return {
    rows: tb.querySelectorAll('tbody tr').length, rowHeads: tb.querySelectorAll('tbody th[scope="row"]').length,
    cols: tb.querySelectorAll('thead th[scope="col"]').length, weight: getComputedStyle(tb.querySelector('tbody th')!).fontWeight }; });
  expect(t.rowHeads).toBe(t.rows);
  expect(t.cols).toBeGreaterThan(0);
  expect(t.weight).toBe('400'); // same look as the cells they replace
  const axe = await new AxeBuilder({ page }).withRules(['td-has-header', 'th-has-data-cells', 'td-headers-attr']).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test('F4c-34 · flick: a fast short swipe turns; a fast swipe back cancels past half', async ({ page }) => {
  await open(page, ARTICLE, { motion: 'on', w: 390, h: 844 });
  const r = (await page.locator('[data-reader-view]').boundingBox())!;
  // Moves spaced in real time, so the measured speed is the one a finger would have.
  const touch = (type: string, x: number) => page.evaluate(([type, x, y]) => {
    const v = document.querySelector('[data-reader-view]')!;
    const t = new Touch({ identifier: 1, target: v, clientX: x as number, clientY: y as number });
    v.dispatchEvent(new TouchEvent(type as string, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }));
  }, [type, x, r.y + r.height / 2] as const);
  const path = async (from: number, to: number, ms: number, n = 6) => {
    for (let i = 1; i <= n; i++) { await touch('touchmove', from + ((to - from) * i) / n); await page.waitForTimeout(ms / n); }
  };
  const x0 = r.x + r.width - 40;
  // Fast and short: 25% of the width in about 120 ms (≈ 2 widths/s), lifted while moving. Turns.
  await touch('touchstart', x0);
  await path(x0, x0 - r.width * 0.25, 120);
  const q = (await curlState(page))!.q;
  expect(q).toBeLessThan(0.5);
  await touch('touchend', x0 - r.width * 0.25);
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(1);
  // Slow and short: 25% in about 900 ms (≈ 0.3 widths/s). Returns.
  await touch('touchstart', x0);
  await path(x0, x0 - r.width * 0.25, 900, 9);
  await touch('touchend', x0 - r.width * 0.25);
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(1);
  // Past half, then a fast flick back: the page does not turn.
  await touch('touchstart', x0);
  await path(x0, x0 - r.width * 0.7, 600);
  await page.waitForTimeout(150);
  await path(x0 - r.width * 0.7, x0 - r.width * 0.53, 60, 3);
  expect((await curlState(page))!.q).toBeGreaterThan(0.5);
  await touch('touchend', x0 - r.width * 0.53);
  await page.waitForFunction(() => !document.querySelector('.reader-curl'));
  expect((await state(page)).page).toBe(1);
});

test('F4c-26 · switching Movimento off mid-turn ends the curl at once (also during a drag)', async ({ page }) => {
  await open(page, ARTICLE, { motion: 'on' });
  await page.click('[data-go="page-next"]');
  await page.waitForSelector('.reader-curl');
  await page.evaluate(() => { document.documentElement.dataset.motion = 'off'; });
  await page.waitForFunction(() => !document.querySelector('.reader-curl'), undefined, { timeout: 300 });
  expect((await state(page)).page).toBe(1);
  await page.evaluate(() => { document.documentElement.dataset.motion = 'on'; });
  const r = (await page.locator('[data-reader-view]').boundingBox())!;
  const y = r.y + r.height * 0.7, x0 = r.x + r.width - 12;
  await page.mouse.move(x0, y);
  await page.mouse.down();
  await page.mouse.move(x0 - r.width * 0.7, y, { steps: 6 });
  await page.evaluate(() => { document.documentElement.dataset.motion = 'off'; });
  await page.waitForFunction(() => !document.querySelector('.reader-curl'), undefined, { timeout: 300 });
  await page.mouse.up();
  expect((await state(page)).page).toBe(2);
});
