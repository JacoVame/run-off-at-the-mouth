// CHI6 · the second «Chi sono» page as a score (spec docs/spec/CHI6-seconda-pagina.md: concept A chosen by the author
// on 2026-12-28; one staff per section, rhythm and pitch by area chosen on 2026-12-29). Pure: no DOM, no Astro imports;
// tested in tests/pentagramma.test.ts. The score encodes only: the section (which staff), time order (x, one bar per
// year that has entries, a rest for the empty years), duration (ties, and how long a note sounds), the kind
// certificazione (an accent) and, inside a staff, the competence group or the course area (the pitch). Nothing here adds
// a level, a relation or a date: every note comes from testi.ts or voci.yaml.
import { monthIndex, type Entry, type Views } from './timeline.ts';
import { whenLabel } from './format.ts';

/** The five staves, top to bottom. `wave` and `octave` give each staff its own voice, as instruments in a score: they
 *  name the section, never a level. */
export const LINES = [
  { id: 'comp', title: 'Competenze', wave: 'triangle', octave: 1 },
  { id: 'cert', title: 'Certificazioni e corsi', wave: 'sine', octave: 2 },
  { id: 'prog', title: 'Progetti', wave: 'square', octave: 0.5 },
  { id: 'lingue', title: 'Lingue', wave: 'sine', octave: 1 },
  { id: 'fuori', title: 'Fuori dal lavoro', wave: 'triangle', octave: 0.5 },
] as const;
export type LineId = (typeof LINES)[number]['id'];

/** Staff positions, bottom line (0, E4) to top line (8, F5), treble clef: E F G A B C D E F. */
export const PITCH = [329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46];
export const MIDDLE = 4;
export const hz = (line: number, pos: number) => Math.round(PITCH[pos] * LINES[line].octave * 100) / 100;

export interface Note {
  /** `line` is the staff (section); `pos` the position on it, 0 = bottom line … 8 = top line. */
  key: string; line: number; pos: number; x: number;
  /** `start` of something that lasts, its `end` (open notehead), a `point` in time, or `undated` (key signature). */
  role: 'start' | 'end' | 'point' | 'undated';
  title: string; group?: string; when?: string; whenText?: string; datetime?: string; summary?: string; link?: string;
  /** Sort key in months (days as a fraction); undefined for undated notes. */
  t?: number;
  /** Rhythm (author 2026-12-29, card «Ritmo più altezze per area»): how long the entry lasted, in months (0 for a day or
   *  a single date), the accent of a certification, and the first note of its year (downbeat). */
  months?: number; accent?: boolean; downbeat?: boolean;
}
export interface Staff {
  width: number; keyEnd: number;
  notes: Note[];
  bars: { x0: number; x1: number; label: string }[];
  /** Years with no dated entry between two bars: a multi-bar rest, `years` long. */
  rests: { x0: number; x1: number; years: number }[];
  ties: { line: number; pos: number; x0: number; x1: number; open: boolean }[];
  /** Course notes completed on the same day, joined by a beam: their keys, left to right. */
  beams: string[][];
}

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

export const GEO = { lab: 190, keyStep: 18, keyGap: 10, keyPad: 22, step: 24, barPad: 16, minBar: 56, rest: 50, end: 26 };

