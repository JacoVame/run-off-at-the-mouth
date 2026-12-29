// Camera input shared by the 3D scenes (spec F4c, second revision, block G): gestures (F4c-48), the view pad and keys
// that replace every gesture with a single pointer or the keyboard (F4c-49, WCAG 2.2 SC 2.5.7 and 2.5.1), and zoom
// towards a point. The page owns the view state and the camera; this module only changes the state and asks the page
// to place the camera: `follow` for continuous input (no tween), `step` for buttons and keys (tween).
//
// Mouse: left drag pans, middle drag rotates (horizontal) and tilts (vertical); wheel zooms ('always') or only with
// Ctrl ('ctrl': pages that scroll, where the wheel must keep scrolling; a trackpad pinch arrives as Ctrl+wheel).
// Touch: two fingers pinch = zoom towards their midpoint, twist = rotate, move up/down together = tilt; one finger pans
// ('one') or is left to the page, which scrolls ('two', author 2026-12-07 for the home). No roll. Past DRAG px a
// gesture is a drag: the click that follows it does not select a cube; a tap or a click still does.
import { movable } from './movable';
import { ISO } from './engine3d';

export interface ViewState { rot: number; tiltOff: number; zoom: number; panX: number; panY: number }
export interface ViewLimits { zmin: number; zmax: number; tmin: number; tmax: number }
export interface ViewInputOptions {
  stage: HTMLElement;
  svg: SVGSVGElement;
  /** The view pad (`.x3d-pad`), with `[data-cam]` buttons and a `.x3d-pad-toggle`. */
  pad: HTMLElement | null;
  v: ViewState;
  lim: ViewLimits;
  /** Client point the camera focus projects to with no pan (zoom keeps the point under the pointer still). */
  centre(): { x: number; y: number };
  follow(): void;
  step(): void;
  touch: 'one' | 'two';
  wheel: 'always' | 'ctrl';
  /** Wheel over these is not the scene's (floating panels). */
  wheelIgnore?: string;
  /** Where the scene's keys are heard (default: the SVG, whose cubes take focus). */
  keys?: HTMLElement;
  /** After the pad opens or closes. */
  padToggled?(open: boolean): void;
  /** What a one-pointer drag does (default 'pan'). With 'orbit' (CHI3D-E examples, author 2026-12-13: rotate and tilt
   *  by mouse and touch, no sliders): left drag or one finger orbits, Shift+drag or right drag pans, and two fingers
   *  pan with their midpoint instead of tilting. */
  primary?: 'pan' | 'orbit';
}

const DRAG = 6, ROT_PX = 0.35, TILT_PX = 0.25;
const PAN_STEP = 60, ROT_STEP = 15, TILT_STEP = 5, ZOOM_STEP = 1.25;

