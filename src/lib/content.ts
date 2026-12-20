import { getCollection, type CollectionEntry } from 'astro:content';
import rust from '../generated/rust.json';
import type { Generated, SnippetResult } from './generated.ts';

export const generated: Generated = rust;

const BOOK_ERRORS = 'https://doc.rust-lang.org/error_codes';
export const errorUrl = (code: string) => `${BOOK_ERRORS}/${code}.html`;

export type Lesson = CollectionEntry<'lessons'>;

export async function getLessons(): Promise<Lesson[]> {
  return (await getCollection('lessons')).sort((a, b) => a.data.order - b.data.order);
}

export function getSnippet(id: string): SnippetResult {
  const snippet = generated.snippets[id];
  if (!snippet) throw new Error(`No existe el snippet "${id}". ¿Has ejecutado npm run verify?`);
  return snippet;
}

const HTML_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => HTML_ENTITIES[c]!);

/** Markdown mínimo para textos cortos de los retos: `código` y *énfasis*. */
export const inline = (text: string) =>
  text
    .split(/(`[^`]+`)/)
    .map((part) =>
      part.length > 1 && part.startsWith('`')
        ? `<code>${escapeHtml(part.slice(1, -1))}</code>`
        : escapeHtml(part).replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>'),
    )
    .join('');

/** Barajado estable: el mismo reto sale siempre igual, pero la correcta no está siempre arriba. */
export function shuffle<T>(items: T[], seed: string): T[] {
  let state = [...seed].reduce((hash, c) => Math.imul(hash ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Números de línea de `after` que no estaban en `before` (subsecuencia común más larga). */
export function addedLines(before: string, after: string): Set<number> {
  const a = before.split('\n');
  const b = after.split('\n');
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i]![j] = a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  const added = new Set<number>();
  for (let i = 0, j = 0; j < b.length; ) {
    if (i < a.length && a[i] === b[j]) (i++, j++);
    else if (i < a.length && table[i + 1]![j]! >= table[i]![j + 1]!) i++;
    else added.add(++j);
  }
  return added;
}
