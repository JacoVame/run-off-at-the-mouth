// Page curl (F4c-26), shared by the article reader and the Esplora panels (F4c-46). A copy of the page box (the
// leaf) lies over the real one and is clipped along a curved fold; the part beyond the fold is drawn as the back of
// the page, folded over and foreshortened, with cylinder shading and a shadow on the page underneath. Turning
// forward, the real box already shows the next page and the leaf (current page) curls away; turning back, the leaf
// (previous page) uncurls onto it.
// q = how far the turn has gone (0 = not turned, 1 = turned); a drag sets q = distance / page width, so the fold sits
// under the finger or the mouse; release decides by flick speed first, then by position (past half = turn).

export const TURN_MS = 1150;
export const TURN_EASE = 'cubic-bezier(.45, .05, .25, 1)';
const DRAG_EASE = 'cubic-bezier(.3, 0, .3, 1)';
const FORE = 0.7;
const SVGNS = 'http://www.w3.org/2000/svg';
// Flick threshold, in page widths per second, measured over the last FLICK_WINDOW ms before release.
const FLICK = 1.2;
const FLICK_WINDOW = 100;

export type Dir = 1 | -1;

export interface CurlHost {
  /** The box the leaf covers. */
  box: HTMLElement;
  /** Where the overlay goes (default: body). It is position: fixed, so no transformed ancestor. */
  parent?: Element;
  /** A copy of the page that curls: the current page turning forward, the target page turning back. */
  leaf(dir: Dir): HTMLElement;
  /** The leaf is in the document (scroll it to its page here). */
  placed?(leaf: HTMLElement, dir: Dir): void;
  /** Show the target ('to') or the starting ('from') page in the real box. */
  show(which: 'to' | 'from'): void;
  moving(): boolean;
  /** The overlay is gone; `turned` = the turn completed. */
  ended?(turned: boolean): void;
}

interface Parts { under: SVGElement; drop: SVGElement; back: SVGElement; shade: SVGElement; gu: SVGElement; gf: SVGElement }

export interface Curl {
  host: CurlHost; ov: HTMLElement; leaf: HTMLElement; W: number; H: number; dir: Dir; q: number; lead: number;
  parts: Parts; anim: Animation | null; target: 0 | 1; closed: boolean;
}

function el(tag: string, attrs: Record<string, string | number>, parent?: Element) {
  const e = document.createElementNS(SVGNS, tag);
  for (const a in attrs) e.setAttribute(a, String(attrs[a]));
  if (parent) parent.append(e);
  return e;
}

/** Lay the leaf over the box. `lead` = 1 when the top corner leads the fold (drag in the lower half), -1 otherwise. */
export function curlOpen(host: CurlHost, dir: Dir, lead = 1): Curl {
  const r = host.box.getBoundingClientRect();
  const ov = document.createElement('div');
  ov.className = 'reader-curl';
  ov.setAttribute('aria-hidden', 'true');
  ov.inert = true;
  ov.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  const leaf = host.leaf(dir);
  leaf.classList.add('reader-leaf');
  const svg = el('svg', { class: 'reader-fold', width: r.width, height: r.height, viewBox: `0 0 ${r.width} ${r.height}` });
  const defs = el('defs', {}, svg);
  const gu = el('linearGradient', { id: 'rc-under', gradientUnits: 'userSpaceOnUse' }, defs);
  el('stop', { offset: 0, 'stop-color': '#000', 'stop-opacity': 0.38 }, gu);
  el('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0 }, gu);
  const gf = el('linearGradient', { id: 'rc-back', gradientUnits: 'userSpaceOnUse' }, defs);
  ([[0, '#000', 0.34], [0.18, '#000', 0.08], [0.42, '#fff', 0.14], [0.75, '#000', 0.04], [1, '#000', 0.22]] as const).forEach(([o, c, a]) => {
    el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, gf);
  });
  const blur = el('filter', { id: 'rc-blur', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feGaussianBlur', { stdDeviation: 7 }, blur);
  const under = el('path', { fill: 'url(#rc-under)' }, svg);
  const drop = el('path', { fill: '#000', filter: 'url(#rc-blur)' }, svg);
  const back = el('path', { class: 'rc-paper' }, svg);
  const shade = el('path', { fill: 'url(#rc-back)', class: 'rc-shade' }, svg);
  ov.append(leaf, svg);
  (host.parent ?? document.body).append(ov);
  host.placed?.(leaf, dir);
  if (dir > 0) host.show('to');
  const c: Curl = { host, ov, leaf, W: r.width, H: r.height, dir, q: 0, lead, parts: { under, drop, back, shade, gu, gf }, anim: null, target: 1, closed: false };
  curlDraw(c, 0);
  return c;
}

export function curlDraw(c: Curl, q: number) {
  c.q = q;
  c.ov.dataset.q = q.toFixed(3);
  const { W, H } = c, p = c.dir > 0 ? q : 1 - q, s = Math.sin(Math.PI * p);
  const xm = W * (1 - p), t = 0.28 * W * s * c.lead, bow = 0.05 * W * s;
  const xt = Math.min(W, xm + t / 2), xb = Math.min(W, xm - t / 2);
  const N = 12, fold: [number, number][] = [];
  for (let i = 0; i <= N; i++) fold.push([xt + (xb - xt) * (i / N) + bow * Math.sin((Math.PI * i) / N), (H * i) / N]);
  c.ov.dataset.fold = fold[N / 2][0].toFixed(1);
  const pts = (a: [number, number][]) => a.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join(' L ');
  c.leaf.style.clipPath = `polygon(0 0, ${fold.map((v) => `${v[0].toFixed(1)}px ${v[1].toFixed(1)}px`).join(', ')}, 0 ${H}px)`;
  // Fold direction and its normal towards the free edge; corners reflected over the fold and foreshortened.
  const dx = xb - xt, dy = H, len = Math.hypot(dx, dy), nx = dy / len, ny = -dx / len;
  const corner = (cx: number, cy: number) => {
    const d = Math.max(0, (cx - xt) * nx + cy * ny);
    return [cx - (1 + FORE) * d * nx, cy - (1 + FORE) * d * ny, d];
  };
  const ct = corner(W, 0), cb = corner(W, H);
  const flap = `M ${pts(fold)} L ${cb[0].toFixed(1)} ${cb[1].toFixed(1)} L ${ct[0].toFixed(1)} ${ct[1].toFixed(1)} Z`;
  const mx = fold[N / 2][0], my = H / 2, reach = Math.max(1, (FORE * (ct[2] + cb[2])) / 2), a = Math.pow(s, 0.6);
  const P = c.parts;
  P.back.setAttribute('d', flap);
  P.shade.setAttribute('d', flap);
  P.drop.setAttribute('d', flap);
  P.drop.setAttribute('transform', `translate(${(-nx * 6).toFixed(1)} ${(-ny * 6 + 3).toFixed(1)})`);
  P.drop.setAttribute('opacity', (0.32 * a).toFixed(3));
  P.gf.setAttribute('x1', String(mx)); P.gf.setAttribute('y1', String(my));
  P.gf.setAttribute('x2', (mx - nx * reach).toFixed(1)); P.gf.setAttribute('y2', (my - ny * reach).toFixed(1));
  P.under.setAttribute('d', `M ${pts(fold)} L ${W + 2} ${H} L ${W + 2} 0 Z`);
  P.under.setAttribute('opacity', a.toFixed(3));
  P.gu.setAttribute('x1', String(mx)); P.gu.setAttribute('y1', String(my));
  P.gu.setAttribute('x2', (mx + nx * 0.16 * W).toFixed(1)); P.gu.setAttribute('y2', (my + ny * 0.16 * W).toFixed(1));
}

/** Play the curl from its current q to `to` (1 = turn, 0 = back). The clock is a WAAPI animation on the overlay, so
 *  timing and easing are inspectable and the motion control can finish it at once. */
export function curlRun(c: Curl, to: 0 | 1, ms = TURN_MS, ease = TURN_EASE) {
  if (!c.host.moving()) { curlDraw(c, to); return curlClose(c, to === 1); }
  const q0 = c.q;
  c.target = to;
  const anim = c.ov.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ms, easing: ease, fill: 'forwards' });
  c.anim = anim;
  const tick = () => {
    if (c.anim !== anim) return;
    const pr = anim.effect?.getComputedTiming().progress;
    if (pr != null) curlDraw(c, q0 + (to - q0) * pr);
    requestAnimationFrame(tick);
  };
  tick();
  anim.finished.then(() => curlClose(c, to === 1), () => curlClose(c, to === 1));
}

