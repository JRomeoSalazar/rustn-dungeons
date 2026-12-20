/** El verificador contra el compilador de verdad. Necesita Rust. */
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { compileAndRun, run } from '../../scripts/lib/rust-runner.ts';
import { verifyChallenge } from '../../scripts/lib/verify-challenge.ts';
import { gaps, GAPS_SOURCE, rawGaps, snippet } from '../fixtures.ts';

const ROOT = new URL('../../', import.meta.url).pathname;

test('compila, ejecuta y recoge la salida', async () => {
  const result = await compileAndRun('fn main() { println!("hola"); }');
  assert.deepEqual([result.compiles, result.runtimeOk, result.stdout, result.warnings], [true, true, 'hola', []]);
});

test('recoge el código y la línea del error', async () => {
  const result = await compileAndRun('fn main() {\n    let a = String::new();\n    let b = a;\n    println!("{a}{b}");\n}');
  assert.deepEqual(result.errors.map((e) => [e.code, e.line]), [['E0382', 4]]);
  assert.match(result.errors[0]!.rendered, /src\/main\.rs:4/);
});

test('distingue un bucle infinito de un fallo al ejecutarse', async () => {
  const [endless, panic] = await Promise.all([compileAndRun('fn main() { loop {} }'), compileAndRun('fn main() { panic!("ay"); }')]);
  assert.deepEqual([endless.timedOut, endless.runtimeOk], [true, false]);
  assert.deepEqual([panic.timedOut, panic.runtimeOk], [false, false]);
});

test('acepta un reto de huecos cuyas opciones incorrectas fallan', async () => {
  const report = await verifyChallenge(gaps(), GAPS_SOURCE, snippet({ stdout: '2' }));
  assert.deepEqual(report, { problems: [], verdicts: ['value / 1 + 1; → E0277'] });
});

test('rechaza una opción "incorrecta" que también resuelve el reto', async () => {
  const raw = rawGaps();
  raw.gaps[0]!.options[1]!.text = '2';
  const report = await verifyChallenge(gaps(raw), GAPS_SOURCE, snippet({ stdout: '2' }));
  assert.deepEqual(report.problems, ['value / 2: una opción incorrecta también resuelve el reto']);
});

test('el build se detiene si el contenido real deja de cuadrar', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rustn-dungeons-sabotage-'));
  const skipped = new Set(['target', 'generated', 'node_modules']);
  try {
    for (const path of ['rust', 'scripts', 'src', 'package.json', 'rust-toolchain.toml']) {
      await cp(join(ROOT, path), join(dir, path), { recursive: true, filter: (source) => !skipped.has(basename(source)) });
    }
    await symlink(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
    const sabotage = async (path: string, from: string, to: string) => {
      const file = join(dir, path);
      const text = await readFile(file, 'utf8');
      assert.ok(text.includes(from), `${path} ya no contiene ${from}`);
      await writeFile(file, text.replace(from, to));
    };
    await sabotage('src/content/challenges/1-2.yaml', 'E0384', 'E0499');
    await sabotage('rust/snippets/challenges/1-8.rs', 'let hand = chest;', 'let hand = chest.clone();');
    await sabotage('rust/checkpoints/1-2/src/main.rs', 'let mut gold = 0;', 'let mut gold = 0; for _ in 0..1 {}');
    await sabotage('rust/checkpoints/1-1/src/main.rs', 'ÓXIDO', 'ORO');

    const result = await run('node', [join(dir, 'scripts/verify-rust.ts')], { cwd: dir });
    assert.equal(result.ok, false);
    for (const expected of [
      'challenges/1-2: el reto dice E0499 y el compilador E0384',
      'challenges/1-8: el reto espera un error y el código compila',
      'checkpoint 1-2 usa sin haberlo enseñado: for',
      'cargo test',
    ]) {
      assert.ok(result.stderr.includes(expected), `falta "${expected}" en:\n${result.stderr}`);
    }
    await assert.rejects(readFile(join(dir, 'src/generated/rust.json')), 'no debe escribir datos si hay discrepancias');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
