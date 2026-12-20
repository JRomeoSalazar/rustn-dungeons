/** Convierte las rejillas de texto de src/sprites en PNG con los 16 colores de la paleta. */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { palette, type PaletteKey } from '../src/data/palette.ts';

const ROOT = new URL('../', import.meta.url).pathname;
const EMPTY = '.';
const OUTLINE_INK = 'k';
const ICON_SCALE = 4;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const COLOR_TYPE_INDEXED = 3;

const keys = Object.keys(palette) as PaletteKey[];

function parseGrid(name: string, raw: string): string[][] {
  const lines = raw.trimEnd().split('\n');
  const outlined = lines[0] === '# outline';
  const grid = (outlined ? lines.slice(1) : lines).map((line) => [...line]);
  const width = grid[0]?.length ?? 0;
  grid.forEach((row, y) => {
    if (row.length !== width) throw new Error(`${name}: la fila ${y + 1} mide ${row.length} y debe medir ${width}`);
    const unknown = row.find((c) => c !== EMPTY && !keys.includes(c as PaletteKey));
    if (unknown) throw new Error(`${name}: color "${unknown}" fuera de la paleta (fila ${y + 1})`);
  });
  return outlined ? addOutline(grid) : grid;
}

/** Rodea la figura con un contorno de 1 píxel para que destaque sobre cualquier fondo. */
function addOutline(grid: string[][]): string[][] {
  const solid = (x: number, y: number) => (grid[y]?.[x] ?? EMPTY) !== EMPTY;
  return grid.map((row, y) =>
    row.map((cell, x) => {
      if (cell !== EMPTY) return cell;
      const touches = solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1);
      return touches ? OUTLINE_INK : EMPTY;
    }),
  );
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function encodePng(grid: string[][], scale = 1): Buffer {
  const width = grid[0]!.length * scale;
  const height = grid.length * scale;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, COLOR_TYPE_INDEXED, 0, 0, 0], 8);
  const colors = Buffer.from(['000000', ...keys.map((k) => palette[k].hex.slice(1))].join(''), 'hex');
  const pixels = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = grid[Math.floor(y / scale)]![Math.floor(x / scale)]!;
      pixels[y * (width + 1) + 1 + x] = cell === EMPTY ? 0 : keys.indexOf(cell as PaletteKey) + 1;
    }
  }
  return Buffer.concat([
    PNG_SIGNATURE,
    chunk('IHDR', header),
    chunk('PLTE', colors),
    chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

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
