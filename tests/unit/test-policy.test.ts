import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countTests, importedModules, shareProblems, untestedProblems } from '../../scripts/lib/test-policy.ts';

test('countTests cuenta los tests de TypeScript y de Rust', () => {
  assert.equal(countTests("test('a', () => {});\n  test(`b`, () => {});\nit('c', () => {});\n"), 3);
  assert.equal(countTests('#[test]\nfn a() {}\n\n    #[test]\n    fn b() {}\n'), 2);
});

test('countTests no cuenta tests saltados, comentados ni otras llamadas', () => {
  assert.equal(countTests("test.skip('a');\n// test('b');\n// #[test]\ntest.describe('c');\n/x/.test('d');\nsplit('e');\n"), 0);
});

test('shareProblems acepta los límites exactos', () => {
  assert.deepEqual(shareProblems({ unit: 70, integration: 20, e2e: 10 }), []);
  assert.deepEqual(shareProblems({ unit: 80, integration: 15, e2e: 5 }), []);
});

test('shareProblems señala cada tipo fuera de su margen', () => {
  assert.deepEqual(shareProblems({ unit: 60, integration: 30, e2e: 10 }), [
    'unit: 60.0 % de los tests, debe estar entre 70 y 80 %',
    'integration: 30.0 % de los tests, debe estar entre 10 y 20 %',
  ]);
  assert.match(shareProblems({ unit: 80, integration: 19, e2e: 1 }).join(), /^e2e: 1\.0 %/);
});

test('shareProblems falla si no hay tests', () => {
  assert.deepEqual(shareProblems({ unit: 0, integration: 0, e2e: 0 }), ['no hay ningún test']);
});

test('importedModules resuelve las rutas e ignora paquetes y tipos', () => {
  const source = [
    "import { test } from 'node:test';",
    "import {\n  a,\n  b,\n} from '../../src/lib/map.ts';",
    "import type { C } from '../../src/lib/types.ts';",
    "const d = await import('../fixtures.ts');",
  ].join('\n');
  assert.deepEqual(importedModules('tests/unit/x.test.ts', source), ['src/lib/map.ts', 'tests/fixtures.ts']);
});

test('untestedProblems señala los módulos sin test ni excepción', () => {
  const problems = untestedProblems(['src/a.ts', 'src/b.ts', 'src/c.ts'], new Set(['src/a.ts']), { 'src/b.ts': 'motivo' });
  assert.deepEqual(problems, ['src/c.ts: ningún test unitario o de integración lo importa']);
});

test('untestedProblems señala las excepciones que sobran', () => {
  const problems = untestedProblems(['src/a.ts'], new Set(['src/a.ts']), { 'src/a.ts': 'motivo', 'src/gone.ts': 'motivo' });
  assert.equal(problems.length, 2);
  assert.match(problems[0]!, /^src\/a\.ts: sobra en EXEMPT/);
  assert.match(problems[1]!, /^src\/gone\.ts: sobra en EXEMPT/);
});
