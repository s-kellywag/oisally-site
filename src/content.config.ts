
import { defineCollection, z } from 'astro:content';

const projects = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    status: z.enum(['live', 'in-progress', 'coming-soon']),
    order: z.number(),
    locale: z.enum(['en', 'pt']).default('en'),
  }),
});

// i18n content directories (en primary, pt Phase 2)
const en = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    locale: z.literal('en').default('en'),
  }),
});

const pt = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    locale: z.literal('pt').default('pt'),
  }),
});

const studio = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    kind: z.enum(['release', 'demo', 'liner-note']),
    summary: z.string(),
    order: z.number(),
    status: z.enum(['live', 'in-progress', 'coming-soon']).default('coming-soon'),
    locale: z.enum(['en', 'pt']).default('en'),
    accent: z.string().optional(),
  }),
});

export const collections = { projects, en, pt, studio };
