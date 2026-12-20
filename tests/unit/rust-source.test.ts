import assert from 'node:assert/strict';
import { test } from 'node:test';
import { concepts, notYetTaught } from '../../src/data/concepts.ts';
import { parseSource, stripForConcepts } from '../../src/lib/rust-source.ts';

test('parseSource quita las marcas y recuerda su línea', () => {
  const { code, markers } = parseSource('let a = 1;\nlet b = 2; //@second\n');
  assert.equal(code, 'let a = 1;\nlet b = 2;');
  assert.deepEqual(markers, { second: 2 });
});

test('parseSource deja la solución en cada hueco', () => {
  const { code, gaps } = parseSource('f(/*<one*/a/*>*/, /*<two*/b + 1/*>*/)');
  assert.equal(code, 'f(a, b + 1)');
  assert.deepEqual(gaps, { one: 'a', two: 'b + 1' });
});

test('parseSource rellena los huecos con lo que se le pida', () => {
  const { code, gaps } = parseSource('f(/*<one*/a/*>*/)', (id, solution) => `${id}:${solution}`);
  assert.equal(code, 'f(one:a)');
  assert.deepEqual(gaps, { one: 'a' });
});

test('parseSource respeta los comentarios normales', () => {
  assert.equal(parseSource('let a = 1; // correo @casa').code, 'let a = 1; // correo @casa');
});

test('stripForConcepts quita textos, caracteres y comentarios', () => {
  assert.doesNotMatch(stripForConcepts(`f("if \\" mut", 'x'); // while`), /if|mut|x|while/);
});

test('stripForConcepts ignora la pieza sellada pero no lo que la rodea', () => {
  const code = 'let a;\n// PIEZA SELLADA: x\nmatch y {}\n// FIN DE LA PIEZA SELLADA\nlet b;';
  assert.doesNotMatch(stripForConcepts(code), /match/);
  assert.match(stripForConcepts(code), /let a[\s\S]*let b/);
});

/** Un ejemplo mínimo por concepto detectable. */
const USES: Record<string, string> = {
  main: 'fn main() {}',
  println: 'print!("hola");',
  let: 'let a;',
  mut: 'mut a',
  compound: 'a -= 1;',
  interpolation: '"{gold}"',
  types: 'a: f64',
  cast: 'a as b',
  fn: 'fn fight() {}',
  return: '-> a',
  if: 'if a {}',
  'if-expression': 'a = if b {}',
  logic: 'a && b',
  for: 'for a in b',
  while: 'while a {}',
  loop: 'break;',
  string: 'String::new()',
  format: 'format!("a")',
  clone: 'a.clone()',
  'ownership-fn': '(a: String)',
  sealed: 'read_command()',
};

for (const concept of concepts.filter((c) => c.detect)) {
  test(`detecta el concepto "${concept.id}" y no lo ve donde no está`, () => {
    const example = USES[concept.id];
    assert.ok(example, `falta un ejemplo para ${concept.id}`);
    assert.match(stripForConcepts(example), concept.detect!);
    assert.doesNotMatch(stripForConcepts('gold + 1;'), concept.detect!);
  });
}

test('reconoce el temario de otros mundos', () => {
  for (const code of ['f(&name)', 'f(&mut x)', 'match x {}', 'vec![1]', 'read()?;', 'Some(1)']) assert.match(code, notYetTaught, code);
});

test('no confunde los operadores lógicos con préstamos', () => {
  for (const code of ['a && b', 'a > 0 && hero > 0', 'let total = 1;']) assert.doesNotMatch(code, notYetTaught, code);
});
