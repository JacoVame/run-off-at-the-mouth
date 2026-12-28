// CHI6 · the staff of /chi/oltre/ (spec docs/spec/CHI6-seconda-pagina.md). Progressive: the SVG and the text are in
// the HTML; this makes each note a button (Tab, Enter/Space, click), shows the chosen entry in the panel and plays
// its line's pitch. Sound only on the reader's action (CHI6-7, D5): the AudioContext is created on the first press.
const notes = [...document.querySelectorAll<SVGGElement>('[data-pg-note]')];
const panel = document.querySelector<HTMLElement>('[data-pg-panel]');
const play = document.querySelector<HTMLButtonElement>('[data-pg-play]');

/** Tone level: modest, under the music player (FA-7 lowers tracks to −16 LUFS), scaled by the site's volume (D5):
 *  RV28A's knob keeps it in localStorage `audio-vol` (0–1, absent = 1) and fires `site-volume` on window on change. */
const GAIN = 0.16;
const level = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1; };
let volume = 1;
try { const v = localStorage.getItem('audio-vol'); if (v !== null) volume = level(v); } catch { /* none */ }
window.addEventListener('site-volume', (e) => { volume = level((e as CustomEvent).detail); });
let ctx: AudioContext | null = null;
function tone(hz: number, seconds: number) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (volume <= 0) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle';
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(GAIN * volume, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + seconds + 0.05);
  } catch { /* no audio: the panel still shows the entry */ }
}

function show(n: SVGGElement) {
  for (const m of notes) m.setAttribute('aria-pressed', String(m === n));
  if (!panel) return;
  const d = n.dataset;
  panel.replaceChildren();
  const p = (cls: string, text: string) => { const e = document.createElement('p'); if (cls) e.className = cls; e.textContent = text; panel.appendChild(e); return e; };
  p('pg-k', [d.sec, d.group].filter(Boolean).join(' · '));
  p('pg-t', d.title ?? '');
  if (d.when) p('pg-k', d.when);
  if (d.sum) p('', d.sum);
  if (d.link) { const a = document.createElement('a'); a.href = d.link; a.textContent = d.link.replace(/^https:\/\//, ''); p('', '').appendChild(a); }
}
function choose(n: SVGGElement, sound = true) {
  show(n);
  if (sound) tone(Number(n.dataset.hz), n.dataset.line === '1' ? 0.35 : 0.6);
}

for (const n of notes) {
  n.setAttribute('role', 'button');
  n.setAttribute('tabindex', '0');
  n.setAttribute('aria-pressed', 'false');
  n.setAttribute('aria-label', n.dataset.label ?? '');
  n.addEventListener('click', () => choose(n));
  n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(n); } });
}

// «Suona»: the whole piece, left to right; a second press stops it.
let run = 0;
play?.addEventListener('click', async () => {
  const me = ++run;
  if (play.getAttribute('aria-pressed') === 'true') { play.setAttribute('aria-pressed', 'false'); play.textContent = '▶ Suona'; return; }
  play.setAttribute('aria-pressed', 'true');
  play.textContent = '■ Ferma';
  for (const n of notes) {
    if (me !== run) return;
    choose(n);
    n.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    await new Promise((r) => setTimeout(r, n.dataset.line === '1' && n.classList.contains('pg-point') ? 160 : 280));
  }
  if (me === run) { play.setAttribute('aria-pressed', 'false'); play.textContent = '▶ Suona'; }
});
