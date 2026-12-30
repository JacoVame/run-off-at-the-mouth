// «Chi sono» timeline model (spec docs/spec/CHI-chi-sono.md, ADR-CHI-2). Pure functions, no DOM, no Astro imports:
// the 2D page, the 3D examples and any future 3D view read only what this module returns. Tested in tests/chi.test.ts.

export const KINDS = ['lavoro', 'studio', 'ricerca', 'progetto', 'certificazione', 'corso', 'comunita'] as const;
export type Kind = (typeof KINDS)[number];

/** `YYYY` or `YYYY-MM`; `end` may also be `oggi`. The precision given is kept, never padded to a day. */
export const WHEN = /^\d{4}(-(0[1-9]|1[0-2]))?$/;
export const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** Kinds that may list completed `items` (a programme of courses or certifications). */
export const ITEM_KINDS: readonly Kind[] = ['corso', 'certificazione'];
/** `DAY` shape and a real calendar day (rejects 2026-02-31, 2025-02-29; accepts 2024-02-29). */
export function isDay(d: string): boolean {
  if (!DAY.test(d)) return false;
  const [y, m, day] = d.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, day));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === day;
}

export interface Role { title: string; start: string; end?: string }
export interface Item { title: string; area?: string; completed: string; link?: string }
export interface Entry {
  id: string; kind: Kind; title: string; org?: string; place?: string;
  start: string; end?: string; roles?: Role[]; items?: Item[];
  summary?: string; links?: string[]; overlapNote?: string; source: string; status: 'confermato' | 'da-verificare';
}
export interface Era { id: string; title: string; start: string; end: string }

export interface When { year: number; month?: number; precision: 'year' | 'month' }

/** Months since year 0 of a date string; `edge` picks the first or the last month of a year-only date. */
export function parseWhen(s: string, today: Date = new Date()): When {
  if (s === 'oggi') return { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1, precision: 'month' };
  if (!WHEN.test(s)) throw new Error(`chi: bad date "${s}" (YYYY, YYYY-MM or oggi)`);
  const [y, m] = s.split('-');
  return m ? { year: +y, month: +m, precision: 'month' } : { year: +y, precision: 'year' };
}
export function monthIndex(s: string, edge: 'start' | 'end', today?: Date): number {
  const w = parseWhen(s, today);
  return w.year * 12 + (w.month ? w.month - 1 : edge === 'start' ? 0 : 11);
}
const dayMonth = (d: string) => { const [y, m] = d.split('-'); return +y * 12 + (+m - 1); };

/** Rules the schema cannot express field by field (CHI-1); returns the problems found, empty when valid. */
export function entryProblems(e: Entry, today?: Date): string[] {
  const out: string[] = [];
  const s = monthIndex(e.start, 'start', today);
  const t = e.end ? monthIndex(e.end, 'end', today) : monthIndex(e.start, 'end', today);
  if (e.end && t < s) out.push(`${e.id}: end ${e.end} before start ${e.start}`);
  for (const r of e.roles ?? []) {
    const rs = monthIndex(r.start, 'start', today), re = r.end ? monthIndex(r.end, 'end', today) : rs;
    if (rs < s || re > t || re < rs) out.push(`${e.id}: role "${r.title}" (${r.start}–${r.end ?? ''}) outside ${e.start}–${e.end ?? e.start}`);
  }
  if (e.items?.length && !ITEM_KINDS.includes(e.kind)) out.push(`${e.id}: items are allowed only for ${ITEM_KINDS.join(', ')}, not ${e.kind}`);
  for (const i of e.items ?? []) {
    if (!isDay(i.completed)) { out.push(`${e.id}: item "${i.title}" completed ${i.completed} is not a calendar day`); continue; }
    const m = dayMonth(i.completed);
    if (m < s || m > t) out.push(`${e.id}: item "${i.title}" completed ${i.completed} outside ${e.start}–${e.end ?? e.start}`);
  }
  return out;
}

export interface Segment {
  id: string; entry: string; kind: Kind; title: string; org?: string;
  start: string; end?: string; /** months since year 0, inclusive */ m0: number; m1: number;
  /** normalised to [0, 1] between the first start and the build month */ t0: number; t1: number;
  lane: number; era: string | null;
}
export interface EraBand { id: string; title: string; start: string; end: string; t0: number; t1: number }
export interface TimelineModel { segments: Segment[]; eras: EraBand[]; lanes: number; first: number; last: number }

/** Two `lavoro` entries of different organisations overlapping by more than one month need an overlapNote (CHI-D12). */
export function overlapProblems(entries: Entry[], today?: Date): string[] {
  const work = entries.filter((e) => e.kind === 'lavoro');
  const out: string[] = [];
  for (let i = 0; i < work.length; i++) for (let j = i + 1; j < work.length; j++) {
    const a = work[i], b = work[j];
    if (a.org && b.org && a.org === b.org) continue;
    const lo = Math.max(monthIndex(a.start, 'start', today), monthIndex(b.start, 'start', today));
    const hi = Math.min(monthIndex(a.end ?? a.start, 'end', today), monthIndex(b.end ?? b.start, 'end', today));
    const months = hi - lo + 1;
    if (months > 1 && !a.overlapNote && !b.overlapNote) out.push(`${a.id} and ${b.id} overlap by ${months} months without an overlapNote`);
  }
  return out;
}