export function curlClose(c: Curl, turned: boolean) {
  if (c.closed) return;
  c.closed = true;
  c.anim = null;
  if (c.dir < 0 && turned) c.host.show('to');
  if (c.dir > 0 && !turned) c.host.show('from');
  c.ov.remove();
  c.host.ended?.(turned);
}

/** End an open curl at once and synchronously (motion switched off, or a new turn): where it was going if it is
 *  playing, where it is closer to if it is held by a drag. */
export function curlEndNow(c: Curl) {
  const t = c.anim ? c.target : c.q > 0.5 ? 1 : 0;
  c.anim?.finish();
  curlDraw(c, t);
  curlClose(c, t === 1);
}

// ---- Drag-follow

export interface CurlDrag { c: Curl; samples: { t: number; q: number }[] }

export function dragFollow(d: CurlDrag, dx: number) {
  const q = Math.max(0, Math.min(1, (dx * -d.c.dir) / d.c.W));
  curlDraw(d.c, q);
  d.samples.push({ t: performance.now(), q });
  if (d.samples.length > 12) d.samples.shift();
}

function flickSpeed(samples: CurlDrag['samples']) {
  const now = performance.now(), last = samples[samples.length - 1];
  if (!last || now - last.t > FLICK_WINDOW) return 0;
  // Position at the start of the window, interpolated between the samples around it (a pause before the window must
  // not dilute the speed inside it).
  const t0 = now - FLICK_WINDOW;
  let q0 = samples[0].q, s0 = samples[0].t;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    if (b.t >= t0) { const k = b.t > a.t ? Math.max(0, Math.min(1, (t0 - a.t) / (b.t - a.t))) : 1; q0 = a.q + (b.q - a.q) * k; s0 = Math.max(a.t, t0); break; }
    q0 = b.q; s0 = b.t;
  }
  const dt = (last.t - s0) / 1000;
  return dt > 0.008 ? (last.q - q0) / dt : 0;
}

/** Release (author 2026-12-07): the speed of the last FLICK_WINDOW ms decides before the position does. A finger that
 *  stops before lifting has no speed, so a held drag still follows the half-page rule. */
export function dragRelease(d: CurlDrag) {
  const v = flickSpeed(d.samples);
  const turn = v > FLICK ? true : v < -FLICK ? false : d.c.q > 0.5;
  const rest = Math.abs((turn ? 1 : 0) - d.c.q);
  let ms = TURN_MS * 0.6 * rest;
  if (Math.abs(v) > FLICK) ms = Math.min(ms, (rest / Math.abs(v)) * 1000 * 1.6);
  curlRun(d.c, turn ? 1 : 0, Math.max(180, ms), DRAG_EASE);
}
