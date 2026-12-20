/** Convierte las rejillas de texto de src/sprites en PNG con los 16 colores de la paleta. */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { encodePng, parseGrid } from './lib/png.ts';

const ROOT = new URL('../', import.meta.url).pathname;
const ICON_SCALE = 4;

const sourceDir = join(ROOT, 'src/sprites');
const outDir = join(ROOT, 'public/sprites');
await mkdir(outDir, { recursive: true });
const files = (await readdir(sourceDir)).filter((f) => f.endsWith('.txt'));
for (const file of files) {
  const name = file.replace('.txt', '');
  const grid = parseGrid(name, await readFile(join(sourceDir, file), 'utf8'));
  await writeFile(join(outDir, `${name}.png`), encodePng(grid));
  if (name === 'candil') await writeFile(join(outDir, 'favicon.png'), encodePng(grid, ICON_SCALE));
}
console.log(`✓ ${files.length} sprites`);
