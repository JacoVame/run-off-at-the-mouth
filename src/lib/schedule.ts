// Scheduled publication (spec docs/spec/F1c-scheduled-publication.md).
// Pure functions, no Astro imports: unit-tested in tests/schedule.test.ts.
// All comparisons are on calendar dates (YYYY-MM-DD) in Europe/Rome, never on instants,
// and never on the build machine's local time zone.

export const PUBLICATION_TZ = 'Europe/Rome';

const ROME_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: PUBLICATION_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Calendar date of an instant in Europe/Rome, as YYYY-MM-DD (en-CA formats dates that way). */
export function romeDay(instant: Date): string {
  return ROME_DAY.format(instant);
}

/**
 * The calendar date a post belongs to. A bare frontmatter date (`2026-12-07`) is coerced to
 * 2026-12-07T00:00:00Z, i.e. 01:00 or 02:00 in Rome: same day. A full timestamp is read in Rome.
 */
export function postDay(publishedAt: Date): string {
  return romeDay(publishedAt);
}

/**
 * "Today" for the build: the `PUBLISH_AS_OF` override (YYYY-MM-DD, tests and author previews only)
 * or the current date in Rome. An invalid override fails loudly instead of silently publishing.
 */
export function buildDay(override: string | undefined, now: Date = new Date()): string {
  if (override === undefined || override === '') return romeDay(now);
  const d = new Date(`${override}T00:00:00Z`);
  if (!ISO_DAY.test(override) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== override) {
    throw new Error(`[pubblicazione] PUBLISH_AS_OF="${override}" non è una data valida (formato AAAA-MM-GG).`);
  }
  return override;
}

export type PublicationState = 'draft' | 'scheduled' | 'published';

export interface Schedulable {
  draft: boolean;
  publishedAt: Date;
}

export function publicationState(post: Schedulable, today: string): PublicationState {
  if (post.draft) return 'draft';
  return postDay(post.publishedAt) <= today ? 'published' : 'scheduled';
}

/** Visible iff not a draft and its Rome calendar date is on or before `today`. */
export function isPublished(post: Schedulable, today: string): boolean {
  return publicationState(post, today) === 'published';
}
