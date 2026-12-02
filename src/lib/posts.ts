import { getCollection, type CollectionEntry } from 'astro:content';
import { buildDay, postDay, publicationState } from './schedule';
import { wordCount } from './readability';

export type Post = CollectionEntry<'posts'>;

/** The single place where PUBLISH_AS_OF is read (spec F1c). Never set it in production workflows. */
export const BUILD_DAY = buildDay(process.env.PUBLISH_AS_OF);
const warned = new Set<string>(); // getPublishedPosts runs once per page: log each hidden relation once

/**
 * Published posts, newest first: not drafts and dated on or before today in Europe/Rome (spec F1c).
 * In dev, drafts and scheduled posts are shown too. This is the only path from the collection to
 * the pages, the feed, the sitemap and the graph: do not query the posts collection anywhere else.
 */
export async function getPublishedPosts(): Promise<Post[]> {
  const all = await getCollection('posts');
  for (const p of all) {
    if (p.data.updatedAt && p.data.updatedAt < p.data.publishedAt) {
      throw new Error(`[date] "${p.id}": updatedAt (${postDay(p.data.updatedAt)}) è precedente a publishedAt (${postDay(p.data.publishedAt)}).`);
    }
  }
  const state = new Map(all.map((p) => [p.id, publicationState(p.data, BUILD_DAY)]));
  const visible = all.filter((p) => import.meta.env.DEV || state.get(p.id) === 'published');
  const ids = new Set(visible.map((p) => p.id));
  const byId = new Map(all.map((p) => [p.id, p]));

  // Referential integrity. A relation to a scheduled post is hidden until that post's day
  // (author decision F1c-2), with a build log line; a relation to a draft or to nothing fails.
  const out = visible.map((p) => {
    const relates = p.data.relates.filter((r) => {
      if (ids.has(r.to)) return true;
      if (state.get(r.to) === 'scheduled') {
        const msg = `[pubblicazione] "${p.id}" punta a "${r.to}", programmato per il ${postDay(byId.get(r.to)!.data.publishedAt)}: legame nascosto fino a quel giorno.`;
        if (!warned.has(msg)) { warned.add(msg); console.warn(msg); }
        return false;
      }
      const why = state.get(r.to) === 'draft' ? 'è una bozza' : 'non esiste';
      throw new Error(`[relazioni] "${p.id}" punta a "${r.to}" che ${why}.`);
    });
    return relates.length === p.data.relates.length ? p : { ...p, data: { ...p.data, relates } };
  });
  return out.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

/**
 * Series ("rubriche") shown as separate groups on /leggi/ (review F4b, L1). A post belongs to a series
 * when it carries the series tag; everything else is an essay. The tag stays the single source of truth.
 */
export const SERIES = [{ tag: 'il trucco sul tavolo', title: 'Il trucco sul tavolo' }] as const;
export const seriesOf = (p: Post) => SERIES.find((s) => p.data.tags.includes(s.tag));

/** Up to `n` tags to show on a card, the series tag excluded (review F4b, L4). */
export const cardTags = (p: Post, n = 3) => p.data.tags.filter((t) => !SERIES.some((s) => s.tag === t)).slice(0, n);

/** Group of a post for labels and links: its series, or the essays (review F4b, A1/A2). */
export function groupOf(p: Post): { id: string; title: string; label: string } {
  const s = seriesOf(p);
  return s ? { id: s.tag.replace(/\s+/g, '-'), title: s.title, label: s.title } : { id: 'saggi', title: 'Saggi', label: 'Saggio' };
}

/** Up to `n` other posts of the same group, newest first (input already sorted). */
export function sameGroup(all: Post[], p: Post, n = 3): Post[] {
  const g = groupOf(p).id;
  return all.filter((q) => q.id !== p.id && groupOf(q).id === g).slice(0, n);
}

/** Estimated reading time in minutes (~200 words/min, minimum 1). */
export function readingMinutes(post: Post): number {
  return Math.max(1, Math.round(wordCount(post.body ?? '') / 200));
}

export const LEVEL_LABEL: Record<Post['data']['level'], string> = {
  'per-chiunque': 'Per chiunque',
  scavare: 'Per chi vuole scavare',
  tecnico: 'Tecnico',
};

export type Concept = CollectionEntry<'concepts'>;

export const KIND_LABEL: Record<Concept['data']['kind'], string> = {
  persona: 'Persona',
  idea: 'Idea',
  teorema: 'Teorema',
  opera: 'Opera',
};

/** All concepts (written by the author). Integrity with posts is checked in buildEdges. */
export async function getConcepts(): Promise<Concept[]> {
  const all = await getCollection('concepts');
  return all.sort((a, b) => a.data.name.localeCompare(b.data.name, 'it'));
}
