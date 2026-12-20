import assert from 'node:assert/strict';
import { test } from 'node:test';
import { place } from '../../src/lib/map.ts';

const route = (columns: number, total: number) => Array.from({ length: total }, (_, i) => place(i, columns, total));

test('la primera fila avanza hacia la derecha y baja al final', () => {
  assert.deepEqual(route(3, 9).slice(0, 3).map((p) => [p.row, p.column, p.exit]), [[1, 1, 'right'], [1, 2, 'right'], [1, 3, 'down']]);
});

test('la segunda fila vuelve hacia la izquierda', () => {
  assert.deepEqual(route(3, 9).slice(3, 6).map((p) => [p.row, p.column, p.exit]), [[2, 3, 'left'], [2, 2, 'left'], [2, 1, 'down']]);
});

test('el último nivel no tiene salida, acabe donde acabe', () => {
  for (const total of [4, 5, 12]) assert.equal(route(4, total).at(-1)!.exit, 'none');
});

test('cada nivel queda pegado al siguiente y ninguno se solapa', () => {
  const cells = route(4, 12);
  cells.slice(1).forEach((cell, i) => {
    assert.equal(Math.abs(cell.row - cells[i]!.row) + Math.abs(cell.column - cells[i]!.column), 1);
  });
  assert.equal(new Set(cells.map((c) => `${c.row},${c.column}`)).size, 12);
});
