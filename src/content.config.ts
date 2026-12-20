import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { challengeSchema, lessonSchema, worldSchema } from './content/schema.ts';

const challenges = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/challenges' }),
  schema: challengeSchema,
});

const worlds = defineCollection({
  loader: file('src/content/worlds.yaml'),
  schema: worldSchema,
});

const lessons = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/lessons' }),
  schema: lessonSchema.extend({
    world: reference('worlds'),
    challenges: z.array(reference('challenges')),
  }),
});

export const collections = { challenges, worlds, lessons };
