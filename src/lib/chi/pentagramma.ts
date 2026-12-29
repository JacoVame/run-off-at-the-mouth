// CHI6 · the second «Chi sono» page as one bar of piano music (spec docs/spec/CHI6-seconda-pagina.md; author
// 2026-12-29: the five staves merged into a two-hand piano bar, 7/8, 90-120 bpm). Pure: no DOM, no Astro imports;
// tested in tests/pentagramma.test.ts.
// The bar is COMPOSED: pitches and durations are music, not data, and never a level. What the data decides is which
// entry each note is: every entry of the five sections is one note, and
//  - right hand, upper notes: everything with a date, in time order; courses completed on one day share a chord;
//  - right hand, under the entries that stand alone: the interests;
//  - left hand: the competences, in the author's order (each group on its own chord or chords), and the two languages
//    as the bass notes that open the two harmonies.
import { monthIndex, type Entry, type Views } from './timeline.ts';
import { whenLabel } from './format.ts';

export const SECTIONS = [
  { id: 'comp', title: 'Competenze' },
  { id: 'cert', title: 'Certificazioni e corsi' },
  { id: 'prog', title: 'Progetti' },
  { id: 'lingue', title: 'Lingue' },
  { id: 'fuori', title: 'Fuori dal lavoro' },
] as const;
export type SectionId = (typeof SECTIONS)[number]['id'];

export interface Voce {
  section: SectionId; title: string; group?: string; whenText?: string; datetime?: string; summary?: string; link?: string;
  /** Sort key in months (days as a fraction); undefined for undated entries. */
  t?: number;
}
type Stream = 'data' | 'comp' | 'lingue' | 'fuori';
type Chord = { at: number; dur: number; notes: [string, Stream][] };

/** The bar: 14 sixteenths, grouped 4 + 4 + 6 (2 + 2 + 3 eighths). D minor: Dm7, B♭maj7 (A in the bass, passing), Gm9,
 *  F/A, A7sus4, A7, back to the start. `at` and `dur` in sixteenths; notes in the order their entries are assigned. */
export const SIXTEENTHS = 14;
export const GROUPS = [0, 4, 8, 14];
export const BPM = { min: 90, max: 120, start: 105 }; // eighth notes per minute
/** Pedal changes, in sixteenths: a note rings until the next one. */
export const PEDAL = [0, 4, 7, 8, 11, 14];
const D: Stream = 'data', C: Stream = 'comp', L: Stream = 'lingue', F: Stream = 'fuori';
const RIGHT: Chord[] = [
  { at: 0, dur: 3, notes: [['A4', D], ['F4', F]] },
  { at: 3, dur: 0.5, notes: [['C5', D], ['A4', F]] },
  { at: 3.5, dur: 0.5, notes: [['D5', D], ['Bb4', F]] },
  { at: 4, dur: 2, notes: [['F5', D], ['D5', D]] },
  { at: 6, dur: 1, notes: [['D5', D], ['Bb4', D], ['F4', D]] },
  { at: 7, dur: 1, notes: [['C5', D], ['G4', F]] },
  { at: 8, dur: 0.5, notes: [['Bb4', D], ['G4', F]] },
  { at: 8.5, dur: 0.5, notes: [['C5', D], ['A4', D]] },
  { at: 9, dur: 2, notes: [['D5', D], ['Bb4', D], ['G4', D]] },
  { at: 11, dur: 1, notes: [['F5', D], ['C5', D], ['A4', D]] },
  { at: 12, dur: 1, notes: [['E5', D], ['A4', D]] },
  { at: 13, dur: 1, notes: [['C#5', D], ['G4', F]] },
];
const LEFT: Chord[] = [
  { at: 0, dur: 2, notes: [['D2', L]] },
  { at: 2, dur: 2, notes: [['C4', C], ['A3', C], ['F3', C]] },
  { at: 4, dur: 2, notes: [['A3', C], ['F3', C], ['Bb2', C]] },
  { at: 6, dur: 1, notes: [['A3', C], ['F3', C], ['D3', C]] },
  { at: 7, dur: 1, notes: [['E3', C], ['A2', C]] },
  { at: 8, dur: 2, notes: [['G2', L]] },
  { at: 10, dur: 1, notes: [['A3', C], ['F3', C], ['D3', C], ['Bb2', C]] },
  { at: 11, dur: 1, notes: [['A2', C]] },
  { at: 12, dur: 1, notes: [['G3', C], ['E3', C], ['D3', C]] },
  { at: 13, dur: 1, notes: [['G3', C], ['E3', C], ['C#3', C]] },
];

export interface Nota {
  key: string; hand: 'dx' | 'sx'; pitch: string; at: number; dur: number;
  /** Sounding length in sixteenths: to the end of the note or to the next pedal change, whichever is later. */
  ring: number;
  /** Steps above the bottom line of its staff (treble E4, bass G2); 0–8 is inside the staff. */
  pos: number; accidental: boolean; hz: number;
  /** One entry; more than one only if the data grows past the bar (see `bar`). */
  voci: Voce[];
}

