import { challengeSchema, type Challenge } from '../src/content/schema.ts';
import type { SnippetResult } from '../src/lib/generated.ts';

const right = { correct: true, feedback: 'bien' };
const wrong = { misconception: 'cree otra cosa', feedback: 'mal' };
const common = {
  title: 'Reto',
  prompt: '¿Qué pasa?',
  why: { question: '¿Por qué?', options: [{ ...right, text: 'a' }, { ...wrong, text: 'b' }] },
};

/** Retos en bruto, como salen del YAML. Cada llamada da uno nuevo para poder estropearlo. */
export const rawOutput = () => ({ type: 'output', ...common, options: [{ ...right }, { ...wrong, stdout: 'otra' }] });
export const rawError = () => ({
  type: 'error',
  ...common,
  lines: [{ ...right, marker: 'use' }, { ...wrong, marker: 'move' }],
  options: [{ ...right, code: 'E0382', text: 'movido' }, { ...wrong, code: 'E0384', text: 'inmutable' }],
});
export const rawGaps = () => ({
  type: 'gaps',
  ...common,
  gaps: [{ id: 'value', label: 'Valor', options: [{ ...right, text: '1 + 1' }, { ...wrong, text: '1 + 1;' }] }],
});

type ChallengeOf<T> = Extract<Challenge, { type: T }>;
export const output = (raw: object = rawOutput()) => challengeSchema.parse(raw) as ChallengeOf<'output'>;
export const error = (raw: object = rawError()) => challengeSchema.parse(raw) as ChallengeOf<'error'>;
export const gaps = (raw: object = rawGaps()) => challengeSchema.parse(raw) as ChallengeOf<'gaps'>;

export const GAPS_SOURCE = 'fn main() {\n    let total = { /*<value*/1 + 1/*>*/ };\n    println!("{total}");\n}\n';

export const snippet = (changes: Partial<SnippetResult> = {}): SnippetResult => ({
  code: '',
  markers: {},
  compiles: true,
  stdout: 'real',
  errors: [],
  ...changes,
});
export const failing = (code: string, line: number, markers: Record<string, number>) =>
  snippet({ compiles: false, stdout: '', markers, errors: [{ code, line, message: '', rendered: '' }] });
