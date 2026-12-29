// CHI6 · the piano bar of /chi/oltre/ (spec docs/spec/CHI6-seconda-pagina.md). Progressive: the SVG and the text are in
// the HTML; this makes each note a button (Tab, Enter/Space, click), lights the section of the note under the pointer,
// shows the chosen entry in the panel and plays the theme grown from the bar. Sound only on the reader's action
// (CHI6-7, D5): the AudioContext is created, and the theme downloaded, on the first press.
import { theremin, vibrafono } from '../lib/chi/timbri';

interface Voce { section: string; sec: string; title: string; group?: string; whenText?: string; summary?: string; link?: string }
const svg = document.querySelector<SVGSVGElement>('.pg-staff');
const notes = [...document.querySelectorAll<SVGGElement>('[data-pg-note]')];
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-pg-sec]')];
const panel = document.querySelector<HTMLElement>('[data-pg-panel]');
const play = document.querySelector<HTMLButtonElement>('[data-pg-play]');
const barOut = document.querySelector<HTMLElement>('[data-pg-bar]');
const box = document.querySelector<HTMLElement>('.pg-scroll');
const num = (n: SVGGElement, k: string) => Number(n.dataset[k]);
const sections = (n: SVGGElement) => n.dataset.sec!.split(' ');

/** Level: under the music player (FA-7 lowers tracks to −16 LUFS), scaled by the site's volume (D5): RV28A's knob keeps
 *  it in localStorage `audio-vol` (0–1, absent = 1) and fires `site-volume` on window on change. */
const GAIN = 0.55;
const level = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1; };
let volume = 1;
try { const v = localStorage.getItem('audio-vol'); if (v !== null) volume = level(v); } catch { /* none */ }
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let input: AudioNode | null = null;
window.addEventListener('site-volume', (e) => { volume = level((e as CustomEvent).detail); if (ctx && master) master.gain.setTargetAtTime(GAIN * volume, ctx.currentTime, 0.02); });

const RATE = 32000;
const voices = new Map<string, AudioBuffer>();
function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = GAIN * volume;
    const comp = ctx.createGain();
    // A small room: 1.1 s of decaying noise from a fixed seed.
    const sr = ctx.sampleRate; // a convolver only takes the context's own rate
    const room = ctx.createBuffer(2, Math.floor(sr * 1.1), sr), wet = ctx.createGain(), conv = ctx.createConvolver();
    let seed = 11;
    for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741824 - 1) * Math.exp(-i / (sr * 0.22)); } }
    conv.buffer = room; wet.gain.value = 0.2;
    comp.connect(master); comp.connect(conv).connect(wet).connect(master); master.connect(ctx.destination);
    input = comp;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
/** One note: the theremin for the melody (the top of the right hand), the vibraphone for everything under it. */
function sound(n: SVGGElement) {
  const c = audio();
  if (volume <= 0) return;
  const hz = num(n, 'hz'), top = 'top' in n.dataset, id = `${top}${hz}`;
  let b = voices.get(id);
  if (!b) { const s = top ? theremin(hz, RATE, 1.1) : vibrafono(hz, RATE, 1.8); b = c.createBuffer(1, s.length, RATE); b.copyToChannel(s, 0); voices.set(id, b); }
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = b;
  g.gain.value = 0.5 * num(n, 'touch') ** 0.5;
  src.connect(g).connect(input!);
  src.start();
}

function light(id: string | null) {
  svg?.classList.toggle('pg-lit', !!id);
  for (const n of notes) n.classList.toggle('on', !!id && sections(n).includes(id));
  for (const t of tabs) t.classList.toggle('on', t.dataset.pgSec === id);
}
let pinned: string | null = null;
const pin = (id: string | null) => { pinned = id; for (const t of tabs) t.setAttribute('aria-pressed', String(t.dataset.pgSec === id)); light(id); };

