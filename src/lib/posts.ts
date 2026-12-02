import { getCollection, type CollectionEntry } from 'astro:content';
import { buildDay, postDay, publicationState } from './schedule';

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

/** Estimated reading time in minutes (~200 words/min, minimum 1). */
export function readingMinutes(post: Post): number {
  const words = (post.body ?? '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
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