const STEP: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function pitch(p: string): { step: number; hz: number; sharp: boolean } {
  const m = /^([A-G])([b#]?)(\d)$/.exec(p);
  if (!m) throw new Error(`pitch ${p}`);
  const oct = Number(m[3]);
  const midi = 12 * (oct + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return { step: oct * 7 + STEP[m[1]], hz: Math.round(44000 * 2 ** ((midi - 69) / 12)) / 100, sharp: m[2] === '#' };
}
const BOTTOM = { dx: pitch('E4').step, sx: pitch('G2').step };

/** D4 (author 2026-12-28): one note per item of a «group: a, b, c» line; a qualifier («più di dieci anni») stays with its item. */
export function splitCompetenza(line: string): { group: string; items: string[] } {
  const i = line.indexOf(': ');
  if (i < 0) return { group: line, items: [line] };
  const items: string[] = [];
  for (const p of line.slice(i + 2).split(', ')) {
    if (/^più di /.test(p) && items.length) items[items.length - 1] += `, ${p}`;
    else items.push(p);
  }
  return { group: line.slice(0, i), items };
}
/** D4: the «Fuori dal lavoro» sentence as single interests, capitalised: «Musica, matematica e fisica.» → 3 notes. */
export function splitInteressi(sentence: string): string[] {
  return sentence.replace(/\.$/, '').split(/; |, | e /).map((s) => s.trim()).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1));
}

const span = (a: string, b?: string) => (b && b !== a ? `${whenLabel(a)} – ${whenLabel(b)}` : whenLabel(a));
const dayT = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return y * 12 + (m - 1) + (dd - 1) / 31; };

export interface Input { competenze: string[]; lingue: string[]; fuori: string; views: Pick<Views, 'certificazioni' | 'progetti'> }

/** The entries of the five sections, as the four streams the bar draws from. */
export function streams(input: Input): Record<Stream, Voce[]> {
  const comp = input.competenze.flatMap((c) => { const { group, items } = splitCompetenza(c); return items.map((title): Voce => ({ section: 'comp', title, group })); });
  const lingue = input.lingue.map((title): Voce => ({ section: 'lingue', title }));
  const fuori = splitInteressi(input.fuori).map((title): Voce => ({ section: 'fuori', title }));
  const whole = (section: SectionId, e: Entry): Voce => ({ section, title: e.title, group: e.org, summary: e.summary, link: e.links?.[0], whenText: span(e.start, e.end), datetime: e.start, t: monthIndex(e.start, 'start') });
  const data: Voce[] = [];
  // A course programme with items gives one entry per completed item, at its own day.
  for (const { entry } of input.views.certificazioni) {
    if (entry.items?.length) for (const it of entry.items) data.push({ section: 'cert', title: it.title, group: [entry.org, it.area].filter(Boolean).join(' · '), whenText: whenLabel(it.completed), datetime: it.completed, link: it.link, t: dayT(it.completed) });
    else data.push(whole('cert', entry));
  }
  for (const e of input.views.progetti) data.push(whole('prog', e));
  data.sort((a, b) => a.t! - b.t! || a.title.localeCompare(b.title));
  return { data, comp, lingue, fuori };
}

/** The bar with its entries. If the data grows past the written notes, the extra entries join the last note of their
 *  stream (nothing is lost, and the bar is due a rewrite); if it shrinks, the notes left without an entry are dropped. */
export function bar(input: Input): Nota[] {
  const s = streams(input);
  const next: Record<Stream, number> = { data: 0, comp: 0, lingue: 0, fuori: 0 };
  const last: Partial<Record<Stream, Nota>> = {};
  const out: Nota[] = [];
  for (const [hand, chords] of [['dx', RIGHT], ['sx', LEFT]] as const) for (const c of chords) for (const [p, stream] of c.notes) {
    const v = s[stream][next[stream]++];
    if (!v) continue;
    const { step, hz, sharp } = pitch(p);
    const lift = PEDAL.find((x) => x > c.at)!;
    const n: Nota = { key: `${hand}-${c.at}-${p}`, hand, pitch: p, at: c.at, dur: c.dur, ring: Math.max(c.dur, lift - c.at), pos: step - BOTTOM[hand], accidental: sharp, hz, voci: [v] };
    out.push(n);
    last[stream] = n;
  }
  for (const k of Object.keys(s) as Stream[]) last[k]?.voci.push(...s[k].slice(next[k]));
  return out;
}

/** Touch of a note, 0–1: the 2 + 2 + 3 pulse leans on the three group starts, the melody stays above its harmony. */
export function touch(n: Pick<Nota, 'hand' | 'at' | 'pos'>, top: boolean): number {
  const beat = n.at === 0 ? 1 : GROUPS.includes(n.at) ? 0.92 : Number.isInteger(n.at / 2) ? 0.8 : 0.7;
  return Math.round(beat * (n.hand === 'dx' ? (top ? 1 : 0.6) : 0.62) * 100) / 100;
}
