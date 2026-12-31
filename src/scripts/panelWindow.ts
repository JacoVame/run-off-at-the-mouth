// One set of controls for every reading panel (spec RV31C; author 2026-12-31: «Tutti i pannelli di tutte le sezioni del
// sito devono potersi spostare, chiudere e massimizzare per facilitare la lettura»): a handle that moves the panel,
// «maximize» and the page's own «close», in one bar. Moving (drag, arrows, memory) is movable.ts; styles in
// src/styles/panelWindow.css. What opens and closes a panel stays with its page, which calls `restore()` when it closes.
import { movable, type Movable, type MovableOptions } from './movable';

/** A shorter move than this (px) does not look like one. */
const NEAR = 24;
/** The next corner of the free space (W × H), clockwise from the nearest one (WCAG 2.2, 2.5.7: a press instead of a
 *  drag). Along an axis with almost no room two corners are the same place: a corner this near is skipped, and where all
 *  are the panel goes to the farthest. `foot` = the room left under the two lower corners. */
export function nextCorner(x: number, y: number, W: number, H: number, m = 8, foot = m): [number, number] {
  const x0 = Math.min(m, W / 2), y0 = Math.min(m, H / 2), x1 = W - x0, y1 = Math.max(y0, H - foot);
  const corners: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], far = (c: [number, number]) => Math.hypot(c[0] - x, c[1] - y);
  const here = corners.reduce((best, c, i) => (far(c) < far(corners[best]) ? i : best), 0), next = [1, 2, 3].map((k) => corners[(here + k) % 4]);
  return next.find((c) => far(c) >= NEAR) ?? next.reduce((a, c) => (far(c) > far(a) ? c : a));
}

export interface PanelWindowOptions extends Omit<MovableOptions, 'active'> {
  panel: HTMLElement;
  /** The panel never leaves it. */
  stage: HTMLElement;
  /** Where its place is remembered (localStorage). */
  key: string;
  /** The page's own close button: it joins the bar and keeps its handler. */
  close: HTMLButtonElement;
  /** For the Italian names: «la scheda» + «la», «i pannelli» + «li». */
  noun: string; pronoun: string;
  /** An existing row for the controls; without it a bar is added at the top of the panel. */
  bar?: HTMLElement;
  /** Which presses can start a drag (default: only the handle). */
  handles?(target: Element): boolean;
  /** Runs after every change of place, also during a drag. */
  moved?(): void;
  /** Runs after it was maximized or restored. */
  resized?(on: boolean): void;
  /** Distance of the corners from the stage's edge, px. */
  margin?: number;
  /** Room left under the lower corners for the controls that stand there, px (default: `margin`). */
  foot?(): number;
  /** While false the panel is not a floating panel (closed, or part of the page). */
  open?(): boolean;
  /** The page already keeps the focus inside (a modal dialog). */
  modal?: boolean;
}

export interface PanelWindow {
  move: Movable;
  grip: HTMLButtonElement;
  maxed(): boolean;
  /** Back from maximized, if it was: to call before the panel closes, so that the focus can go back to the page. */
  restore(): void;
}

const ICON = { max: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', min: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' };

export function panelWindow(o: PanelWindowOptions): PanelWindow {
  const { panel, stage, close } = o, root = document.documentElement, header = document.querySelector<HTMLElement>('header.site');
  const button = (cls: string) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-btn ' + cls; return b; };
  const grip = button('pw-grip'), max = button('pw-max');
  grip.textContent = '⠿';
  grip.setAttribute('aria-label', `Sposta ${o.noun}: un tocco ${o.pronoun} porta all'angolo successivo, oppure frecce della tastiera`);
  grip.title = 'Trascina, o tocca per cambiare angolo';
  const bar = o.bar ?? document.createElement('div');
  bar.classList.add('pw-bar');
  close.classList.add('pw-btn');
  if (!o.bar) { bar.append(close); panel.prepend(bar); }
  bar.prepend(grip);
  close.before(max);
  panel.classList.add('pw-panel');

  let on = false;
  const move = movable(panel, stage, o.key, o.handles ?? ((t) => !!t.closest('.pw-grip')), o.moved, {
    active: () => !on && (!o.open || o.open()), home: o.home, lift: o.lift, settled: o.settled,
  });
  // The click that ends a drag never arrives (movable.ts), so this one is a press; Enter and Space too.
  grip.addEventListener('click', () => {
    const b = panel.getBoundingClientRect();
    o.lift?.(); // it may change the size of the panel and of its stage
    const n = panel.getBoundingClientRect(), s = stage.getBoundingClientRect();
    move.moveTo(...nextCorner(b.left - s.left, b.top - s.top, Math.max(0, s.width - n.width), Math.max(0, s.height - n.height), o.margin, o.foot?.()));
  });

  // ---- Maximized: the window under the site's header. The page behind can be neither reached nor scrolled.
  let quiet: Element[] = [];
  function isolate() {
    for (let e: Element = panel; e !== document.body && e.parentElement; e = e.parentElement) for (const x of e.parentElement.children) {
      if (x === e || x === header || x.hasAttribute('inert')) continue;
      x.setAttribute('inert', ''); quiet.push(x);
    }
  }
  const under = () => root.style.setProperty('--pw-top', `${Math.max(0, header?.getBoundingClientRect().bottom ?? 0)}px`);
  function label() {
    const t = `${on ? 'Ripristina' : 'Massimizza'} ${o.noun}`;
    max.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? ICON.min : ICON.max}" /></svg>`;
    max.setAttribute('aria-label', t); max.title = t;
  }
  function set(to: boolean) {
    if (on === to) return;
    on = to;
    if (on) {
      under();
      root.classList.toggle('pw-gutter', innerWidth > root.clientWidth); // the scroll bar's room stays: nothing shifts
      if (!panel.contains(document.activeElement)) max.focus({ preventScroll: true });
      if (!o.modal) isolate();
      addEventListener('resize', under);
      addEventListener('keydown', escape, true);
    } else {
      for (const x of quiet) x.removeAttribute('inert');
      quiet = [];
      removeEventListener('resize', under);
      removeEventListener('keydown', escape, true);
    }
    root.classList.toggle('pw-max', on);
    panel.classList.toggle('pw-on', on);
    label();
    if (!on) move.reapply();
    o.resized?.(on);
  }
  /** Before the page's own Escape: the first press restores, the next one closes. */
  function escape(ev: KeyboardEvent) {
    if (ev.key !== 'Escape') return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    set(false);
  }
  max.addEventListener('click', () => set(!on));
  label();
  return { move, grip, maxed: () => on, restore: () => set(false) };
}
