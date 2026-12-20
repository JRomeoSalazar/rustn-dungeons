import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiagnostics } from '../../scripts/lib/diagnostics.ts';

const diagnostic = (changes: object) =>
  JSON.stringify({ level: 'error', message: 'm', code: { code: 'E0382' }, rendered: 'texto\n\n', spans: [{ line_start: 4, is_primary: true }], ...changes });

test('toma la línea principal, no la primera que aparece', () => {
  const spans = [{ line_start: 2, is_primary: false }, { line_start: 5, is_primary: true }];
  assert.deepEqual(parseDiagnostics(diagnostic({ spans })).errors, [{ code: 'E0382', line: 5, message: 'm', rendered: 'texto' }]);
});

test('separa errores y avisos', () => {
  const { errors, warnings } = parseDiagnostics(`${diagnostic({})}\n${diagnostic({ level: 'warning', message: 'sin usar' })}`);
  assert.equal(errors.length, 1);
  assert.deepEqual(warnings, ['sin usar']);
});

test('ignora los resúmenes sin posición y el texto suelto', () => {
  assert.deepEqual(parseDiagnostics(`ruido\n${diagnostic({ spans: [], message: 'aborting' })}\n`), { errors: [], warnings: [] });
});

test('admite errores sin código', () => {
  assert.equal(parseDiagnostics(diagnostic({ code: null })).errors[0]!.code, '');
});
