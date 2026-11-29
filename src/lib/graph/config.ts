// Tunable ASSUMPTIONS of the Esplora map. None of these numbers is a law of nature:
// they are editorial choices, shown to the reader on the page ("Come è calcolato").
// Distance = conceptual remoteness (smaller = closer). Strength used by PageRank/Louvain/layout = 1 / distance.

export const RELATION_DISTANCE = {
  estende: 1, // B builds directly on A
  contraddice: 1, // B argues against A: tight intellectual link
  applica: 1.5, // B applies A to a case
  analogo: 2, // B has the same shape as A in another domain
  cita: 3, // B only mentions A
} as const;

/** A post that is ABOUT a concept: the author states it, so it is a close link. Two posts sharing a concept end up at 2 x this. */
export const ABOUT_DISTANCE = 1.5;

/** Edge derived (not authored) from shared tags: weak by design. distance = base / sharedTags. */
export const TAG_DISTANCE_BASE = 4;

/** Relation types that imply "read A before B" (B depends on A). */
export const PREREQUISITE_TYPES = ['estende', 'applica'] as const;

/** Below this many nodes, structural metrics are shown but flagged as not meaningful. */
export const MIN_NODES_FOR_METRICS = 6;

export const LAYOUT_SEED = 20260101;
export const VIEW = { w: 1000, h: 640, pad: 70 } as const;
