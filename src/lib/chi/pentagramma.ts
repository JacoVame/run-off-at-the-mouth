// CHI6 · the second «Chi sono» page as a staff (spec docs/spec/CHI6-seconda-pagina.md, concept A chosen by the author
// on 2026-12-28). Pure: no DOM, no Astro imports; tested in tests/pentagramma.test.ts. The staff encodes only the
// section (line), time order (x, one bar per year that has entries) and duration (a tie to an open notehead). Nothing
// here adds a level, a relation or a date: every note comes from testi.ts or voci.yaml.
import { monthIndex, type Entry, type Views } from './timeline.ts';
import { whenLabel } from './format.ts';

/** The five lines, top to bottom; `hz` is the real treble-clef line (F5 D5 B4 G4 E4): it names the section, never a level. */
export const LINES = [
  { id: 'comp', title: 'Competenze', hz: 698.46 },
  { id: 'cert', title: 'Certificazioni e corsi', hz: 587.33 },
  { id: 'prog', title: 'Progetti', hz: 493.88 },
  { id: 'lingue', title: 'Lingue', hz: 392.0 },
  { id: 'fuori', title: 'Fuori dal lavoro', hz: 329.63 },
] as const;
export type LineId = (typeof LINES)[number]['id'];

export interface Note {
  key: string; line: number; x: number;
  /** `start` of something that lasts, its `end` (open notehead), a `point` in time, or `undated` (key signature). */
  role: 'start' | 'end' | 'point' | 'undated';
  title: string; group?: string; when?: string; whenText?: string; datetime?: string; summary?: string; link?: string;
  /** Sort key in months (days as a fraction); undefined for undated notes. */
  t?: number;
}
export interface Staff {
  width: number; keyEnd: number;
  notes: Note[];
  bars: { x0: number; x1: number; label: string }[];
  ties: { line: number; x0: number; x1: number; open: boolean }[];
  beams: { x0: number; x1: number }[];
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

export const GEO = { lab: 150, keyStep: 22, keyGap: 12, keyPad: 26, step: 26, barPad: 20, minBar: 70, end: 26 };

export function buildStaff(input: { competenze: string[]; lingue: string[]; fuori: string; views: Pick<Views, 'certificazioni' | 'progetti'> }, today?: Date): Staff {
  const notes: Note[] = [];
  const undated = (line: number, title: string, group?: string, summary?: string) => notes.push({ key: `${line}-${notes.length}`, line, x: 0, role: 'undated', title, group, summary });
  for (const c of input.competenze) { const { group, items } = splitCompetenza(c); for (const it of items) undated(0, it, group); }
  for (const l of input.lingue) undated(3, l);
  for (const f of splitInteressi(input.fuori)) undated(4, f, undefined, input.fuori);

  // Dated notes. A course programme with items gives one note per completed item (its own day); any other entry gives
  // its start and, if it has a different end, an end note tied to it.
  type Ev = Note & { t: number; tie?: string };
  const evs: Ev[] = [];
  const lasting = (line: number, e: Entry) => {
    const whenText = span(e.start, e.end);
    const base = { line, title: e.title, group: e.org, summary: e.summary, link: e.links?.[0], whenText };
    const end = e.end && e.end !== e.start ? e.end : undefined;
    // An entry still going («oggi») has no end note: its tie runs open to the final barline.
    evs.push({ ...base, key: `${e.id}-s`, x: 0, role: end ? 'start' : 'point', when: e.start, datetime: e.start, t: monthIndex(e.start, 'start', today), tie: end ? (end === 'oggi' ? 'open' : e.id) : undefined });
    if (end && end !== 'oggi') evs.push({ ...base, key: `${e.id}-e`, x: 0, role: 'end', when: end, datetime: end, t: monthIndex(end, 'end', today) + 0.5, tie: e.id });
  };
  for (const { entry } of input.views.certificazioni) {
    if (entry.items?.length) for (const it of entry.items) evs.push({ key: `${entry.id}-${it.title}`, line: 1, x: 0, role: 'point', title: it.title, group: [entry.org, it.area].filter(Boolean).join(' · '), when: it.completed, whenText: whenLabel(it.completed), datetime: it.completed, link: it.link, t: dayT(it.completed) });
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
  let x = keyEnd;
  for (const y of years) {
    const inBar = evs.filter((e) => year(e.t) === y);
    const w = Math.max(GEO.minBar, inBar.length * GEO.step + 2 * GEO.barPad);
    const step = (w - 2 * GEO.barPad) / inBar.length;
    inBar.forEach((e, i) => { e.x = x + GEO.barPad + step * (i + 0.5); });
    bars.push({ x0: x, x1: x + w, label: String(y) });
    x += w;
  }
  const width = x + GEO.end;
  const ties: Staff['ties'] = [];
  for (const s of evs.filter((e) => e.role === 'start')) {
    if (s.tie === 'open') { ties.push({ line: s.line, x0: s.x, x1: width - 4, open: true }); continue; }
    const e = evs.find((o) => o.role === 'end' && o.tie === s.tie)!;
    ties.push({ line: s.line, x0: s.x, x1: e.x, open: false });
  }
  // A beam joins course notes completed on the same day.
  const beams: Staff['beams'] = [];
  const byDay = new Map<string, number[]>();
  for (const e of evs) if (e.line === 1 && e.datetime && e.datetime.length === 10) byDay.set(e.datetime, [...(byDay.get(e.datetime) ?? []), e.x]);
  for (const xs of byDay.values()) if (xs.length > 1) beams.push({ x0: Math.min(...xs), x1: Math.max(...xs) });

  const dated = evs.map(({ tie: _t, ...n }) => n);
  return { width, keyEnd, notes: [...notes, ...dated], bars, ties, beams };
}
