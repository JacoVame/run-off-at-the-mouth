// Figure zoom (F4e-17/18, author 2026-12-08: «un button lente +/- per lo zoom a pagina intera, modale»).
// Each figure with pictures gets a magnifier button that opens a full-page modal <dialog>: − / + change the scale,
// the picture pans with scrollbars, the wheel, a drag or the arrow keys. Esc, the close button or a click on the
// backdrop close it, and focus returns to the button. No copy blocking (F4a-7, confirmed by the author on
// 2026-12-08): the modal simply offers no download and no link to the original file, and shows the licence.

const SCALES = [1, 1.5, 2, 3, 4];
const ICON = (plus: boolean) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7 10h6${plus ? 'M10 7v6' : ''}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

export function figZoom(scope: HTMLElement) {
  // A picture placed straight in the text (no figure, no paragraph) gets a box to hold its button.
  scope.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    const p = img.parentElement!;
    if (img.closest('figure, a') || (p.tagName === 'P' && p.children.length === 1)) return;
    const box = document.createElement('div');
    box.className = 'fz-wrap';
    p.insertBefore(box, img);
    box.appendChild(img);
  });
  const targets = [...scope.querySelectorAll<HTMLElement>('figure, p, .fz-wrap')].filter((el) =>
    el.tagName === 'FIGURE' ? !!el.querySelector('img, svg') : el.children.length === 1 && el.firstElementChild!.tagName === 'IMG',
  );
  if (!targets.length) return;

  const lic = document.querySelector<HTMLAnchorElement>('.license a[rel~="license"]');
  const dlg = document.createElement('dialog');
  dlg.className = 'fz';
  dlg.setAttribute('aria-label', 'Figura ingrandita');
  dlg.innerHTML =
    '<div class="fz-bar">' +
    `<button type="button" class="fz-btn" data-fz="-" aria-label="Riduci" title="Riduci">${ICON(false)}</button>` +
    '<output class="fz-pct" aria-live="polite">100%</output>' +
    `<button type="button" class="fz-btn" data-fz="+" aria-label="Ingrandisci" title="Ingrandisci">${ICON(true)}</button>` +
    '<button type="button" class="fz-btn fz-close" data-fz="x" aria-label="Chiudi" title="Chiudi (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
    '</div><div class="fz-view" tabindex="0" data-nomenu><div class="fz-stage"></div></div>' +
    '<p class="fz-cap"></p>' +
    (lic ? `<p class="fz-lic">© Jacob Vame · <a rel="license" href="${lic.href}">${lic.textContent}</a></p>` : '');
  document.body.appendChild(dlg);
  const view = dlg.querySelector<HTMLElement>('.fz-view')!;
  const stage = dlg.querySelector<HTMLElement>('.fz-stage')!;
  const pct = dlg.querySelector<HTMLOutputElement>('.fz-pct')!;
  const cap = dlg.querySelector<HTMLElement>('.fz-cap')!;
  const minus = dlg.querySelector<HTMLButtonElement>('[data-fz="-"]')!;
  const plus = dlg.querySelector<HTMLButtonElement>('[data-fz="+"]')!;
  let si = 0, base = 0, opener: HTMLElement | null = null;

  function apply(keepCentre: boolean) {
    const cx = (view.scrollLeft + view.clientWidth / 2) / Math.max(1, stage.offsetWidth);
    const cy = (view.scrollTop + view.clientHeight / 2) / Math.max(1, stage.offsetHeight);
    stage.style.width = Math.round(base * SCALES[si]) + 'px';
    pct.value = Math.round(SCALES[si] * 100) + '%';
    minus.disabled = si === 0;
    plus.disabled = si === SCALES.length - 1;
    if (keepCentre) {
      view.scrollLeft = cx * stage.offsetWidth - view.clientWidth / 2;
      view.scrollTop = cy * stage.offsetHeight - view.clientHeight / 2;
    }
  }
  function zoom(d: number) {
    const n = Math.max(0, Math.min(SCALES.length - 1, si + d));
    if (n !== si) { si = n; apply(true); }
  }
  function open(fig: HTMLElement, btn: HTMLElement) {
    opener = btn;
    const clone = fig.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.fz-open, figcaption').forEach((e) => e.remove());
    // Undo the reader's fitting: the modal shows the picture at its own proportions.
    [clone, ...clone.querySelectorAll<HTMLElement>('*')].forEach((e) => {
      e.removeAttribute('id'); e.removeAttribute('data-pk');
      if (e.style) { e.style.maxHeight = ''; e.style.overflow = ''; e.style.breakInside = ''; }
    });
    // Keep the essay's own styles (plots are coloured by its classes).
    const essay = fig.closest('.essay');
    const wrap = document.createElement('div');
    wrap.className = (essay ? essay.className + ' ' : '') + 'prose fz-body';
    wrap.appendChild(clone);
    stage.replaceChildren(wrap);
    const fc = fig.querySelector('figcaption'), img = fig.querySelector('img');
    cap.textContent = (fc?.textContent || img?.alt || '').trim();
    cap.hidden = !cap.textContent;
    dlg.showModal();
    // Scale 1 = the whole picture in the window.
    si = 0;
    stage.style.width = view.clientWidth + 'px';
    const h = stage.offsetHeight;
    base = h > view.clientHeight ? (view.clientWidth * view.clientHeight) / h : view.clientWidth;
    apply(false);
    view.scrollTo(0, 0);
    view.focus();
  }
  dlg.addEventListener('close', () => { stage.replaceChildren(); opener?.focus(); });
  dlg.addEventListener('click', (e) => {
    const t = e.target as Element;
    const b = t.closest<HTMLElement>('[data-fz]');
    if (b) { const k = b.dataset.fz; if (k === 'x') dlg.close(); else zoom(k === '+' ? 1 : -1); return; }
    if (t === dlg) dlg.close(); // the backdrop
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom(1); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoom(-1); }
    else if (e.key === '0') { e.preventDefault(); si = 0; apply(false); }
    e.stopPropagation(); // the reader's page keys stay out of the modal
  });
  // Drag to pan with the mouse (touch pans natively).
  let pan: { x: number; y: number; l: number; t: number } | null = null;
  view.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    pan = { x: e.clientX, y: e.clientY, l: view.scrollLeft, t: view.scrollTop };
    view.classList.add('panning');
  });
  addEventListener('pointermove', (e) => { if (pan) { view.scrollLeft = pan.l - (e.clientX - pan.x); view.scrollTop = pan.t - (e.clientY - pan.y); } });
  addEventListener('pointerup', () => { pan = null; view.classList.remove('panning'); });
  addEventListener('resize', () => { if (dlg.open) { stage.style.width = view.clientWidth + 'px'; const h = stage.offsetHeight; base = h > view.clientHeight ? (view.clientWidth * view.clientHeight) / h : view.clientWidth; apply(false); } });

  for (const fig of targets) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fz-open';
    b.setAttribute('aria-label', 'Ingrandisci la figura');
    b.title = 'Ingrandisci';
    b.innerHTML = ICON(true);
    b.addEventListener('click', () => open(fig, b));
    fig.classList.add('fz-fig');
    fig.prepend(b);
  }
}

/** Put each magnifier on the top-right corner of its picture (figures with one picture; others keep the box corner). */
export function pinZoom(scope: HTMLElement) {
  scope.querySelectorAll<HTMLElement>('.fz-fig > .fz-open').forEach((b) => {
    const fig = b.parentElement!, pics = fig.querySelectorAll('img, svg:not(.fz-open svg)');
    b.style.right = ''; b.style.top = '';
    if (pics.length !== 1) return;
    const pr = pics[0].getBoundingClientRect(), fr = fig.getBoundingClientRect();
    if (!pr.width) return;
    b.style.right = Math.max(6, Math.round(fr.right - pr.right + 6)) + 'px';
    b.style.top = Math.max(6, Math.round(pr.top - fr.top + 6)) + 'px';
  });
}
