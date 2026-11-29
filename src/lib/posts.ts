import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** Published posts, newest first. Drafts are visible only in dev. */
export async function getPublishedPosts(): Promise<Post[]> {
  const all = await getCollection('posts', (p) => import.meta.env.DEV || !p.data.draft);
  const ids = new Set(all.map((p) => p.id));

  // Referential integrity: a relation must point to an existing post.
  for (const p of all) {
    for (const r of p.data.relates) {
      if (!ids.has(r.to)) {
        throw new Error(`[relazioni] "${p.id}" punta a "${r.to}" che non esiste (o è bozza).`);
      }
    }
  }
  return all.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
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
