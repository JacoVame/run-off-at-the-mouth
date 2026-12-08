import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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

export const collections = { posts, concepts, howto };
