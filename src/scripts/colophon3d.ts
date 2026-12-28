// Colophon 3D, «spaccato a strati» (spec docs/spec/F4d-colophon-3d.md, criteria F4d-1…15).
// The server renders the scrolling colophon; each <h2> section sits in a [data-csec] wrapper whose value is its layer
// (1 = bottom, author's order S1). From 47.5rem and 32em high, unless the reader chose the text, the page becomes an
// isometric stack of seven equal slabs (no size encodes any quantity). Choosing a slab moves it out of the stack and
// turns it into the reading panel (F4d-15): its slot stays empty and faintly lit, and a luminous link joins the
// panel's edge to the slot's centre. With nothing chosen the scene has the whole stage. Long sections are split into
// pages that turn with the reader's curl (curl.ts); no paragraph, list item or heading is split across pages.
// The panel holds copies of the section (ids and test hooks removed); the original sections stay in the DOM.
import { curlEndNow, curlOpen, curlRun, dragFollow, dragRelease, type Curl, type CurlDrag, type Dir } from './curl';
import { attachPanelWheel } from './panelWheel';

const SVGNS = 'http://www.w3.org/2000/svg';
const KEY = 'colophon-view';
const MQ = '(min-width: 47.5rem) and (min-height: 32em)';
/** The slab's move into the panel (F4d-3: the whole change lasts at most 1.2 s). */
// F4f-9 (author 2026-12-11: «troppo rigida/plastica … più fluido e morbido senza scatti»): one longer move on a
// single ease-in-out curve shared by the stack and the slab, the slab's path bent through its side point instead of
// stopping there, and the panel's text fading in while the move ends.
export const MOVE_MS = 1050;
const FADE_MS = 420;
/** cubic-bezier(x1, 0, x2, 1) as a function of time, solved by Newton steps on x(s) = t. */
function bezierEase(x1: number, x2: number) {
  const bx = (s: number) => 3 * x1 * s * (1 - s) ** 2 + 3 * x2 * s * s * (1 - s) + s ** 3;
  const dx = (s: number) => 3 * x1 * (1 - s) ** 2 + 6 * (x2 - x1) * s * (1 - s) + 3 * (1 - x2) * s * s;
  const by = (s: number) => 3 * s * s * (1 - s) + s ** 3;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let i = 0; i < 8; i++) { const d = dx(s); if (Math.abs(d) < 1e-6) break; s = Math.min(1, Math.max(0, s - (bx(s) - t) / d)); }
    return by(s);
  };
}
/** Soft start, long soft landing: zero speed only at the very ends, continuous in between, and under way at once
 *  (a symmetric cubic ease-in-out stood almost still for the first 300 ms). */
export const easeMove = bezierEase(0.3, 0.15);
/** Slab thickness and gap between slabs, as fractions of the slab side. */
const THICK = 0.085, GAP = 0.15, N = 7;
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

const root = document.documentElement;
const app = document.querySelector<HTMLElement>('[data-c3d]');
const toggle = document.querySelector<HTMLButtonElement>('[data-c3d-toggle]');
if (app && toggle) init(app, toggle);

type Pt = [number, number];
interface Layer { n: number; sec: HTMLElement; title: string; btn: HTMLButtonElement; slab: SVGGElement; lead: SVGPathElement }
/** Where things are, in stage pixels: stack centre (cx, oy), slab side s, label column [lx, lx + lw]. */
interface Geo { cx: number; oy: number; s: number; lx: number; lw: number }