function show(n: SVGGElement) {
  for (const m of notes) m.setAttribute('aria-pressed', String(m === n));
  if (!panel) return;
  panel.replaceChildren();
  const p = (cls: string, text: string) => { const e = document.createElement('p'); if (cls) e.className = cls; e.textContent = text; panel.appendChild(e); return e; };
  for (const v of JSON.parse(n.dataset.voci!) as Voce[]) {
    p('pg-k', [v.sec, v.group].filter(Boolean).join(' · '));
    p('pg-t', v.title);
    if (v.whenText) p('pg-k', v.whenText);
    if (v.summary) p('', v.summary);
    if (v.link) { const a = document.createElement('a'); a.href = v.link; a.textContent = v.link.replace(/^https:\/\//, ''); p('', '').appendChild(a); }
  }
}
function choose(n: SVGGElement) {
  show(n);
  pin(sections(n)[0]);
  try { sound(n); } catch { /* no audio: the panel still shows the entry */ }
}

for (const n of notes) {
  n.setAttribute('role', 'button');
  n.setAttribute('tabindex', '0');
  n.setAttribute('aria-pressed', 'false');
  n.setAttribute('aria-label', n.dataset.label ?? '');
  n.addEventListener('click', () => choose(n));
  n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(n); } });
  n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') light(sections(n)[0]); });
  n.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') light(pinned); });
  n.addEventListener('focus', () => { if (n.matches(':focus-visible')) light(sections(n)[0]); });
  n.addEventListener('blur', () => light(pinned));
}
for (const t of tabs) {
  t.addEventListener('click', () => pin(pinned === t.dataset.pgSec ? null : t.dataset.pgSec!));
  t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') light(t.dataset.pgSec!); });
  t.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') light(pinned); });
}

// «Suona»: the theme (scripts/tema-7-8.py), four bars that share the rhythm of the bar on the page, looped until the
// second press. The written notes light up in time in every bar; the label says which of the four is playing.
const TICKS = 14, SIXTEENTH = 30 / 105, BARS = ['tema', 'progressione', 'inversione', 'retrogrado'];
const PAD = 0.1, LAP = BARS.length * TICKS * SIXTEENTH; // the file carries 0.1 s of the neighbouring laps at both ends
// With «Movimento» off or reduced motion the theme plays, but nothing flashes or scrolls (CHI6-7): only the label changes.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => document.documentElement.dataset.motion !== 'off' && !reduce.matches;
let theme: Promise<AudioBuffer> | null = null;
let run = 0, frame = 0;
let playing: AudioBufferSourceNode | null = null;
const setPlay = (on: boolean, text: string) => { play?.setAttribute('aria-pressed', String(on)); if (play) play.textContent = text; };
function stop() {
  run++;
  cancelAnimationFrame(frame);
  playing?.stop();
  playing = null;
  for (const n of notes) n.classList.remove('now');
  if (barOut) barOut.textContent = '';
  setPlay(false, '▶ Suona');
}
async function start() {
  const me = ++run, c = audio();
  // The page's own player and the theme never sound together.
  document.querySelector<HTMLButtonElement>('[data-audio-play][aria-pressed="true"]')?.click();
  setPlay(true, '■ Ferma');
  theme ??= fetch(play!.dataset.pgPlay!).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b));
  const buffer = await theme;
  if (me !== run) return; // stopped while it was loading
  const src = c.createBufferSource(), t0 = c.currentTime + 0.05;
  src.buffer = buffer;
  src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + LAP;
  src.connect(master!);
  src.start(t0, PAD);
  playing = src;
  const draw = () => {
    if (me !== run) return;
    frame = requestAnimationFrame(draw);
    const t = c.currentTime - t0;
    if (t < 0) return;
    const pos = (t % LAP) / SIXTEENTH, k = Math.min(BARS.length - 1, Math.floor(pos / TICKS)), at = pos - k * TICKS, move = moving();
    let first: SVGGElement | undefined;
    for (const n of notes) { const a = num(n, 'at'), on = move && a <= at && at < a + num(n, 'dur') * 0.92; n.classList.toggle('now', on); if (on) first ??= n; }
    const text = `${k + 1} di ${BARS.length} · ${BARS[k]}`;
    if (barOut && barOut.textContent !== text) barOut.textContent = text;
    if (first && box && box.scrollWidth > box.clientWidth) { const r = first.getBoundingClientRect(), v = box.getBoundingClientRect(); if (r.right > v.right - 30 || r.left < v.left) box.scrollLeft += r.left - v.left - 40; }
  };
  draw();
}
play?.addEventListener('click', () => {
  if (play.getAttribute('aria-pressed') === 'true') { stop(); return; }
  start().catch(() => { theme = null; stop(); if (barOut) barOut.textContent = 'audio non disponibile'; });
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
