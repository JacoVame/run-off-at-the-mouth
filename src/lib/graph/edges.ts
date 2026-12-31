// Pure edge assembly + referential integrity for the map (no Astro). Unit-tested.
import { RELATION_DISTANCE, TAG_DISTANCE_BASE, ABOUT_DISTANCE } from './config.ts';

export interface PostIn {
  id: string;
  tags: string[];
  concepts: string[];
  relates: { to: string; type: keyof typeof RELATION_DISTANCE; note?: string }[];
}
export interface ConceptIn {
  id: string;
  relates: { to: string; type: keyof typeof RELATION_DISTANCE; note?: string }[];
}
export interface Edge {
  a: string; // node id (posts and concepts share one id space via prefix, see nodeId)
  b: string;
  type: string; // relation type | 'about' | 'tag'
  alt?: string[]; // other relations written between the same two: under other weights one of them may be the closest (EX2)
  distance: number;
  derived: boolean; // not written by the author
  note?: string;
  directed: boolean;
}

/** Posts and concepts may share a slug: keep them apart in the graph. */
export const postNode = (id: string) => `p:${id}`;
export const conceptNode = (id: string) => `c:${id}`;

/** Throws a clear error if anything points to something that does not exist. */
export function checkIntegrity(posts: PostIn[], concepts: ConceptIn[]): void {
  const pids = new Set(posts.map((p) => p.id));
  const cids = new Set(concepts.map((c) => c.id));
  for (const p of posts) {
    for (const r of p.relates)
      if (!pids.has(r.to)) throw new Error(`[relazioni] "${p.id}" punta a "${r.to}" che non esiste (o è bozza).`);
    for (const c of p.concepts)
      if (!cids.has(c)) throw new Error(`[concetti] "${p.id}" parla di "${c}", che non è in src/content/concepts/.`);
  }
  for (const c of concepts)
    for (const r of c.relates)
      if (!cids.has(r.to)) throw new Error(`[concetti] "${c.id}" punta a "${r.to}" che non esiste.`);
}

/**
 * Concepts to show: those that at least one of `posts` is about (posts already filtered by publication).
 * Relations to a hidden concept go with it. Integrity is checked on every concept first, so a wrong slug
 * fails the build even in a concept nobody sees yet (spec F2b, F2b-7).
 */
export function visibleConcepts<C extends ConceptIn>(posts: PostIn[], concepts: C[]): { shown: C[]; hidden: string[] } {
  checkIntegrity(posts, concepts);
  const named = new Set(posts.flatMap((p) => p.concepts));
  return {
    shown: concepts.filter((c) => named.has(c.id)).map((c) => ({ ...c, relates: c.relates.filter((r) => named.has(r.to)) })),
    hidden: concepts.filter((c) => !named.has(c.id)).map((c) => c.id),
  };
}

export function buildEdges(posts: PostIn[], concepts: ConceptIn[]): { edges: Edge[]; authoredEdges: number } {
  checkIntegrity(posts, concepts);
  const map = new Map<string, Edge>();
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const put = (e: Edge) => {
    const k = key(e.a, e.b);
    const prev = map.get(k);
    if (!prev) { map.set(k, e); return; }
    const [win, lose] = e.distance < prev.distance ? [e, prev] : [prev, e];
    const alt = [...new Set([lose.type, ...(prev.alt ?? [])])].filter((t) => t !== win.type);
    map.set(k, alt.length ? { ...win, alt } : win);
  };

  for (const p of posts) {
    for (const r of p.relates)
      put({ a: postNode(p.id), b: postNode(r.to), type: r.type, distance: RELATION_DISTANCE[r.type], derived: false, note: r.note, directed: true });
    for (const c of new Set(p.concepts))
      put({ a: postNode(p.id), b: conceptNode(c), type: 'about', distance: ABOUT_DISTANCE, derived: false, directed: true });
  }
  for (const c of concepts)
    for (const r of c.relates)
      put({ a: conceptNode(c.id), b: conceptNode(r.to), type: r.type, distance: RELATION_DISTANCE[r.type], derived: false, note: r.note, directed: true });

  const authoredEdges = map.size;
  // Weak derived edges from shared tags, post-post only, never over an authored edge.
  for (let i = 0; i < posts.length; i++) {
    for (let j = i + 1; j < posts.length; j++) {
      const shared = posts[i].tags.filter((t) => posts[j].tags.includes(t)).length;
      const a = postNode(posts[i].id);
      const b = postNode(posts[j].id);
      if (shared > 0 && !map.has(key(a, b)))
        map.set(key(a, b), { a, b, type: 'tag', distance: TAG_DISTANCE_BASE / shared, derived: true, directed: false });
    }
  }
  return { edges: [...map.values()], authoredEdges };
}
