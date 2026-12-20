import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addedLines, escapeHtml, inline, shuffle } from '../../src/lib/text.ts';

test('escapeHtml neutraliza los caracteres de HTML', () => {
  assert.equal(escapeHtml('<b a="1">&</b>'), '&lt;b a=&quot;1&quot;&gt;&amp;&lt;/b&gt;');
});

test('inline convierte `código` y *énfasis*', () => {
  assert.equal(inline('usa `mut` o *shadowing*'), 'usa <code>mut</code> o <em>shadowing</em>');
});

test('inline escapa dentro y fuera del código', () => {
  assert.equal(inline('a < b y `Vec<T>`'), 'a &lt; b y <code>Vec&lt;T&gt;</code>');
});

test('inline no toca los asteriscos del código ni los sueltos', () => {
  assert.equal(inline('`a * b * c`'), '<code>a * b * c</code>');
  assert.equal(inline('los dos lados del * y 2 * 3'), 'los dos lados del * y 2 * 3');
});

test('shuffle conserva todos los elementos y no modifica el original', () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(items, 'reto').sort(), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5]);
});

test('shuffle da siempre el mismo orden para la misma semilla', () => {
  assert.deepEqual(shuffle([1, 2, 3, 4], '1-1'), shuffle([1, 2, 3, 4], '1-1'));
});

test('shuffle reparte la primera opción por todas las posiciones', () => {
  const positions = new Set(Array.from({ length: 50 }, (_, i) => shuffle(['correct', 'b', 'c'], `reto-${i}`).indexOf('correct')));
  assert.equal(positions.size, 3);
});

test('addedLines no marca nada si el código es igual', () => {
  assert.deepEqual(addedLines('a\nb', 'a\nb'), new Set());
});

test('addedLines marca lo insertado en medio y al final', () => {
  assert.deepEqual(addedLines('a\nb', 'a\nx\nb\ny'), new Set([2, 4]));
});

test('addedLines ignora lo borrado y marca lo sustituido', () => {
  assert.deepEqual(addedLines('a\nb\nc', 'a\nc'), new Set());
  assert.deepEqual(addedLines('a\nb\nc', 'a\nB\nc'), new Set([2]));
});