/**
 * Segments (one per role, or one per entry without roles; an entry with `items` is one segment for the whole
 * programme), normalised time, greedy lanes so that concurrent segments never share one, and derived eras.
 */
export function buildModel(entries: Entry[], eras: Era[], today: Date = new Date()): TimelineModel {
  const problems = [...entries.flatMap((e) => entryProblems(e, today)), ...overlapProblems(entries, today)];
  const eraM = eras.map((e) => ({ ...e, m0: monthIndex(e.start, 'start', today), m1: monthIndex(e.end, 'end', today) }))
    .sort((a, b) => a.m0 - b.m0);
  for (let i = 1; i < eraM.length; i++) if (eraM[i].m0 <= eraM[i - 1].m1) problems.push(`eras ${eraM[i - 1].id} and ${eraM[i].id} overlap`);
  if (problems.length) throw new Error('chi: ' + problems.join('; '));

  const raw: Omit<Segment, 't0' | 't1' | 'lane' | 'era'>[] = [];
  for (const e of entries) {
    const parts = e.roles?.length ? e.roles.map((r, k) => ({ id: `${e.id}#${k}`, title: r.title, start: r.start, end: r.end })) : [{ id: e.id, title: e.title, start: e.start, end: e.end }];
    for (const p of parts) raw.push({
      id: p.id, entry: e.id, kind: e.kind, title: p.title, org: e.org, start: p.start, end: p.end,
      m0: monthIndex(p.start, 'start', today), m1: monthIndex(p.end ?? p.start, 'end', today),
    });
  }
  raw.sort((a, b) => a.m0 - b.m0 || a.m1 - b.m1 || a.id.localeCompare(b.id));
  const first = Math.min(...raw.map((s) => s.m0), ...eraM.map((e) => e.m0));
  const last = today.getUTCFullYear() * 12 + today.getUTCMonth();
  const span = Math.max(1, last + 1 - first);
  const norm = (m: number) => Math.min(1, Math.max(0, (m - first) / span));

  // Greedy interval colouring: a lane is free once its last segment has ended (inclusive months).
  const laneEnd: number[] = [];
  const segments: Segment[] = raw.map((s) => {
    let lane = laneEnd.findIndex((end) => end < s.m0);
    if (lane < 0) { lane = laneEnd.length; laneEnd.push(s.m1); } else laneEnd[lane] = s.m1;
    const era = eraM.find((e) => s.m0 >= e.m0 && s.m0 <= e.m1)?.id ?? null;
    return { ...s, t0: norm(s.m0), t1: norm(s.m1 + 1), lane, era };
  });
  return {
    segments, lanes: laneEnd.length, first, last,
    eras: eraM.map((e) => ({ id: e.id, title: e.title, start: e.start, end: e.end, t0: norm(e.m0), t1: norm(e.m1 + 1) })),
  };
}

/** CHI8 (P2, author 2026-12-30): the same timeline with one segment per entry, whatever its roles; `skip` leaves entries out. */
export function perEntry(m: TimelineModel, entries: Entry[], skip: readonly string[] = []): TimelineModel {
  const today = new Date(Date.UTC(Math.floor(m.last / 12), m.last % 12, 1));
  return buildModel(entries.filter((e) => !skip.includes(e.id)).map(({ roles: _, ...e }) => e), m.eras.map(({ id, title, start, end }) => ({ id, title, start, end })), today);
}

export interface Views {
  esperienza: Entry[]; formazione: Entry[]; ricerca: Entry[]; progetti: Entry[];
  certificazioni: { entry: Entry; areas: { area: string; items: Item[] }[] }[];
}
const newest = (a: Entry, b: Entry) => monthIndex(b.start, 'start') - monthIndex(a.start, 'start') || a.id.localeCompare(b.id);
/** The CV sections are views of the same entries (ADR-CHI-1), newest first; course items grouped by area. */
export function views(entries: Entry[]): Views {
  const of = (...k: Kind[]) => entries.filter((e) => k.includes(e.kind)).sort(newest);
  return {
    esperienza: of('lavoro'), formazione: of('studio'), ricerca: of('ricerca'), progetti: of('progetto'),
    certificazioni: of('certificazione', 'corso').map((entry) => {
      const areas: { area: string; items: Item[] }[] = [];
      for (const it of [...(entry.items ?? [])].sort((a, b) => a.completed.localeCompare(b.completed) || a.title.localeCompare(b.title))) {
        const key = it.area ?? '';
        let g = areas.find((a) => a.area === key);
        if (!g) areas.push(g = { area: key, items: [] });
        g.items.push(it);
      }
      return { entry, areas };
    }),
  };
}

/** Production builds show only confirmed entries (ADR-CHI-5, CHI-2). */
export const published = (entries: Entry[], preview: boolean) => (preview ? entries : entries.filter((e) => e.status === 'confermato'));

// --- 3D seam (ADR-CHI-2). P3 is the engine's world point, [x, y, z]; repeated here so that a library does not import
// from src/scripts (the engine's type is structurally the same).
export type P3 = [number, number, number];
export interface TimelineShape { id: string; spine(t: number): P3; place(s: Segment): P3 }

/** Test-only shape (CHI-5): x = t, y = lane, z = 0. */
export const linear: TimelineShape = {
  id: 'linear',
  spine: (t) => [t, 0, 0],
  place: (s) => [(s.t0 + s.t1) / 2, s.lane, 0],
};