export function buildStaff(input: { competenze: string[]; lingue: string[]; fuori: string; views: Pick<Views, 'certificazioni' | 'progetti'> }, today?: Date): Staff {
  const notes: Note[] = [];
  const undated = (line: number, pos: number, title: string, group?: string, summary?: string) => notes.push({ key: `${line}-${notes.length}`, line, pos, x: 0, role: 'undated', title, group, summary });
  // Competenze: one pitch per group, rising in the author's order of the lines (G4 for the first, E5 for the sixth).
  input.competenze.forEach((c, gi) => { const { group, items } = splitCompetenza(c); for (const it of items) undated(0, Math.min(8, 2 + gi), it, group); });
  for (const l of input.lingue) undated(3, MIDDLE, l);
  for (const f of splitInteressi(input.fuori)) undated(4, MIDDLE, f, undefined, input.fuori);

  // Dated notes. A course programme with items gives one note per completed item (its own day); any other entry gives
  // its start and, if it has a different end, an end note tied to it.
  type Ev = Note & { t: number; tie?: string };
  const evs: Ev[] = [];
  const lasting = (line: number, e: Entry) => {
    const whenText = span(e.start, e.end);
    const end = e.end && e.end !== e.start ? e.end : undefined;
    const months = end ? monthIndex(end, 'end', today) - monthIndex(e.start, 'start', today) + 1 : 0;
    // Without an area the note sits on the staff's second line (G4) for courses, on the middle line for projects.
    const base = { line, pos: line === 1 ? 2 : MIDDLE, title: e.title, group: e.org, summary: e.summary, link: e.links?.[0], whenText, months, accent: e.kind === 'certificazione' };
    // An entry still going («oggi») has no end note: its tie runs open to the final barline.
    evs.push({ ...base, key: `${e.id}-s`, x: 0, role: end ? 'start' : 'point', when: e.start, datetime: e.start, t: monthIndex(e.start, 'start', today), tie: end ? (end === 'oggi' ? 'open' : e.id) : undefined });
    if (end && end !== 'oggi') evs.push({ ...base, key: `${e.id}-e`, x: 0, role: 'end', when: end, datetime: end, t: monthIndex(end, 'end', today) + 0.5, tie: e.id });
  };
  // Course areas: one pitch each, from B4 upwards in the order the areas first appear in time (A4 left free, so the
  // entries without an area on G4 stay apart).
  const areas: string[] = [];
  for (const { entry } of input.views.certificazioni) for (const it of [...(entry.items ?? [])].sort((a, b) => a.completed.localeCompare(b.completed))) if (it.area && !areas.includes(it.area)) areas.push(it.area);
  const areaPos = (a?: string) => (a ? Math.min(8, MIDDLE + areas.indexOf(a)) : 2);
  for (const { entry } of input.views.certificazioni) {
    if (entry.items?.length) for (const it of entry.items) evs.push({ key: `${entry.id}-${it.title}`, line: 1, pos: areaPos(it.area), x: 0, role: 'point', title: it.title, group: [entry.org, it.area].filter(Boolean).join(' · '), when: it.completed, whenText: whenLabel(it.completed), datetime: it.completed, link: it.link, t: dayT(it.completed), months: 0, accent: entry.kind === 'certificazione' });
    else lasting(1, entry);
  }
  for (const e of input.views.progetti) lasting(2, e);
  evs.sort((a, b) => a.t - b.t || a.line - b.line || a.title.localeCompare(b.title));

  // Key signature: undated notes side by side on their line.
  // A small gap between competence groups keeps the six lines of the CV readable as groups.
  const next = [0, 0, 0, 0, 0];
  const lastGroup: (string | undefined)[] = [];
  for (const n of notes) {
    if (next[n.line] && n.group !== lastGroup[n.line]) next[n.line] += GEO.keyGap;
    lastGroup[n.line] = n.group;
    n.x = GEO.lab + GEO.keyPad + next[n.line];
    next[n.line] += GEO.keyStep;
  }
  const keyEnd = GEO.lab + GEO.keyPad + Math.max(...next);

  // One bar per year that has a dated note; equal slots in time order inside it.
  const year = (t: number) => Math.floor(t / 12);
  const years = [...new Set(evs.map((e) => year(e.t)))];
  const bars: Staff['bars'] = [];
  const rests: Staff['rests'] = [];
  let x = keyEnd;
  years.forEach((y, k) => {
    const gap = k ? y - years[k - 1] - 1 : 0;
    if (gap > 0) { rests.push({ x0: x, x1: x + GEO.rest, years: gap }); x += GEO.rest; }
    const inBar = evs.filter((e) => year(e.t) === y);
    const w = Math.max(GEO.minBar, inBar.length * GEO.step + 2 * GEO.barPad);
    const step = (w - 2 * GEO.barPad) / inBar.length;
    inBar.forEach((e, i) => { e.x = x + GEO.barPad + step * (i + 0.5); e.downbeat = i === 0; });
    bars.push({ x0: x, x1: x + w, label: String(y) });
    x += w;
  });
  const width = x + GEO.end;
  const ties: Staff['ties'] = [];
  for (const s of evs.filter((e) => e.role === 'start')) {
    if (s.tie === 'open') { ties.push({ line: s.line, pos: s.pos, x0: s.x, x1: width - 4, open: true }); continue; }
    const e = evs.find((o) => o.role === 'end' && o.tie === s.tie)!;
    ties.push({ line: s.line, pos: s.pos, x0: s.x, x1: e.x, open: false });
  }
  // A beam joins course notes completed on the same day.
  const beams: Staff['beams'] = [];
  const byDay = new Map<string, string[]>();
  for (const e of evs) if (e.line === 1 && e.datetime && e.datetime.length === 10) byDay.set(e.datetime, [...(byDay.get(e.datetime) ?? []), e.key]);
  for (const keys of byDay.values()) if (keys.length > 1) beams.push(keys);

  const dated = evs.map(({ tie: _t, ...n }) => n);
  return { width, keyEnd, notes: [...notes, ...dated], bars, rests, ties, beams };
}

/** Sound of a note, in seconds and relative gain: a day or a single date is short, an entry that lasted years is long
 *  (log scale, so five years do not drown the rest); certifications are accented, a year's first note slightly. */
export function voice(n: Pick<Note, 'role' | 'months' | 'accent' | 'downbeat'>): { seconds: number; gain: number } {
  const seconds = n.role === 'undated' ? 0.3 : Math.min(1.8, 0.2 + 0.22 * Math.log2(1 + (n.months ?? 0)));
  const gain = n.accent ? 1.6 : n.downbeat ? 1.25 : 1;
  return { seconds: Math.round(seconds * 100) / 100, gain };
}
/** A rest of `years` empty years, in seconds (capped, so 13 years stay a breath and not a silence). */
export const restSeconds = (years: number) => Math.min(1.8, 0.15 * years);
