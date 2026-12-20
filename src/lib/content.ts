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
  if (!snippet) throw new Error(`No existe el snippet "${id}". ¿Has ejecutado bun run verify?`);
  return snippet;
}