export function attachViewInput(o: ViewInputOptions) {
  const { stage, svg, pad, v, lim } = o;
  const tilt = (t: number) => Math.min(lim.tmax - ISO, Math.max(lim.tmin - ISO, t));

  function zoomAt(z: number, clientX: number, clientY: number) {
    const z0 = v.zoom, z1 = Math.min(lim.zmax, Math.max(lim.zmin, z));
    if (z1 === z0) return;
    const c = o.centre(), px = clientX - c.x, py = clientY - c.y;
    v.panX = px - (px - v.panX) * (z1 / z0); v.panY = py - (py - v.panY) * (z1 / z0);
    v.zoom = z1;
    o.follow();
  }

  /** One step of a pad button or a key. Returns false for an unknown step. */
  function step(k: string) {
    if (k === 'left') v.panX -= PAN_STEP; else if (k === 'right') v.panX += PAN_STEP;
    else if (k === 'up') v.panY -= PAN_STEP; else if (k === 'down') v.panY += PAN_STEP;
    else if (k === 'rot-') v.rot -= ROT_STEP; else if (k === 'rot+') v.rot += ROT_STEP;
    else if (k === 'tilt-') v.tiltOff = tilt(v.tiltOff - TILT_STEP);
    else if (k === 'tilt+') v.tiltOff = tilt(v.tiltOff + TILT_STEP);
    else if (k === 'zin') v.zoom = Math.min(lim.zmax, v.zoom * ZOOM_STEP);
    else if (k === 'zout') v.zoom = Math.max(lim.zmin, v.zoom / ZOOM_STEP);
    else return false;
    o.step();
    return true;
  }

  // ---- View pad: closed = a 3rem circle, open = a 3x3 grid (F4c-49).
  function togglePad(force?: boolean) {
    if (!pad) return;
    const open = force ?? pad.classList.contains('closed');
    pad.classList.toggle('closed', !open);
    const t = pad.querySelector<HTMLButtonElement>('.x3d-pad-toggle')!;
    t.setAttribute('aria-expanded', String(open));
    o.padToggled?.(open);
    (open ? pad.querySelector<HTMLButtonElement>('[data-cam="up"]')! : t).focus({ preventScroll: true });
  }
  // F4e-6: the pad can be dragged, closed or open (a press that moves is a drag, not a button press).
  if (pad) movable(pad, stage, 'x3d-pad:' + location.pathname);
  pad?.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-cam], [data-act="pad"]');
    if (!b) return;
    if (b.dataset.cam) step(b.dataset.cam); else togglePad();
  });

  // ---- Keys on the scene (the SVG or a focused cube): Shift+arrows pan (plain arrows move between cubes), Q/E rotate,
  // R/F tilt, +/- zoom.
  ((o.keys ?? svg) as HTMLElement).addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const arrows: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const keys: Record<string, string> = { q: 'rot-', e: 'rot+', r: 'tilt-', f: 'tilt+', '+': 'zin', '=': 'zin', '-': 'zout' };
    const k = ev.shiftKey && arrows[ev.key] ? arrows[ev.key] : keys[ev.key.toLowerCase()];
    if (k && step(k)) { ev.preventDefault(); ev.stopPropagation(); }
  }, true);

  // ---- Wheel.
  stage.addEventListener('wheel', (ev) => {
    if (o.wheelIgnore && (ev.target as Element).closest(o.wheelIgnore)) return;
    if (o.wheel === 'ctrl' && !ev.ctrlKey) return;
    ev.preventDefault();
    zoomAt(v.zoom * Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0015)), ev.clientX, ev.clientY);
  }, { passive: false });

  // ---- Pointer gestures.
  const ptrs = new Map<number, { x: number; y: number; x0: number; y0: number; touch: boolean }>();
  const orbitFirst = o.primary === 'orbit';
  let mode: 'pan' | 'orbit' | null = null, two: { d: number; a: number; mx: number; my: number; z: number } | null = null, gestured = false;
  const pair = () => { const [p, q] = [...ptrs.values()]; return { d: Math.hypot(p.x - q.x, p.y - q.y), a: Math.atan2(q.y - p.y, q.x - p.x), mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2 }; };
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0 && ev.button !== 1 && !(orbitFirst && ev.button === 2)) return;
    if (ev.button === 1) ev.preventDefault(); // no autoscroll
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, touch: ev.pointerType !== 'mouse' });
    const mouse = ev.pointerType === 'mouse';
    if (orbitFirst) mode = ev.button === 2 || ev.shiftKey ? 'pan' : 'orbit';
    else mode = mouse && ev.button === 1 ? 'orbit' : 'pan';
    if (ptrs.size === 2) { const f = pair(); two = { d: f.d, a: f.a, mx: f.mx, my: f.my, z: v.zoom }; gestured = true; }
  });
  svg.addEventListener('pointermove', (ev) => {
    const p = ptrs.get(ev.pointerId);
    if (!p) return;
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    p.x = ev.clientX; p.y = ev.clientY;
    if (ptrs.size === 2 && two) {
      const f = pair();
      let da = ((f.a - two.a) * 180) / Math.PI;
      if (da > 180) da -= 360; if (da < -180) da += 360;
      v.rot -= da; two.a = f.a;
      if (orbitFirst) { v.panX += f.mx - two.mx; v.panY += f.my - two.my; }
      else v.tiltOff = tilt(v.tiltOff + (f.my - two.my) * TILT_PX);
      two.mx = f.mx; two.my = f.my;
      const z = two.d > 0 ? Math.min(lim.zmax, Math.max(lim.zmin, two.z * (f.d / two.d))) : v.zoom;
      if (z !== v.zoom) zoomAt(z, f.mx, f.my); else o.follow();
      return;
    }
    if (ptrs.size !== 1 || (p.touch && o.touch === 'two')) return; // one finger belongs to the page
    if (!gestured && Math.hypot(ev.clientX - p.x0, ev.clientY - p.y0) < DRAG) return;
    if (!gestured) { gestured = true; stage.classList.add('dragging'); }
    if (mode === 'orbit') { v.rot -= dx * ROT_PX; v.tiltOff = tilt(v.tiltOff + dy * TILT_PX); }
    else { v.panX += dx; v.panY += dy; }
    o.follow();
  });
  const lift = (ev: PointerEvent) => {
    if (!ptrs.delete(ev.pointerId)) return;
    if (ptrs.size < 2) two = null;
    if (!ptrs.size) { mode = null; stage.classList.remove('dragging'); setTimeout(() => { gestured = false; }, 0); } // the click after a drag is not a tap
  };
  // RV28A (finding EX-F2, 2026-12-28): a drag released outside the SVG (over a panel, a button, another window) never
  // fired pointerup here, so `gestured` stayed true and every later cube click was taken for the end of a drag. The
  // release is heard on the whole window (capture, so a handler that stops propagation cannot hide it), and losing the
  // window drops every pointer. No pointer capture: it would retarget the click away from the cube under the pointer.
  addEventListener('pointerup', lift, true); addEventListener('pointercancel', lift, true);
  addEventListener('blur', () => { for (const id of [...ptrs.keys()]) lift({ pointerId: id } as PointerEvent); });
  svg.addEventListener('auxclick', (ev) => { if (ev.button === 1) ev.preventDefault(); });
  if (orbitFirst) svg.addEventListener('contextmenu', (ev) => ev.preventDefault()); // right drag pans
  // With one finger left to the page, two fingers must not scroll it or zoom it.
  if (o.touch === 'two') svg.addEventListener('touchmove', (ev) => { if (ev.touches.length > 1 && ev.cancelable) ev.preventDefault(); }, { passive: false });

  return { zoomAt, step, togglePad, gestured: () => gestured };
}
