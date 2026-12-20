import { z } from 'astro/zod';

const wrongOrRight = (option: { correct: boolean; misconception?: string }) =>
  option.correct !== Boolean(option.misconception);
const misconceptionRule = {
  message: 'Toda opción incorrecta necesita `misconception`, y la correcta no debe tenerla',
};

const baseOption = z.object({
  correct: z.boolean().default(false),
  /** Malentendido concreto que lleva a elegir esta opción. No se muestra: documenta el porqué. */
  misconception: z.string().optional(),
  feedback: z.string(),
});

const option = baseOption.extend({ text: z.string() }).refine(wrongOrRight, misconceptionRule);
const outputOption = baseOption
  .extend({
    /** Salida propuesta. La opción correcta no la escribe: la pone el compilador. */
    stdout: z.string().optional(),
    compiles: z.boolean().default(true),
  })
  .refine(wrongOrRight, misconceptionRule);
const errorOption = baseOption
  .extend({ code: z.string().regex(/^E\d{4}$/), text: z.string() })
  .refine(wrongOrRight, misconceptionRule);
const lineOption = baseOption.extend({ marker: z.string() }).refine(wrongOrRight, misconceptionRule);

const oneCorrect = (options: { correct: boolean }[]) =>
  options.length >= 2 && options.filter((o) => o.correct).length === 1;
const choices = <T extends z.ZodType<{ correct: boolean }>>(schema: T) =>
  z.array(schema).refine(oneCorrect, { message: 'Hace falta exactamente una opción correcta' });

const common = {
  title: z.string(),
  prompt: z.string(),
  why: z.object({ question: z.string(), options: choices(option) }),
};

export const challengeSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('output'), ...common, options: choices(outputOption) }),
  z.object({
    type: z.literal('error'),
    ...common,
    lines: choices(lineOption),
    options: choices(errorOption),
  }),
  z.object({
    type: z.literal('gaps'),
    ...common,
    gaps: z.array(z.object({ id: z.string(), label: z.string(), options: choices(option) })).min(1),
  }),
]);

export const lessonSchema = z.object({
  world: z.string(),
  order: z.number().int(),
  kind: z.enum(['install', 'level', 'boss']),
  title: z.string(),
  summary: z.string(),
  hook: z.string(),
  /** Ids de src/data/concepts.ts que se enseñan aquí por primera vez. */
  introduces: z.array(z.string()),
  links: z.array(z.object({ label: z.string(), url: z.url() })).min(1),
  challenges: z.array(z.string()),
  checkpoint: z.string(),
  checkpointNote: z.string(),
});

export const worldSchema = z.object({
  order: z.number().int(),
  name: z.string(),
  topics: z.string(),
  playable: z.boolean(),
});

export type Challenge = z.infer<typeof challengeSchema>;
export type LessonData = z.infer<typeof lessonSchema>;
