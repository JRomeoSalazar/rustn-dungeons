import assert from 'node:assert/strict';
import { test } from 'node:test';
import { concepts, notYetTaught } from '../../src/data/concepts.ts';
import { parseSource, stripForConcepts } from '../../src/lib/rust-source.ts';

test('separa marcas y huecos del código', () => {
  const raw = 'let a = 1; //@first\nlet b = /*<gap*/a + 1/*>*/;\n';
  assert.deepEqual(parseSource(raw), { code: 'let a = 1;\nlet b = a + 1;', markers: { first: 1 }, gaps: { gap: 'a + 1' } });
  assert.equal(parseSource(raw, () => '?').code, 'let a = 1;\nlet b = ?;');
});

test('detecta conceptos en el código, no en el texto ni en la pieza sellada', () => {
  const uses = (code: string) => concepts.filter((c) => c.detect?.test(stripForConcepts(code))).map((c) => c.id);
  assert.deepEqual(uses('println!("if for while {gold}");'), ['println', 'interpolation']);
  assert.deepEqual(uses('let s = String::new(); // mut'), ['let', 'string']);
  const sealed = '// PIEZA SELLADA: x\nfn f() { match x {} }\n// FIN DE LA PIEZA SELLADA';
  assert.equal(notYetTaught.test(stripForConcepts(sealed)), false);
});

test('reconoce el temario de otros mundos', () => {
  for (const code of ['f(&name)', 'f(&mut x)', 'match x {}', 'vec![1]', 'read()?;']) assert.match(code, notYetTaught, code);
  for (const code of ['a && b', 'a > 0 && hero > 0', 'let total = 1;']) assert.doesNotMatch(code, notYetTaught, code);
});
