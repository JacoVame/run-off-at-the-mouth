// Wheel on a paged panel (spec RV28A, G1; author 2026-12-28: «Lo scroll su qualsiasi pannello deve cambiare prima
// pagina e poi sezione, in questo modo si può fare un intera lettura con il solo scroll»). Shared by the Esplora and
// Colophon panels; the essay reader inlines the same rules (src/pages/p/[...slug].astro).
//
// One gesture = one step: wheel events closer than GAP ms are one gesture (a trackpad's inertia included). Down or
// right = forward, up or left = back. Content that scrolls inside the panel scrolls first; a gesture that scrolled
// anything never turns, so the turn waits for a fresh gesture at the edge. Ctrl+wheel (a trackpad pinch, the browser
// zoom) is never taken. What «forward» means (next page, then next section) is the page's `next`/`prev`.

export const WHEEL_GAP = 220;
const MIN_DELTA = 4;

export interface PanelWheelOptions {
  /** Where the wheel is heard. */
  el: HTMLElement;
  next(): void;
  prev(): void;
  /** When false the wheel is left alone (panel closed, a turn running). */
  active?(): boolean;
  /** Wheel over these is not the panel's. */
  ignore?: string;
}

/** Whether `from` or one of its ancestors up to `root` can still scroll by `d` along the axis. */
export function canScroll(from: Element | null, root: Element, d: number, horizontal: boolean): boolean {
  for (let el = from; el; el = el.parentElement) {
    const cs = getComputedStyle(el);
    if (horizontal ? /auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1
                   : /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      const pos = horizontal ? el.scrollLeft : el.scrollTop;
      const max = horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
      if (d > 0 ? pos < max - 1 : pos > 1) return true;
    }
    if (el === root) break;
  }
  return false;
}

export function attachPanelWheel(o: PanelWheelOptions) {
  let gesture = false, scrolled = false, turned = false, timer = 0;
  o.el.addEventListener('wheel', (ev) => {
    if (ev.ctrlKey || (o.active && !o.active())) return;
    const t = ev.target as Element;
    if (o.ignore && t.closest?.(o.ignore)) return;
    let dx = ev.deltaX, dy = ev.deltaY;
    if (ev.shiftKey && !dx) { dx = dy; dy = 0; }
    const horizontal = Math.abs(dx) > Math.abs(dy), d = horizontal ? dx : dy;
    if (!gesture) { gesture = true; scrolled = false; turned = false; }
    clearTimeout(timer);
    timer = window.setTimeout(() => { gesture = false; }, WHEEL_GAP);
    if (turned) { ev.preventDefault(); return; } // the rest of a gesture that turned does not scroll the new page
    if (canScroll(t, o.el, d, horizontal)) { scrolled = true; return; } // native scroll inside the panel
    ev.preventDefault();
    if (scrolled || Math.abs(d) < MIN_DELTA) return;
    turned = true;
    if (d > 0) o.next(); else o.prev();
  }, { passive: false });
}
