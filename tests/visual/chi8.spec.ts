import { test, expect, type Page } from '@playwright/test';

// «Chi sono», Orbite legible and clickable, with two suns (spec docs/spec/CHI8-orbite-due-soli.md) on the built site.
const LENSES = ['elica', 'strati', 'sentiero'] as const;
type Lens = (typeof LENSES)[number];
const fig = (l: Lens) => `figure.cx-form[data-form="${l}"]`;

async function open(page: Page, { w = 1440, h = 900, lens = 'strati' as Lens, motion = true } = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await page.addInitScript((l) => { try { if (!localStorage.getItem('chi-lente')) localStorage.setItem('chi-lente', l); } catch { /* none */ } }, lens);
  await page.goto('/chi/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
// Not locator.click(): while the wheel turns it retries and scrolls the page, and points measured before are off by that.
const press = async (page: Page, sel: string) => { const b = (await page.locator(sel).boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const toLens = (page: Page, l: Lens) => press(page, `.cx-lens[data-form="${l}"]`);

for (const motion of [true, false]) {
  test(`CHI8-1 · after any lens change the scene is measured at rest, motion ${motion ? 'on' : 'off'}`, async ({ page }) => {
    await open(page, { motion });
    for (const l of ['elica', 'sentiero', 'strati', 'sentiero', 'elica', 'strati'] as Lens[]) { // the six ordered pairs
      await toLens(page, l);
      await page.waitForTimeout(motion ? 900 : 100); // the entrance lasts 650 ms
      const r = await page.evaluate((f) => {
        const svg = document.querySelector<SVGSVGElement>(`${f} .cx-svg`)!, b = svg.getBoundingClientRect();
        return { vb: svg.getAttribute('viewBox')!.split(' ').map(Number), size: [b.width, b.height] };
      }, fig(l));
      expect(Math.abs(r.vb[2] - r.size[0]), `${l} width`).toBeLessThanOrEqual(0.1);
      expect(Math.abs(r.vb[3] - r.size[1]), `${l} height`).toBeLessThanOrEqual(0.1);
    }
  });
}

const E = fig('elica');
type Mark = { id: string; x: number; y: number };
/** The planets and the suns where they are painted, in window pixels. */
const marks = (page: Page) => page.evaluate((f) => [...document.querySelectorAll<SVGElement>(`${f} .cx-full :is(.cx-or.pl, .cx-or.sun)`)].filter((e) => e.dataset.id && e.getAttribute('d')).map((e) => {
  const r = e.getBoundingClientRect(); return { id: e.dataset.id!, x: r.left + r.width / 2, y: r.top + r.height / 2 };
}), E) as Promise<Mark[]>;
/** From here on every change is immediate (the scripts read the choice at every step). */
const still = (page: Page) => page.evaluate(() => { document.documentElement.dataset.motion = 'off'; });
const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const SIZES = [[1280, 800], [1440, 900], [1920, 1080]] as const;

for (const from of LENSES) for (const [w, h] of SIZES) {
  test(`CHI8-2 · coming from ${from} at ${w}×${h}, a click on the middle of every planet and sun opens its own card`, async ({ page }) => {
    await open(page, { w, h, lens: from });
    if (from !== 'elica') await toLens(page, 'elica');
    await page.waitForTimeout(1500); // the entrance, or the camera's first flight, ends
    await still(page);
    const all = await marks(page);
    const ids = await page.evaluate(() => { const d = JSON.parse(document.querySelector('.cx-data')!.textContent!); return [...d.suns, ...d.orbits.segments.map((s: { id: string }) => s.id)] as string[]; });
    expect(all.map((m) => m.id).sort()).toEqual([...ids].sort());
    for (const m of all) {
      await page.mouse.click(m.x, m.y);
      await expect(page.locator('.cx-card'), m.id).toBeVisible();
      expect(await page.locator('.cx-card').getAttribute('data-id'), m.id).toBe(m.id);
      await press(page, '.cx-close');
      await frames(page);
    }
  });
}

test('CHI8-3 · in the opening view planets are 24 px apart at least and none lies under a text or a control', async ({ page }) => {
  await open(page, { lens: 'elica', motion: false });
  for (const [w, h] of [...SIZES, [1366, 768], [1024, 768], [820, 700]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    const all = await marks(page);
    for (const [i, a] of all.entries()) for (const b of all.slice(0, i)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${w}: ${a.id} – ${b.id}`).toBeGreaterThanOrEqual(24);
    const covered = await page.evaluate(([f, ms]) => {
      const svg = document.querySelector(`${f} .cx-svg`)!;
      return (ms as { id: string; x: number; y: number }[]).filter((m) => !svg.contains(document.elementFromPoint(m.x, m.y))).map((m) => m.id);
    }, [E, all] as const);
    expect(covered, `${w}×${h}`).toEqual([]);
  }
});

test('CHI8-4 · every label stays whole in the stage and covers no control and no card', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, { lens: 'elica', motion: false });
  for (const [w, h] of [...SIZES, [820, 700]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    for (const chosen of [false, true]) { // with a card open the others are still labelled
      if (chosen) { const m = (await marks(page))[4]; await page.mouse.click(m.x, m.y); await frames(page); }
      for (const m of await marks(page)) {
        const free = await page.evaluate(([f, x, y]) => document.querySelector(`${f} .cx-svg`)!.contains(document.elementFromPoint(x as number, y as number)), [E, m.x, m.y] as const);
        if (!free) continue; // under the card or out of the stage once the camera came closer
        await page.mouse.move(m.x, m.y);
        await frames(page);
        const bad = await page.evaluate((f) => {
          const tip = document.querySelector<SVGGElement>(`${f} .cx-tip`)!;
          if (tip.style.display === 'none') return null;
          const t = tip.querySelector('.cx-tiptext')!.getBoundingClientRect(), s = document.querySelector(`${f} .cx-stage`)!.getBoundingClientRect(), out: string[] = [];
          if (t.left < s.left || t.top < s.top || t.right > s.right || t.bottom > s.bottom) out.push('stage');
          for (const q of ['.cx-wheel', '.cx-menu-toggle', '[data-cx-fold="lente"]', '[data-cx-fold="testa"]', `${f} .x3d-pad`, '.cx-card']) {
            const e = document.querySelector<HTMLElement>(q)!;
            if (!e.getClientRects().length) continue;
            const b = e.getBoundingClientRect();
            if (t.left < b.right && b.left < t.right && t.top < b.bottom && b.top < t.bottom) out.push(q);
          }
          return out;
        }, E);
        if (bad) expect(bad, `${w}: ${m.id}, card ${chosen}`).toEqual([]);
      }
      if (chosen) await press(page, '.cx-close');
    }
  }
});

/** The tether's two ends against the ring and the card, in stage pixels as drawn. */
const tetherOf = (page: Page) => page.evaluate((f) => {
  const g = document.querySelector<SVGSVGElement>('.cx-tether')!, p = g.querySelector('path')!, L = p.getTotalLength(), M = p.getScreenCTM()!;
  const at = (l: number) => { const q = p.getPointAtLength(l).matrixTransform(M); return [q.x, q.y]; };
  const r = document.querySelector(`${f} .cx-ring`)!.getBoundingClientRect(), c = document.querySelector('.cx-card')!.getBoundingClientRect(), a = at(0), b = at(L);
  const edge = Math.min(...[[b[0] - c.left, b[1], c.top, c.bottom], [c.right - b[0], b[1], c.top, c.bottom], [b[1] - c.top, b[0], c.left, c.right], [c.bottom - b[1], b[0], c.left, c.right]].map(([d, v, lo, hi]) => Math.abs(d) + Math.max(0, lo - v, v - hi)));
  return { on: g.classList.contains('on'), start: Math.hypot(a[0] - r.left - r.width / 2, a[1] - r.top - r.height / 2), edge };
}, E);
const tied = (t: { on: boolean; start: number; edge: number }, what: string) => { expect(t.on, what).toBe(true); expect(Math.abs(t.start - 15), what).toBeLessThanOrEqual(1); expect(t.edge, what).toBeLessThanOrEqual(1); };

test('CHI8-5, CHI8-6 · the tether joins the ring to the card, in flight, after a resize and while the card is dragged; the card stays in the stage and remembers its place', async ({ page }) => {
  await open(page, { lens: 'strati' });
  await toLens(page, 'elica');
  await page.waitForTimeout(1500);
  const m = (await marks(page)).find((x) => x.id !== 'sole-vic20' && x.x < 400)!;
  await page.mouse.click(m.x, m.y);
  for (let k = 0; k < 6; k++) { tied(await tetherOf(page), `in flight ${k}`); await page.waitForTimeout(90); }
  await page.waitForTimeout(900);
  tied(await tetherOf(page), 'at rest');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  tied(await tetherOf(page), 'after a resize');
  // Drag by its first line, far beyond the stage: it follows, and it stops at the edge.
  const card = page.locator('.cx-card'), stage = (await page.locator('[data-cx]').boundingBox())!;
  const b0 = (await card.boundingBox())!;
  await page.mouse.move(b0.x + 40, b0.y + 20);
  await page.mouse.down();
  await page.mouse.move(b0.x - 60, b0.y + 120, { steps: 5 });
  await frames(page);
  const b1 = (await card.boundingBox())!;
  expect(Math.abs(b1.x - b0.x + 100)).toBeLessThanOrEqual(2);
  expect(Math.abs(b1.y - b0.y - 100)).toBeLessThanOrEqual(2);
  tied(await tetherOf(page), 'while dragged');
  await page.mouse.move(3000, 3000, { steps: 4 });
  await page.mouse.up();
  const b2 = (await card.boundingBox())!;
  expect(b2.x + b2.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
  expect(b2.y + b2.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
  // By keyboard, from the card's own button.
  await page.locator('.cx-close').focus();
  for (let k = 0; k < 6; k++) await page.keyboard.press('Alt+Shift+ArrowUp');
  await page.keyboard.press('Alt+ArrowLeft');
  await frames(page);
  const b3 = (await card.boundingBox())!;
  expect(b3.y).toBeLessThan(b2.y - 100);
  expect(Math.abs(b2.x - b3.x - 16)).toBeLessThanOrEqual(1);
  tied(await tetherOf(page), 'moved by keyboard');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.locator(`${E} .cx-list button`).evaluateAll((l, id) => (l as HTMLElement[]).find((x) => x.dataset.id === id)!.click(), m.id);
  await page.waitForTimeout(900);
  const b4 = (await card.boundingBox())!;
  expect(Math.abs(b4.x - b3.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(b4.y - b3.y)).toBeLessThanOrEqual(2);
  tied(await tetherOf(page), 'after a reload');
});

test('CHI8-7 · two suns, by pointer and by keyboard, with approved sentences only; the diploma is not a planet too', async ({ page }) => {
  await open(page, { lens: 'elica', motion: false });
  const story = (await page.locator('.chi-open-1 p, #chi-storia p').allTextContents()).join(' ').replace(/\u00ad/g, '').replace(/\s+/g, ' ');
  const suns = (await marks(page)).filter((m) => m.id.startsWith('sole-'));
  expect(suns.map((s) => s.id).sort()).toEqual(['sole-1995', 'sole-vic20']);
  expect((await marks(page)).map((m) => m.id)).not.toContain('diploma-tecnico');
  const read = async () => (await page.locator('.cx-card-sum').textContent())!.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
  for (const s of suns) {
    await page.mouse.click(s.x, s.y);
    await expect(page.locator('.cx-card')).toHaveAttribute('data-id', s.id);
    expect(story).toContain(await read());
    await press(page, '.cx-close');
    await frames(page);
  }
  await page.locator(`${E} .cx-svg`).focus();
  for (const id of ['sole-vic20', 'sole-1995']) { // the first two stops of the arrow keys
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.cx-card')).toHaveAttribute('data-id', id);
  }
  await expect(page.locator(`${E} .cx-list button`).first()).toHaveAttribute('data-id', 'sole-vic20');
});

test('CHI8-11 · the planets move along their orbits, and stop for a chosen entry, a hovered mark and with motion off', async ({ page }) => {
  await open(page, { lens: 'elica' });
  await page.waitForTimeout(2800); // the entrance ends, and the orbits start a little later
  const far = (a: Mark[], b: Mark[]) => a.map((m) => { const n = b.find((q) => q.id === m.id)!; return Math.hypot(n.x - m.x, n.y - m.y); });
  const over = async (ms: number) => { const a = await marks(page); await page.waitForTimeout(ms); return far(a, await marks(page)); };
  const suns = await page.evaluate(() => (JSON.parse(document.querySelector('.cx-data')!.textContent!) as { suns: string[] }).suns);
  const a = await marks(page); await page.waitForTimeout(3000); const b = await marks(page);
  far(a, b).forEach((d, i) => { if (suns.includes(a[i].id)) expect(d, a[i].id).toBeLessThan(0.2); else expect(d, a[i].id).toBeGreaterThan(1); });
  // A label under the pointer stops them, so the click lands on what the reader aims at.
  const m = (await marks(page)).find((q) => q.id === suns[0])!;
  await page.mouse.move(m.x, m.y); await page.waitForTimeout(1500);
  expect(Math.max(...await over(600))).toBeLessThan(0.2);
  await page.mouse.move(5, 5);
  await expect.poll(async () => Math.max(...await over(400))).toBeGreaterThan(0.5);
  await page.locator(`${E} .cx-svg`).focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1500);
  expect(Math.max(...await over(600))).toBeLessThan(0.2);
  await page.keyboard.press('Escape'); await page.waitForTimeout(1200);
  await still(page); await page.waitForTimeout(300);
  expect(Math.max(...await over(600))).toBeLessThan(0.2);
});

test('CHI8-11 · while the orbits move, a planet under the pointer opens its own card', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, { lens: 'elica' });
  await page.waitForTimeout(1500);
  const ids = (await marks(page)).map((m) => m.id);
  let opened = 0;
  for (const id of ids) {
    await page.waitForTimeout(200);
    const all = await marks(page), m = all.find((q) => q.id === id)!;
    if (all.some((q) => q.id !== id && Math.hypot(q.x - m.x, q.y - m.y) < 14)) continue; // two orbits crossing just now: the nearer in front wins
    if (await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('a, button, .cx-wheel, .cx-menu, .x3d-pad'), [m.x, m.y])) continue; // passing behind a control, which keeps its click
    opened++;
    await page.mouse.move(m.x, m.y); await page.mouse.click(m.x, m.y);
    await expect(page.locator('.cx-card'), id).toBeVisible();
    expect(await page.locator('.cx-card').getAttribute('data-id'), id).toBe(id);
    await press(page, '.cx-close'); await page.mouse.move(5, 5);
    await expect(page.locator(`${E} .cx-full`)).not.toHaveAttribute('transform'); // the camera is back
  }
  expect(opened).toBeGreaterThanOrEqual(ids.length - 4);
});

test('CHI8-12 · the two suns differ in size and colour', async ({ page }) => {
  await open(page, { lens: 'elica', motion: false });
  const s = await page.evaluate((f) => [...document.querySelectorAll<SVGElement>(`${f} .cx-full .cx-or.sun`)].filter((e) => e.getAttribute('d')).map((e) => ({ w: e.getBoundingClientRect().width, fill: getComputedStyle(e).fill })).sort((a, b) => b.w - a.w), E);
  expect(s).toHaveLength(2);
  expect(s[0].w / s[1].w).toBeGreaterThan(1.5);
  expect(s[0].fill).not.toBe(s[1].fill);
});

for (const [w, h] of [...SIZES, [1366, 768], [1024, 768], [820, 700]] as const) {
  test(`CHI8-13 · every card shows its whole text, without scroll, inside the stage at ${w}×${h}`, async ({ page }) => {
    await open(page, { w, h, lens: 'elica', motion: false });
    await page.locator(`${E} .cx-svg`).focus();
    const n = await page.locator(`${E} .cx-list button`).count();
    for (let i = 0; i < n; i++) {
      await page.keyboard.press('ArrowRight'); await frames(page);
      const r = await page.evaluate(() => {
        const c = document.querySelector<HTMLElement>('.cx-card')!, q = c.getBoundingClientRect(), s = document.querySelector('[data-cx]')!.getBoundingClientRect();
        return { id: c.dataset.id, w: q.width, cut: Math.max(c.scrollHeight - c.clientHeight, c.scrollWidth - c.clientWidth), out: Math.max(s.left - q.left, q.right - s.right, s.top - q.top, q.bottom - s.bottom) };
      });
      expect(r.cut, `${r.id} cut`).toBeLessThanOrEqual(1);
      expect(r.out, `${r.id} out of the stage`).toBeLessThanOrEqual(1);
      expect(r.w, `${r.id} width`).toBeGreaterThanOrEqual(Math.min(480, w - 40));
    }
  });
}

test('CHI8-13 · the card is made wider and narrower with the grip and the arrows, stays whole, and keeps its width', async ({ page }) => {
  await open(page, { lens: 'elica', motion: false });
  await page.locator(`${E} .cx-svg`).focus(); await page.keyboard.press('ArrowRight');
  const card = page.locator('.cx-card'), width = async () => (await card.boundingBox())!.width;
  const whole = async () => expect(await card.evaluate((c) => c.scrollHeight - c.clientHeight)).toBeLessThanOrEqual(1);
  const w0 = await width(), g = (await page.locator('.cx-grip').boundingBox())!;
  await page.mouse.move(g.x + 10, g.y + 10); await page.mouse.down(); await page.mouse.move(g.x - 110, g.y + 10, { steps: 6 }); await page.mouse.up();
  expect(Math.abs((await width()) - (w0 - 120))).toBeLessThanOrEqual(2); await whole();
  await page.locator('.cx-grip').focus(); await page.keyboard.press('Shift+ArrowRight');
  expect(Math.abs((await width()) - (w0 - 56))).toBeLessThanOrEqual(2); await whole();
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator(`${E} .cx-svg`).focus(); await page.keyboard.press('ArrowRight');
  expect(Math.abs((await width()) - (w0 - 56))).toBeLessThanOrEqual(2);
  await page.locator('.cx-grip').dblclick();
  expect(Math.abs((await width()) - w0)).toBeLessThanOrEqual(2);
});
