/** Comprueba cada enlace de dist/: páginas, ficheros, webs externas y sus anclas. */
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TIMEOUT_MS = 20_000;

const ids = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

async function checkInternal(path: string): Promise<string | null> {
  const file = path.endsWith('/') ? join(DIST, path, 'index.html') : join(DIST, path);
  return (await stat(file).catch(() => null))?.isFile() ? null : 'no existe en dist';
}

async function checkExternal(page: string, anchors: Set<string>): Promise<string | null> {
  const response = await fetch(page, { signal: AbortSignal.timeout(TIMEOUT_MS) }).catch((error: Error) => error);
  if (response instanceof Error) return response.message;
  if (!response.ok) return `HTTP ${response.status}`;
  if (anchors.size === 0) return null;
  const found = ids(await response.text());
  const missing = [...anchors].filter((anchor) => !found.has(anchor));
  return missing.length ? `faltan las anclas ${missing.join(', ')}` : null;
}

const files = (await readdir(DIST, { recursive: true })).filter((f) => f.endsWith('.html'));
const targets = new Map<string, Set<string>>();
for (const file of files) {
  const html = await readFile(join(DIST, file), 'utf8');
  for (const [, url = ''] of html.matchAll(/(?:data-href|href|src)="([^"]+)"/g)) {
    const [page = '', anchor] = url.split('#');
    if (!page) {
      if (anchor && !ids(html).has(anchor)) targets.set(`/${file}#${anchor}`, new Set());
      continue;
    }
    const anchors = targets.get(page) ?? new Set();
    if (anchor) anchors.add(anchor);
    targets.set(page, anchors);
  }
}

const results = await Promise.all(
  [...targets].map(async ([page, anchors]) => [page, await (page.startsWith('http') ? checkExternal(page, anchors) : checkInternal(page))] as const),
);
const broken = results.filter(([, problem]) => problem);
for (const [page, problem] of broken) console.error(`✗ ${page}: ${problem}`);
console.log(`${broken.length ? '✗' : '✓'} ${targets.size} destinos comprobados, ${broken.length} rotos`);
process.exit(broken.length ? 1 : 0);