function init(app: HTMLElement, toggle: HTMLButtonElement) {
  const mq = matchMedia(MQ);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const write = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* storage off: the choice lasts for this page */ } };
  let pref = read();

  const svg = app.querySelector<SVGSVGElement>('.c3d-svg')!;
  const list = app.querySelector<HTMLOListElement>('.c3d-layers')!;
  const panel = app.querySelector<HTMLElement>('.c3d-panel')!;
  const ptitle = panel.querySelector<HTMLElement>('.c3d-ptitle')!;
  const leafEl = panel.querySelector<HTMLElement>('.c3d-leaf')!;
  const pnav = panel.querySelector<HTMLElement>('.c3d-pnav')!;
  const count = panel.querySelector<HTMLElement>('.c3d-count')!;
  const prevBtn = panel.querySelector<HTMLButtonElement>('[data-go="prev"]')!;
  const nextBtn = panel.querySelector<HTMLButtonElement>('[data-go="next"]')!;
  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    parent.append(e);
    return e;
  };
  const defs = mk('defs', {}, svg);
  const glow = mk('filter', { id: 'c3d-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  mk('feGaussianBlur', { stdDeviation: 3 }, glow);
  const gLeads = mk('g', { class: 'c3d-leads' }, svg);
  const gStack = mk('g', { class: 'c3d-stack' }, svg);
  const slot = mk('g', { class: 'c3d-slot', 'data-slot': '' }, svg);
  const slotTop = mk('path', { class: 'face' }, slot), slotBot = mk('path', { class: 'face' }, slot);
  // The link's first leg lies in the slot's own plane, from its centre to its right edge: it is drawn in the stack's
  // paint order, so the slabs above hide it as they would hide anything inside the slot.
  const inLeg = mk('path', { class: 'in' }, slot);
  const inDot = mk('circle', { class: 'in-dot', r: 3.2 }, slot);
  const link = mk('g', { class: 'c3d-link', 'data-link': '' }, svg);
  const linkHalo = mk('path', { class: 'halo', filter: 'url(#c3d-glow)' }, link);
  const linkCore = mk('path', { class: 'core' }, link);
  const linkThrough = mk('path', { class: 'through' }, link); // the hidden leg, seen faintly through the slabs
  const linkDot = mk('circle', { class: 'dot', r: 2.4 }, link);

  // Layers, bottom (1) to top (7). Each gets a slab in the SVG and a button, the visible label, in a fixed order:
  // top layer first, so Tab and the arrows read the stack as it is drawn, from the top.
  const layers: Layer[] = [...document.querySelectorAll<HTMLElement>('[data-csec]')]
    .map((sec) => ({ sec, n: Number(sec.dataset.csec) }))
    .sort((a, b) => a.n - b.n)
    .map(({ sec, n }) => {
      const title = sec.querySelector('h2')!.textContent!.trim();
      const slab = mk('g', { class: 'c3d-slab', 'data-layer': n }, gStack);
      mk('path', { class: 'l' }, slab); mk('path', { class: 'r' }, slab); mk('path', { class: 't' }, slab);
      const lead = mk('path', { class: 'c3d-lead' }, gLeads);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'c3d-layer';
      btn.textContent = title;
      btn.dataset.layer = String(n);
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-controls', 'c3d-panel');
      return { n, sec, title, btn, slab, lead };
    });
  [...layers].reverse().forEach((l) => { const li = document.createElement('li'); li.append(l.btn); list.append(li); });

  let sel: Layer | null = null; // the layer shown in the panel
  let back: Layer | null = null; // a layer flying back into the stack: its slot stays empty until it lands
  let W = 0, H = 0;

  // ---- Geometry. The stage is the whole area with nothing chosen; with a panel, the part left of it.
  function panelBox() {
    const pw = Math.min(W * 0.56, 44 * rem()), gap = 1.2 * rem();
    return { x: W - pw, w: pw, stage: Math.max(0, W - pw - gap) };
  }
  const rem = () => parseFloat(getComputedStyle(root).fontSize) || 16;
  function geo(open: boolean): Geo {
    const region = open ? panelBox().stage : W;
    const lw = Math.max(7 * rem(), Math.min(13 * rem(), region * 0.3)), gap = 1.2 * rem();
    const zTop = (N * THICK + (N - 1) * GAP);
    const s = Math.max(40, Math.min((region - lw - gap - 8) / (2 * C30), (H - 24) / (1 + zTop), 28 * rem()));
    const comp = lw + gap + 2 * C30 * s;
    const x0 = Math.max(0, (region - comp) / 2);
    return { cx: x0 + lw + gap + C30 * s, oy: H / 2 + (zTop * s) / 2, s, lx: x0, lw };
  }
  let g: Geo = { cx: 0, oy: 0, s: 0, lx: 0, lw: 0 };
  const zOf = (i: number, s: number) => i * (THICK + GAP) * s;
  const P = (G: Geo, x: number, y: number, z: number): Pt => [G.cx + (x - y) * C30, G.oy + (x + y) * S30 - z];
  const poly = (pts: Pt[]) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
  /** Top face of layer i (0 = bottom): corners back, right, front, left. */
  const topQuad = (G: Geo, i: number): Pt[] => { const h = G.s / 2, z = zOf(i, G.s) + THICK * G.s; return [P(G, -h, -h, z), P(G, h, -h, z), P(G, h, h, z), P(G, -h, h, z)]; };
  const slotCentre = (G: Geo, i: number): Pt => P(G, 0, 0, zOf(i, G.s) + (THICK * G.s) / 2);

  function labelY(G: Geo, i: number) {
    const corner = (k: number) => G.oy - zOf(k, G.s) - (THICK * G.s) / 2;
    const step = (THICK + GAP) * G.s, min = 2.9 * rem();
    if (step >= min) return corner(i);
    const span = (N - 1) * min, mid = (corner(0) + corner(N - 1)) / 2;
    const top = Math.max(min / 2, Math.min(H - min / 2 - span, mid - span / 2));
    return top + (N - 1 - i) * min;
  }
  function draw() {
    const G = g, h = G.s / 2, T = THICK * G.s;
    layers.forEach((l, i) => {
      const z0 = zOf(i, G.s), z1 = z0 + T;
      const empty = l === sel || l === back;
      l.slab.style.display = empty ? 'none' : '';
      const [t, r, f, lft] = [P(G, -h, -h, z1), P(G, h, -h, z1), P(G, h, h, z1), P(G, -h, h, z1)];
      const [rb, fb, lb] = [P(G, h, -h, z0), P(G, h, h, z0), P(G, -h, h, z0)];
      const [pl, pr, pt] = l.slab.children as unknown as SVGPathElement[];
      pl.setAttribute('d', poly([lft, f, fb, lb]));
      pr.setAttribute('d', poly([f, r, rb, fb]));
      pt.setAttribute('d', poly([t, r, f, lft]));
      l.slab.classList.toggle('on', l === sel);
      // Labels sit level with their slab's left corner; when slabs are closer than two lines of label, the labels
      // spread evenly around the stack's middle instead. A leader line joins each to its slab's corner.
      const ly = labelY(G, i);
      const bh = l.btn.offsetHeight || 32;
      l.btn.style.width = G.lw.toFixed(1) + 'px';
      l.btn.style.transform = `translate(${G.lx.toFixed(1)}px, ${(ly - bh / 2).toFixed(1)}px)`;
      const a: Pt = [G.lx + G.lw + 4, ly], b: Pt = [lft[0], (lft[1] + lb[1]) / 2];
      l.lead.setAttribute('d', `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${((a[0] + b[0]) / 2).toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`);
      l.lead.classList.toggle('on', l === sel);
    });
    // The empty slot and the link (F4d-15).
    const i = sel ? layers.indexOf(sel) : -1;
    slot.style.display = i < 0 ? 'none' : '';
    link.style.display = i < 0 || panel.hidden ? 'none' : '';
    if (i < 0) return;
    const z0 = zOf(i, G.s), z1 = z0 + T;
    slotTop.setAttribute('d', poly([P(G, -h, -h, z1), P(G, h, -h, z1), P(G, h, h, z1), P(G, -h, h, z1)]));
    slotBot.setAttribute('d', poly([P(G, -h, -h, z0), P(G, h, -h, z0), P(G, h, h, z0), P(G, -h, h, z0)]));
    slot.dataset.layer = String(sel!.n);
    const above = layers[i + 1]?.slab ?? null; // the slot stays in the stack's paint order: above slabs cover it
    if (slot.parentNode !== gStack || slot.nextSibling !== above) gStack.insertBefore(slot, above);
    // A broken line (author 2026-12-08): from the slot's centre along the layer's plane (the x axis) to the middle of
    // its right edge, where it comes out between the slabs, then level to the panel's edge.
    const zm = zOf(i, G.s) + T / 2, c = slotCentre(G, i), m = P(G, h, 0, zm), pb = panelBox();
    const e: Pt = [pb.x, Math.max(24, Math.min(H - 24, m[1]))];
    const f = (p: Pt) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    const leg = `M${f(c)}L${f(m)}`, out = `M${f(m)}L${f(e)}`;
    inLeg.setAttribute('d', leg); linkThrough.setAttribute('d', leg);
    inDot.setAttribute('cx', c[0].toFixed(1)); inDot.setAttribute('cy', c[1].toFixed(1));
    linkHalo.setAttribute('d', out); linkCore.setAttribute('d', out);
    linkDot.setAttribute('cx', m[0].toFixed(1)); linkDot.setAttribute('cy', m[1].toFixed(1));
    Object.assign(link.dataset, { x1: e[0].toFixed(1), y1: e[1].toFixed(1), x2: c[0].toFixed(1), y2: c[1].toFixed(1) });
  }

  // Stack moves between the two layouts (whole stage / left of the panel) with the same clock as the slab.
  let tween: { from: Geo; to: Geo; t0: number } | null = null, raf = 0;
  const ease = easeMove;
  function retarget(animate: boolean) {
    const to = geo(!!sel);
    if (!animate || !moving() || g.s === 0) { tween = null; g = to; draw(); return; }
    tween = { from: { ...g }, to, t0: performance.now() };
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(now: number) {
    raf = 0;
    if (!tween) return;
    const k = Math.min(1, (now - tween.t0) / MOVE_MS), e = ease(k), { from, to } = tween;
    g = { cx: from.cx + (to.cx - from.cx) * e, oy: from.oy + (to.oy - from.oy) * e, s: from.s + (to.s - from.s) * e, lx: from.lx + (to.lx - from.lx) * e, lw: from.lw + (to.lw - from.lw) * e };
    draw();
    if (k < 1) raf = requestAnimationFrame(frame); else tween = null;
  }
  function measure() { const r = app.getBoundingClientRect(); W = r.width; H = r.height; svg.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`); }

  // ---- The slab becomes the panel: a ghost of its top face morphs into the panel's box (clip-path), and back.
  const anims = new Set<Animation>();
  function ghost(from: Pt[], to: Pt[], done: () => void) {
    if (!moving()) { done(); return; }
    const gh = document.createElement('div');
    gh.className = 'c3d-ghost';
    gh.setAttribute('aria-hidden', 'true');
    app.append(gh);
    const cp = (q: Pt[]) => `polygon(${q.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(', ')})`;
    // Two phases: the slab slides sideways out of (or into) the stack as it is, then unfolds into the panel's box.
    const out = from.length === 4 && to[0][1] === 0; // stack → panel
    const rh = out ? from : to, dx = panelBox().x + 6 - Math.min(...rh.map((p) => p[0]));
    const side = rh.map((p) => [p[0] + dx, p[1]] as Pt);
    // F4f-9: each vertex runs on a quadratic Bézier from its start through the side point (as control) to its end, so
    // the path bends instead of stopping at a corner; time follows easeMove, sampled finely (linear between samples).
    const N = 30, o0 = out ? 0.95 : 0.35, o1 = out ? 0.35 : 0.95;
    const at = (u: number) => from.map((p, i) => {
      const q = side[i] ?? p, r = to[i] ?? to[to.length - 1], a0 = (1 - u) * (1 - u), a1 = 2 * u * (1 - u), a2 = u * u;
      return [a0 * p[0] + a1 * q[0] + a2 * r[0], a0 * p[1] + a1 * q[1] + a2 * r[1]] as Pt;
    });
    const frames: Keyframe[] = [];
    for (let i = 0; i <= N; i++) { const u = easeMove(i / N); frames.push({ offset: i / N, clipPath: cp(at(u)), opacity: o0 + (o1 - o0) * u }); }
    const a = gh.animate(frames, { duration: MOVE_MS, fill: 'forwards' });
    anims.add(a);
    const end = () => { anims.delete(a); gh.remove(); done(); };
    a.finished.then(end, end);
  }
  const panelQuad = (): Pt[] => { const pb = panelBox(); return [[pb.x, 0], [W, 0], [W, H], [pb.x, H]]; };
  function fadeIn(el: Element, delay: number) {
    if (!moving()) return;
    const a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, delay, easing: 'cubic-bezier(0.33, 0, 0.2, 1)', fill: 'backwards' });
    anims.add(a);
    const end = () => anims.delete(a);
    a.finished.then(end, end);
  }

  function select(l: Layer | null, opts: { focus?: boolean } = {}) {
    if (l === sel) return;
    finishAll();
    const was = sel, wasOpen = !!sel;
    const fromQuad = l ? topQuad(g, layers.indexOf(l)) : null; // where the slab is now, before the stack moves
    sel = l;
    layers.forEach((x) => x.btn.setAttribute('aria-pressed', String(x === sel)));
    app.dataset.sel = sel ? String(sel.n) : '';
    if (sel) {
      panelSize();
      panel.hidden = false;
      ptitle.textContent = sel.title;
      paginate(sel);
      if (was) { back = was; ghost(panelQuad(), topQuad(geo(true), layers.indexOf(was)), () => { if (back === was) back = null; draw(); }); }
      retarget(true);
      ghost(fromQuad!, panelQuad(), () => draw());
      fadeIn(panel, wasOpen ? MOVE_MS * 0.4 : MOVE_MS * 0.62);
      fadeIn(link, MOVE_MS * 0.62);
    } else {
      panel.hidden = true;
      back = was;
      retarget(true);
      if (was) ghost(panelQuad(), topQuad(geo(false), layers.indexOf(was)), () => { if (back === was) back = null; draw(); });
    }
    draw();
    if (opts.focus) (sel ?? was)?.btn.focus({ preventScroll: true });
  }
  function finishAll() {
    if (curl) curlEndNow(curl);
    for (const a of [...anims]) a.finish();
    if (tween) { g = tween.to; tween = null; }
    back = null;
  }

  // ---- Pages. Atoms are whole blocks (p, h3) and single list items; a list that continues on the next page is
  // reopened there (an <ol> keeps its numbering with `start`). A heading never ends a page.
  let pages: HTMLElement[] = [], page = 0;
  function panelSize() { const pb = panelBox(); panel.style.width = pb.w.toFixed(1) + 'px'; }
  const scrub = (el: Element) => { for (const e of [el, ...el.querySelectorAll('*')]) for (const a of ['id', 'data-pkg', 'data-version', 'data-track']) e.removeAttribute(a); return el; };
  function paginate(l: Layer) {
    leafEl.textContent = '';
    pages = [];
    const atoms: { el: Element; list?: Element; n?: number }[] = [];
    for (const ch of l.sec.children) {
      if (ch.tagName === 'H2') continue;
      if (ch.tagName === 'UL' || ch.tagName === 'OL') [...ch.children].forEach((li, k) => atoms.push({ el: li, list: ch, n: k + 1 }));
      else atoms.push({ el: ch });
    }
    let pg = newPage(), openList: { src: Element; el: Element } | null = null;
    const place = (a: (typeof atoms)[number]) => {
      const node = scrub(a.el.cloneNode(true) as Element);
      if (a.list) {
        if (!openList || openList.src !== a.list) {
          const ls = scrub(a.list.cloneNode(false) as Element);
          if (ls.tagName === 'OL' && a.n! > 1) ls.setAttribute('start', String(a.n));
          pg.append(ls);
          openList = { src: a.list, el: ls };
        }
        openList.el.append(node);
      } else { pg.append(node); openList = null; }
      return node;
    };
    const over = () => pg.scrollHeight > pg.clientHeight + 1;
    for (const a of atoms) {
      const node = place(a);
      if (!over() || isOnly(node)) continue;
      // Does not fit: take it off (with its list if it was the list's only item), and a heading left last goes too.
      const carry: (typeof atoms)[number][] = [a];
      unplace(node);
      const last = pg.lastElementChild;
      if (last && last.tagName === 'H3' && pg.childElementCount > 1) { last.remove(); carry.unshift(atoms[atoms.indexOf(a) - 1]); }
      pg.hidden = true;
      pg = newPage();
      openList = null;
      carry.forEach(place);
    }
    pg.hidden = true;
    render(0);
  }
  /** The first atom on a page always stays, even if it is taller than the page. */
  function isOnly(node: Element) { const p = node.parentElement!; return p.classList.contains('c3d-page') ? p.childElementCount === 1 : p.childElementCount === 1 && p.parentElement!.childElementCount === 1; }
  function unplace(node: Element) { const p = node.parentElement!; node.remove(); if (!p.classList.contains('c3d-page') && p.childElementCount === 0) p.remove(); }
  function newPage() { const p = document.createElement('div'); p.className = 'c3d-page'; leafEl.append(p); pages.push(p); return p; }
  function render(i: number) {
    page = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((p, k) => { p.hidden = k !== page; });
    count.textContent = pages.length > 1 ? `${page + 1}/${pages.length}` : '';
    pnav.style.visibility = pages.length < 2 ? 'hidden' : ''; // keeps its room, so the page height never changes
    prevBtn.disabled = page === 0;
    nextBtn.disabled = page === pages.length - 1;
    leafEl.dataset.page = String(page);
    leafEl.dataset.pages = String(pages.length);
  }

  // Turning a page: the reader's curl, same geometry, timing and drag-follow (as the Esplora panels, F4c-46).
  let curl: Curl | null = null;
  function curlTo(to: number, dir: Dir, lead = 1) {
    if (curl) curlEndNow(curl);
    const from = page;
    const c: Curl = curlOpen({
      box: leafEl,
      moving,
      leaf: (d) => {
        if (d < 0) render(to);
        const l = leafEl.cloneNode(true) as HTMLElement;
        if (d < 0) render(from);
        l.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
        return l;
      },
      show: (w) => render(w === 'to' ? to : from),
      ended: () => { if (curl === c) curl = null; },
    }, dir, lead);
    curl = c;
    return c;
  }
  function turn(dir: Dir) {
    const to = page + dir;
    if (to < 0 || to >= pages.length) return;
    const r = leafEl.getBoundingClientRect();
    if (moving() && r.width > 0 && r.height > 0) curlRun(curlTo(to, dir), 1);
    else render(to);
  }
  prevBtn.addEventListener('click', () => turn(-1));
  nextBtn.addEventListener('click', () => turn(1));
  // RV28A-2: the wheel reads the panel through: its pages, then the next layer in the list (top to bottom) on its
  // first page; back, the previous layer on its last page.
  attachPanelWheel({
    el: panel,
    active: () => !!sel && !curl && !drag?.d,
    next: () => {
      if (page < pages.length - 1) return turn(1);
      const i = layers.indexOf(sel!);
      if (i > 0) select(layers[i - 1]);
    },
    prev: () => {
      if (page > 0) return turn(-1);
      const i = layers.indexOf(sel!);
      if (i < N - 1) { select(layers[i + 1]); render(pages.length - 1); }
    },
  });
  let drag: { x: number; y: number; id: number; lead: number; d: CurlDrag | null; dead?: boolean } | null = null;
  const noTake = (t: EventTarget | null) => !!(t as Element).closest?.('a, button');
  leafEl.addEventListener('pointerdown', (ev) => {
    if (curl || !moving() || !ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0) || noTake(ev.target)) return;
    const r = leafEl.getBoundingClientRect();
    if (ev.pointerType === 'mouse' && ev.clientX < r.right - r.width * 0.2 && ev.clientX > r.left + r.width * 0.2) return;
    drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, lead: ev.clientY > r.top + r.height / 2 ? 1 : -1, d: null };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id || drag.dead) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.d) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) >= 10) drag.dead = true; return; }
      const dir: Dir = dx < 0 ? 1 : -1, to = page + dir;
      if (!moving() || to < 0 || to >= pages.length) { drag.dead = true; return; }
      drag.d = { c: curlTo(to, dir, drag.lead), samples: [] };
    }
    ev.preventDefault();
    dragFollow(drag.d, dx);
  });
  const release = (ev: PointerEvent) => { if (!drag || ev.pointerId !== drag.id) return; const d = drag.d; drag = null; if (d) dragRelease(d); };
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);

  // ---- Input. A label or a slab chooses its layer; the chosen one again, its empty slot or Escape closes the panel.
  layers.forEach((l) => {
    l.btn.addEventListener('click', () => select(sel === l ? null : l));
    l.slab.addEventListener('click', () => select(l));
  });
  slot.addEventListener('click', () => select(null, { focus: true }));
  list.addEventListener('keydown', (ev) => {
    const i = layers.findIndex((l) => l.btn === document.activeElement);
    if (i < 0) return;
    const to = ev.key === 'ArrowUp' ? i + 1 : ev.key === 'ArrowDown' ? i - 1 : -2;
    if (to === -2) return;
    ev.preventDefault();
    if (to < 0 || to >= N) return;
    select(layers[to]);
    layers[to].btn.focus({ preventScroll: true });
  });
  app.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && sel) { ev.preventDefault(); select(null, { focus: true }); }
    else if (sel && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && panel.contains(document.activeElement)) { ev.preventDefault(); turn(ev.key === 'ArrowRight' ? 1 : -1); }
  });

  // ---- Anchors (F4d-8): /colophon/#musica, or any id inside a section, opens that layer.
  function fromHash(animate: boolean) {
    const id = decodeURIComponent(location.hash.slice(1));
    const t = id ? document.getElementById(id) : null;
    const l = t && layers.find((x) => x.sec.contains(t));
    if (!l || !on()) return;
    select(l);
    if (!animate) { finishAll(); draw(); }
  }
  addEventListener('hashchange', () => fromHash(true));

  // ---- Mode: the layered view or the text (S3), remembered like Movimento; the 3D view is the default (D3).
  const on = () => root.classList.contains('c3d');
  function apply() {
    root.classList.toggle('c3d-wide', mq.matches);
    const want = mq.matches && pref !== 'text';
    const was = on();
    root.classList.toggle('c3d', want);
    toggle.textContent = want ? 'Leggi come testo' : 'Vista a strati';
    if (want) { measure(); if (sel) { panelSize(); paginate(sel); } retarget(false); }
    else if (was) { finishAll(); }
  }
  toggle.addEventListener('click', () => {
    pref = on() ? 'text' : 'layers';
    write(pref);
    apply();
    if (!on()) scrollTo(0, 0);
  });
  mq.addEventListener('change', apply);
  let rt = 0;
  new ResizeObserver(() => {
    if (!on()) return;
    measure();
    finishAll();
    retarget(false);
    cancelAnimationFrame(rt);
    rt = requestAnimationFrame(() => { if (sel) { const k = pages.length ? page / pages.length : 0; panelSize(); paginate(sel); render(Math.floor(k * pages.length)); } });
  }).observe(app);
  // Movimento switched off mid-move: finish everything at once.
  new MutationObserver(() => { if (!moving()) { drag = null; finishAll(); draw(); } }).observe(root, { attributes: true, attributeFilter: ['data-motion'] });

  apply();
  fromHash(false);
  root.dataset.c3dReady = 'true';
  app.dataset.ready = 'true';
}
