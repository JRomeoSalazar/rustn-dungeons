import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { collectLinks, idsIn, missingAnchors } from '../../scripts/lib/links.ts';
import { mapLimit } from '../../scripts/lib/map-limit.ts';
import { addOutline, encodePng, parseGrid } from '../../scripts/lib/png.ts';
import { palette } from '../../src/data/palette.ts';

// Sprites
test('parseGrid lee una rejilla', () => {
  assert.deepEqual(parseGrid('x', '.k\nk.\n'), [['.', 'k'], ['k', '.']]);
});

test('parseGrid rechaza filas desiguales y colores fuera de la paleta', () => {
  assert.throws(() => parseGrid('roto', '..\n...'), /roto: la fila 2 mide 3 y debe medir 2/);
  assert.throws(() => parseGrid('roto', '.z'), /color "z" fuera de la paleta/);
});

test('addOutline rodea la figura sin pisarla ni llenar las esquinas', () => {
  const grid = ['...', '.o.', '...'].map((row) => [...row]);
  assert.deepEqual(addOutline(grid).map((row) => row.join('')), ['.k.', 'kok', '.k.']);
});

test('parseGrid añade el contorno solo si se pide', () => {
  assert.deepEqual(parseGrid('x', '# outline\n.o'), [['k', 'o']]);
  assert.deepEqual(parseGrid('x', '.o'), [['.', 'o']]);
});

const chunkData = (png: Buffer, type: string) => {
  const at = png.indexOf(type);
  return png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4));
};

test('encodePng escribe las medidas, ya escaladas', () => {
  const header = chunkData(encodePng([['k', '.', 'k']], 4), 'IHDR');
  assert.deepEqual([header.readUInt32BE(0), header.readUInt32BE(4)], [12, 4]);
});

test('encodePng guarda cada píxel como índice de la paleta, con el 0 transparente', () => {
  const png = encodePng([['.', 'k'], ['d', '.']]);
  assert.deepEqual([...inflateSync(chunkData(png, 'IDAT'))], [0, 0, 1, 0, 2, 0]);
  assert.equal(chunkData(png, 'PLTE').subarray(3, 6).toString('hex'), palette.k.hex.slice(1));
  assert.deepEqual([...chunkData(png, 'tRNS')], [0]);
});

// Enlaces
test('idsIn y missingAnchors leen las anclas de una página', () => {
  const html = '<h2 id="uno">a</h2><p class="x" id="dos">';
  assert.deepEqual(idsIn(html), new Set(['uno', 'dos']));
  assert.deepEqual(missingAnchors(html, new Set(['uno', 'tres'])), ['tres']);
});

test('collectLinks agrupa las anclas por destino', () => {
  const html = '<a href="/a/#x"></a><a data-href="/a/#y"></a><img src="/b.png">';
  const { targets } = collectLinks([{ file: 'p', html }, { file: 'q', html: '<a href="/a/">' }]);
  assert.deepEqual(targets, new Map([['/a/', new Set(['x', 'y'])], ['/b.png', new Set()]]));
});

test('collectLinks detecta anclas rotas en la propia página', () => {
  const html = '<main id="ok"><a href="#ok"></a><a href="#nada"></a>';
  assert.deepEqual(collectLinks([{ file: 'p.html', html }]).broken, ['p.html#nada']);
});

// Concurrencia
test('mapLimit conserva el orden y no supera el límite', async () => {
  let running = 0;
  let peak = 0;
  const result = await mapLimit([3, 1, 2, 0], async (n) => {
    peak = Math.max(peak, ++running);
    await new Promise((resolve) => setTimeout(resolve, n));
    running--;
    return n * 10;
  }, 2);
  assert.deepEqual(result, [30, 10, 20, 0]);
  assert.equal(peak, 2);
});

test('mapLimit propaga el fallo de una tarea', async () => {
  await assert.rejects(mapLimit([1], () => Promise.reject(new Error('roto'))), /roto/);
});
