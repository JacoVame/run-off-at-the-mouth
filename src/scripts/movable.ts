// Floating panels on a 3D stage that the reader can drag (F4e-6/7, author 2026-12-08: «Il pannello … deve potersi
// muovere con il drag, sia da chiuso che da aperto»). A press that moves less than DRAG px stays a click; a drag never
// clicks. Positions are kept inside the stage and remembered in this browser as fractions of the free space (no
// tracking, localStorage only). Keyboard alternative: Alt+arrows on a focused element of the panel (Shift: larger step).

const DRAG = 6;

/** Drag `panel` by pressing on `handle` (which may be the panel itself). `enabled` gates each press. */
export function dragHandle(
  handle: HTMLElement,
  panel: HTMLElement,
  stage: HTMLElement,
  place: (x: number, y: number) => void,
  done: (dragged: boolean, ev: PointerEvent) => void,
  enabled: (target: Element) => boolean = () => true,
) {
  handle.addEventListener('pointerdown', (ev) => {
    if ((ev.pointerType === 'mouse' && ev.button !== 0) || !enabled(ev.target as Element)) return;
    const b = panel.getBoundingClientRect(), dx = ev.clientX - b.left, dy = ev.clientY - b.top, x0 = ev.clientX, y0 = ev.clientY;
    const id = ev.pointerId;
    let dragged = false;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (!dragged && Math.hypot(e.clientX - x0, e.clientY - y0) < DRAG) return;
      if (!dragged) {
        dragged = true;
        try { handle.setPointerCapture(id); } catch { /* pointer already gone */ }
        panel.classList.add('dragging');
      }
      e.preventDefault();
      const s = stage.getBoundingClientRect();
      place(e.clientX - s.left - dx, e.clientY - s.top - dy);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
      panel.classList.remove('dragging');
      if (dragged) {
        // The click that follows a drag is not a click.
        const swallow = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
        addEventListener('click', swallow, true);
        setTimeout(() => removeEventListener('click', swallow, true), 0);
      }
      done(dragged, e);
    };
    addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  });
}

export interface Movable {
  /** Re-apply the remembered position (after a size change). */
  reapply(): void;
  /** Has the reader moved it (now or on an earlier visit)? */
  moved(): boolean;
  /** Put it there, inside the stage, and remember it. */
  moveTo(x: number, y: number): void;
  /** Forget the reader's position: the panel's own style decides again. */
  reset(): void;
}

/**
 * A panel that sits at its CSS position until the reader moves it, then at the moved position. `key` names the
 * remembered position; `handles` decides which presses can start a drag (default: any press on the panel except on
 * sliders and text fields, which need their own drag). `moved` runs after every change of place.
 */
export function movable(panel: HTMLElement, stage: HTMLElement, key: string,
  handles: (target: Element) => boolean = (t) => !t.closest('input, select, textarea'), moved: () => void = () => {}): Movable {
  let pos: { fx: number; fy: number } | null = null;
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    if (v && Number.isFinite(v.fx) && Number.isFinite(v.fy)) pos = { fx: Math.min(1, Math.max(0, v.fx)), fy: Math.min(1, Math.max(0, v.fy)) };
  } catch { /* none */ }
  function free() {
    const s = stage.getBoundingClientRect(), b = panel.getBoundingClientRect();
    return { W: Math.max(0, s.width - b.width), H: Math.max(0, s.height - b.height) };
  }
  function place(x: number, y: number) {
    const { W, H } = free();
    const cx = Math.max(0, Math.min(W, x)), cy = Math.max(0, Math.min(H, y));
    panel.style.left = cx + 'px'; panel.style.top = cy + 'px'; panel.style.right = 'auto'; panel.style.bottom = 'auto';
    // A stage not laid out yet (hidden, size 0) must not overwrite the remembered fractions.
    pos = { fx: W ? cx / W : pos?.fx ?? 0, fy: H ? cy / H : pos?.fy ?? 0 };
    moved();
  }
  function save() { try { if (pos) localStorage.setItem(key, JSON.stringify({ fx: +pos.fx.toFixed(4), fy: +pos.fy.toFixed(4) })); } catch { /* storage unavailable */ } }
  function reapply() {
    if (!pos) return;
    const s = stage.getBoundingClientRect();
    if (!s.width || !s.height) return; // not laid out yet: the ResizeObserver comes back when it is
    const { W, H } = free(); const p = pos; place(p.fx * W, p.fy * H);
  }
  dragHandle(panel, panel, stage, place, (d) => { if (d) save(); }, handles);
  panel.addEventListener('keydown', (ev) => {
    if (!ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const d = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, number[]>)[ev.key];
    if (!d) return;
    ev.preventDefault(); ev.stopPropagation();
    const s = stage.getBoundingClientRect(), b = panel.getBoundingClientRect(), k = ev.shiftKey ? 64 : 16;
    place(b.left - s.left + d[0] * k, b.top - s.top + d[1] * k);
    save();
  });
  const ro = new ResizeObserver(() => reapply());
  ro.observe(stage); ro.observe(panel);
  reapply();
  return {
    reapply,
    moved: () => pos !== null,
    moveTo: (x, y) => { place(x, y); save(); },
    reset: () => { pos = null; try { localStorage.removeItem(key); } catch { /* storage unavailable */ } },
  };
}
