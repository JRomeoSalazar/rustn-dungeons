import assert from 'node:assert/strict';
import { test } from 'node:test';
import { challengeSchema, lessonSchema } from '../../src/content/schema.ts';
import { rawError, rawGaps, rawOutput } from '../fixtures.ts';

const rejects = (raw: object, reason: RegExp) => {
  const result = challengeSchema.safeParse(raw);
  assert.equal(result.success, false);
  assert.match(result.error!.message, reason);
};

test('acepta los tres tipos de reto', () => {
  for (const raw of [rawOutput(), rawError(), rawGaps()]) assert.equal(challengeSchema.safeParse(raw).success, true);
});

test('rechaza un tipo de reto desconocido', () => {
  rejects({ ...rawOutput(), type: 'memory' }, /type/);
});

test('rechaza una opción incorrecta sin malentendido', () => {
  const raw = rawOutput();
  raw.options[1] = { feedback: 'mal', stdout: 'otra' } as never;
  rejects(raw, /misconception/);
});

test('rechaza una opción correcta con malentendido', () => {
  const raw = rawOutput();
  raw.options[0] = { ...raw.options[0]!, misconception: 'sobra' } as never;
  rejects(raw, /misconception/);
});

test('exige exactamente una opción correcta', () => {
  const none = { ...rawOutput(), options: [rawOutput().options[1], rawOutput().options[1]] };
  const two = { ...rawOutput(), options: [rawOutput().options[0], rawOutput().options[0]] };
  for (const raw of [none, two]) rejects(raw, /exactamente una/);
});

test('exige al menos una alternativa', () => {
  rejects({ ...rawOutput(), options: [rawOutput().options[0]] }, /exactamente una/);
});

test('todo reto lleva su pregunta de por qué', () => {
  const { why: _, ...raw } = rawOutput();
  rejects(raw, /why/);
});

test('los códigos de error tienen la forma E0000', () => {
  const raw = rawError();
  raw.options[0]!.code = '382';
  rejects(raw, /code/);
});

const lesson = {
  world: 'mina', order: 1, kind: 'level', title: 't', summary: 's', hook: 'h', introduces: [],
  links: [{ label: 'Book', url: 'https://doc.rust-lang.org/book/' }], challenges: ['1-1'], checkpoint: '1-1', checkpointNote: 'n',
};

test('una lección necesita al menos un enlace con URL válida', () => {
  assert.equal(lessonSchema.safeParse(lesson).success, true);
  assert.equal(lessonSchema.safeParse({ ...lesson, links: [] }).success, false);
  assert.equal(lessonSchema.safeParse({ ...lesson, links: [{ label: 'Book', url: 'book/ch04' }] }).success, false);
});
