import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { DAY, KINDS, WHEN, entryProblems, type Entry } from './lib/chi/timeline';

// Typed relations between posts (the "map" of the site).
export const RELATION_TYPES = ['cita', 'estende', 'analogo', 'contraddice', 'applica'] as const;
export const CONCEPT_KINDS = ['persona', 'idea', 'teorema', 'opera'] as const;

const relation = z.object({
  to: z.string(), // slug of another item of the same kind
  type: z.enum(RELATION_TYPES),
  note: z.string().optional(),
});

// A concept is a person, idea, theorem or work that articles are ABOUT. Written by the author only.
const concepts = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!**/_*'], base: './src/content/concepts' }),
  schema: z.object({
    name: z.string().min(2),
    kind: z.enum(CONCEPT_KINDS),
    summary: z.string().max(200).optional(),
    relates: z.array(relation).default([]),
  }),
});

// POSTS_DIR swaps the posts folder for a test fixture (Playwright project "fixture", spec F4c-4/F4c-21); never set in builds.
const posts = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!**/_*'], base: process.env.POSTS_DIR ?? './src/content/posts' }),
  schema: z.object({
    title: z.string().min(3),
    description: z.string().min(10).max(200),
    publishedAt: z.coerce.date(),
    // Optional: last substantive revision, shown next to the date (review F4b, A4). Must not precede publishedAt.
    updatedAt: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    // Reading depth, shown to the reader before they commit.
    level: z.enum(['per-chiunque', 'scavare', 'tecnico']).default('per-chiunque'),
    tags: z.array(z.string()).default([]),
    relates: z.array(relation).default([]),
    concepts: z.array(z.string()).default([]), // slugs in src/content/concepts
  }),
});

// «Come è fatto» (spec docs/spec/DOC-how-its-done.md): one Markdown file per question; the file name is the slug and
// must be one of DOC_PAGES in src/lib/doc.ts, which also holds the question (the page title) and the order.
const howto = defineCollection({
  loader: glob({ pattern: ['*.md', '!_*'], base: './src/content/come-e-fatto' }),
  schema: z.object({ order: z.number().int().min(1).max(7) }),
});


// «Chi sono» (spec docs/spec/CHI-chi-sono.md, ADR-CHI-1): one typed source for the timeline and the CV. YAML is parsed by
// Astro's own file() loader (astro/dist/content/loaders/file.js handles json, yml/yaml and toml; no new dependency).
// Two files, not one: file() reads one array or id-keyed map per file, and a custom parser would need a YAML library.
const when = z.string().regex(WHEN, 'YYYY or YYYY-MM');
const whenOrToday = z.union([when, z.literal('oggi')]);
const timeline = defineCollection({
  loader: file('./src/data/chi/voci.yaml'),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    kind: z.enum(KINDS),
    title: z.string().min(2),
    org: z.string().optional(),
    place: z.string().optional(),
    start: when,
    end: whenOrToday.optional(),
    roles: z.array(z.object({ title: z.string().min(2), start: when, end: whenOrToday.optional() })).optional(),
    items: z.array(z.object({ title: z.string().min(2), area: z.string().optional(), completed: z.string().regex(DAY), link: z.string().url().startsWith('https://').optional() })).optional(),
    summary: z.string().max(200).optional(),
    links: z.array(z.string().url().startsWith('https://')).optional(),
    overlapNote: z.string().min(3).optional(),
    source: z.string().min(2),
    status: z.enum(['confermato', 'da-verificare']),
  }).superRefine((e, ctx) => {
    for (const message of entryProblems(e as Entry)) ctx.addIssue({ code: 'custom', message });
  }),
});
const ere = defineCollection({
  loader: file('./src/data/chi/ere.yaml'),
  schema: z.object({ id: z.string().regex(/^[a-z0-9-]+$/), title: z.string().min(2), start: when, end: whenOrToday }),
});

export const collections = { posts, concepts, howto, timeline, ere };
