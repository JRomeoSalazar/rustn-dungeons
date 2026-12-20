/** Comprueba cada enlace de dist/: páginas, ficheros, webs externas y sus anclas. */
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { collectLinks, missingAnchors } from './lib/links.ts';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TIMEOUT_MS = 20_000;

async function checkInternal(path: string): Promise<string | null> {
  const file = path.endsWith('/') ? join(DIST, path, 'index.html') : join(DIST, path);
  return (await stat(file).catch(() => null))?.isFile() ? null : 'no existe en dist';
}

async function checkExternal(page: string, anchors: Set<string>): Promise<string | null> {
  const response = await fetch(page, { signal: AbortSignal.timeout(TIMEOUT_MS) }).catch((error: Error) => error);
  if (response instanceof Error) return response.message;
  if (!response.ok) return `HTTP ${response.status}`;
  if (anchors.size === 0) return null;
  const missing = missingAnchors(await response.text(), anchors);
  return missing.length ? `faltan las anclas ${missing.join(', ')}` : null;
}

const files = (await readdir(DIST, { recursive: true })).filter((f) => f.endsWith('.html'));
const pages = await Promise.all(files.map(async (file) => ({ file, html: await readFile(join(DIST, file), 'utf8') })));
const { targets, broken: brokenAnchors } = collectLinks(pages);

const results = await Promise.all(
  [...targets].map(async ([page, anchors]) => [page, await (page.startsWith('http') ? checkExternal(page, anchors) : checkInternal(page))] as const),
);
const broken = [...results.filter(([, problem]) => problem), ...brokenAnchors.map((anchor) => [anchor, 'el ancla no existe'] as const)];
for (const [page, problem] of broken) console.error(`✗ ${page}: ${problem}`);
console.log(`${broken.length ? '✗' : '✓'} ${targets.size} destinos comprobados, ${broken.length} rotos`);
process.exit(broken.length ? 1 : 0);
