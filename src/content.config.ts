import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Typed relations between posts (the "map" of the site).
export const RELATION_TYPES = ['cita', 'estende', 'analogo', 'contraddice', 'applica'] as const;

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().min(3),
    description: z.string().min(10).max(200),
    publishedAt: z.coerce.date(),
    draft: z.boolean().default(false),
    // Reading depth, shown to the reader before they commit.
    level: z.enum(['per-chiunque', 'scavare', 'tecnico']).default('per-chiunque'),
    tags: z.array(z.string()).default([]),
    relates: z
      .array(
        z.object({
          to: z.string(), // slug of another post
          type: z.enum(RELATION_TYPES),
          note: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

export const collections = { posts };
