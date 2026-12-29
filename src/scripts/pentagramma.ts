// CHI6 · the piano bar of /chi/oltre/ (spec docs/spec/CHI6-seconda-pagina.md). Progressive: the SVG and the text are in
// the HTML; this makes each note a button (Tab, Enter/Space, click), lights the section of the note under the pointer,
// shows the chosen entry in the panel and plays the bar in a loop at the chosen pace. Sound only on the reader's action
// (CHI6-7, D5): the AudioContext is created on the first press.
import { piano } from '../lib/chi/piano';

interface Voce { section: string; sec: string; title: string; group?: string; whenText?: string; summary?: string; link?: string }
const svg = document.querySelector<SVGSVGElement>('.pg-staff');
const notes = [...document.querySelectorAll<SVGGElement>('[data-pg-note]')];
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-pg-sec]')];
const panel = document.querySelector<HTMLElement>('[data-pg-panel]');
const play = document.querySelector<HTMLButtonElement>('[data-pg-play]');
const pace = document.querySelector<HTMLInputElement>('[data-pg-pace]');
const paceOut = document.querySelector<HTMLOutputElement>('[data-pg-pace-out]');
const box = document.querySelector<HTMLElement>('.pg-scroll');
const num = (n: SVGGElement, k: string) => Number(n.dataset[k]);
const sections = (n: SVGGElement) => n.dataset.sec!.split(' ');

/** Level: under the music player (FA-7 lowers tracks to −16 LUFS), scaled by the site's volume (D5): RV28A's knob keeps
 *  it in localStorage `audio-vol` (0–1, absent = 1) and fires `site-volume` on window on change. */
const GAIN = 0.45;
const level = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1; };
let volume = 1;
try { const v = localStorage.getItem('audio-vol'); if (v !== null) volume = level(v); } catch { /* none */ }
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let input: AudioNode | null = null;
window.addEventListener('site-volume', (e) => { volume = level((e as CustomEvent).detail); if (ctx && master) master.gain.setTargetAtTime(GAIN * volume, ctx.currentTime, 0.02); });

const RATE = 32000;
const strings = new Map<number, AudioBuffer>();
function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = GAIN * volume;
    const comp = ctx.createDynamicsCompressor(); // full chords in both hands never clip
    comp.threshold.value = -14; comp.ratio.value = 4;
    // A small room: 1.1 s of decaying noise from a fixed seed.
    const sr = ctx.sampleRate; // a convolver only takes the context's own rate
    const room = ctx.createBuffer(2, Math.floor(sr * 1.1), sr), wet = ctx.createGain(), conv = ctx.createConvolver();
    let seed = 11;
    for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741824 - 1) * Math.exp(-i / (sr * 0.22)); } }
    conv.buffer = room; wet.gain.value = 0.14;
    comp.connect(master); comp.connect(conv).connect(wet).connect(master); master.connect(ctx.destination);
    input = comp;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
/** One struck note: `at` on the audio clock, damped after `ring` seconds. */
function strike(n: SVGGElement, at: number, ring: number): GainNode | null {
  const c = audio();
  if (volume <= 0) return null;
  const hz = num(n, 'hz'), t = num(n, 'touch');
  let b = strings.get(hz);
  if (!b) { const s = piano(hz, RATE, 2.6); b = c.createBuffer(1, s.length, RATE); b.copyToChannel(s, 0); strings.set(hz, b); }
  const src = c.createBufferSource(), g = c.createGain(), tone = c.createBiquadFilter();
  src.buffer = b;
  tone.type = 'lowpass'; tone.frequency.value = 1200 + 5200 * t * t; // a softer touch is darker
  g.gain.setValueAtTime(0.42 * t, at);
  g.gain.setTargetAtTime(0, at + ring, 0.09);
  src.connect(tone).connect(g).connect(input!);
  src.start(at); src.stop(at + ring + 0.6);
  return g;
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
  try { strike(n, audio().currentTime + 0.01, 1.4); } catch { /* no audio: the panel still shows the entry */ }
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

// «Suona»: the bar between its repeat signs, until the second press. Notes are booked on the audio clock a little ahead
// (a page timer alone would swing), one at a time, so the pace can change while it plays.
const TICKS = 14;
const seq = [...notes].sort((a, b) => num(a, 'at') - num(b, 'at'));
const sixteenth = () => 30 / (Number(pace?.value) || 105);
let timer = 0;
let booked: { n: SVGGElement; from: number; to: number; g: GainNode | null }[] = [];
function stop() {
  clearInterval(timer);
  timer = 0;
  const now = ctx?.currentTime ?? 0;
  for (const b of booked) { b.n.classList.remove('now'); if (b.g) { b.g.gain.cancelScheduledValues(now); b.g.gain.setTargetAtTime(0, now, 0.06); } }
  booked = [];
  play?.setAttribute('aria-pressed', 'false');
  if (play) play.textContent = '▶ Suona';
}
function start() {
  const c = audio();
  // The page's own player and the bar never sound together.
  document.querySelector<HTMLButtonElement>('[data-audio-play][aria-pressed="true"]')?.click();
  play!.setAttribute('aria-pressed', 'true');
  play!.textContent = '■ Ferma';
  let i = 0, at = 0, t = c.currentTime + 0.12; // `t` is the clock time of position `at`
  const step = () => {
    const now = c.currentTime;
    for (;;) {
      const next = i < seq.length ? num(seq[i], 'at') : TICKS, when = t + (next - at) * sixteenth();
      if (when > now + 0.15) break;
      t = when;
      at = next;
      if (i === seq.length) { i = 0; at = 0; continue; }
      const n = seq[i++], s = sixteenth();
      booked.push({ n, from: t, to: t + num(n, 'dur') * s * 0.92, g: strike(n, Math.max(t, now), num(n, 'ring') * s) });
    }
    // One frame of light per tick: a note is lit while it is written to last.
    const lit = new Set(booked.filter((b) => b.from <= now && now < b.to).map((b) => b.n));
    for (const n of notes) n.classList.toggle('now', lit.has(n));
    const first = lit.values().next().value;
    if (first && box && box.scrollWidth > box.clientWidth) { const r = first.getBoundingClientRect(), v = box.getBoundingClientRect(); if (r.right > v.right - 30 || r.left < v.left) box.scrollLeft += r.left - v.left - 40; }
    booked = booked.filter((b) => b.to > now - 2);
  };
  timer = window.setInterval(step, 25);
}
play?.addEventListener('click', () => { if (timer) stop(); else try { start(); } catch { stop(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stop(); }); // hidden tabs slow the timer
const showPace = () => { if (pace && paceOut) { paceOut.textContent = `♪ = ${pace.value}`; pace.setAttribute('aria-valuetext', `${pace.value} ottavi al minuto`); } };
pace?.addEventListener('input', showPace);
showPace();
