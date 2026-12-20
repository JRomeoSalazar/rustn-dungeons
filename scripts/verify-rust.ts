/**
 * Compila y ejecuta todo el Rust del proyecto, lo contrasta con lecciones y retos
 * y escribe src/generated/rust.json y CONCEPTS.md. Cualquier discrepancia detiene el build.
 */
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { challengeSchema, lessonSchema, type Challenge, type LessonData } from '../src/content/schema.ts';
import { concepts, notYetTaught } from '../src/data/concepts.ts';
import type { Generated, SnippetResult } from '../src/lib/generated.ts';
import { parseSource, stripForConcepts } from '../src/lib/rust-source.ts';
import { compileAndRun, mapLimit, run } from './rust-runner.ts';

const ROOT = new URL('../', import.meta.url).pathname;
const SNIPPETS = join(ROOT, 'rust/snippets');
const CHECKPOINTS = join(ROOT, 'rust/checkpoints');
const LESSONS = join(ROOT, 'src/content/lessons');
const CHALLENGES = join(ROOT, 'src/content/challenges');

const problems: string[] = [];
const fail = (where: string, what: string) => problems.push(`${where}: ${what}`);

type Lesson = LessonData & { id: string; body: string };

async function readLessons(): Promise<Lesson[]> {
  const files = (await readdir(LESSONS)).filter((f) => f.endsWith('.mdx'));
  const lessons = await Promise.all(
    files.map(async (file) => {
      const raw = await readFile(join(LESSONS, file), 'utf8');
      const [, frontmatter = '', body = ''] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
      return { ...lessonSchema.parse(parse(frontmatter)), id: file.replace('.mdx', ''), body };
    }),
  );
  return lessons.sort((a, b) => a.order - b.order);
}

async function readChallenges(): Promise<Map<string, Challenge>> {
  const files = (await readdir(CHALLENGES)).filter((f) => f.endsWith('.yaml'));
  const entries = await Promise.all(
    files.map(async (file): Promise<[string, Challenge]> => {
      const raw = await readFile(join(CHALLENGES, file), 'utf8');
      return [file.replace('.yaml', ''), challengeSchema.parse(parse(raw))];
    }),
  );
  return new Map(entries);
}

async function readSources(): Promise<Map<string, string>> {
  const files = await readdir(SNIPPETS, { recursive: true });
  const sources = files.filter((f) => /^(lessons|challenges)\/.*\.rs$/.test(f)).sort();
  const entries = await Promise.all(
    sources.map(async (f): Promise<[string, string]> => [f.replace('.rs', ''), await readFile(join(SNIPPETS, f), 'utf8')]),
  );
  return new Map(entries);
}

async function buildSnippet(id: string, raw: string): Promise<[string, SnippetResult]> {
  const { code, markers } = parseSource(raw);
  const result = await compileAndRun(code);
  if (result.timedOut || (result.compiles && !result.runtimeOk)) fail(id, 'el programa no termina bien');
  if (result.compiles && result.warnings.length) fail(id, `avisos del compilador: ${result.warnings.join('; ')}`);
  if (!result.compiles && result.errors.length !== 1) fail(id, `se esperaba un solo error y hay ${result.errors.length}`);
  const { compiles, stdout, errors } = result;
  return [id, { code, markers, compiles, stdout, errors }];
}

function checkOutput(id: string, challenge: Extract<Challenge, { type: 'output' }>, snippet: SnippetResult) {
  for (const option of challenge.options) {
    const matches = option.compiles === snippet.compiles && (!option.compiles || option.stdout?.trimEnd() === snippet.stdout);
    if (option.correct && option.stdout !== undefined) fail(id, 'la opción correcta no debe escribir `stdout`: lo pone el compilador');
    if (option.correct && option.compiles !== snippet.compiles) fail(id, 'la opción correcta discrepa del compilador');
    if (!option.correct && matches) fail(id, `una opción incorrecta es la salida real: ${option.stdout}`);
    if (!option.correct && option.compiles && option.stdout === undefined) fail(id, 'falta `stdout` en una opción incorrecta');
  }
}

function checkError(id: string, challenge: Extract<Challenge, { type: 'error' }>, snippet: SnippetResult) {
  const error = snippet.errors[0];
  if (!error) {
    fail(id, 'el reto espera un error y el código compila');
    return;
  }
  const code = challenge.options.find((o) => o.correct)?.code;
  if (code !== error.code) fail(id, `el reto dice ${code} y el compilador ${error.code}`);
  for (const line of challenge.lines) {
    const number = snippet.markers[line.marker];
    if (number === undefined) fail(id, `no existe la marca //@${line.marker}`);
    if (line.correct !== (number === error.line)) fail(id, `la marca ${line.marker} (línea ${number}) no cuadra: el error está en la ${error.line}`);
  }
}

/** Cada opción se prueba en su hueco, con los demás resueltos. Solo la correcta puede funcionar. */
async function checkGaps(id: string, challenge: Extract<Challenge, { type: 'gaps' }>, raw: string, solved: SnippetResult) {
  if (!solved.compiles) {
    fail(id, 'la solución no compila');
    return;
  }
  const { gaps } = parseSource(raw);
  const declared = challenge.gaps.map((g) => g.id).sort().join();
  if (declared !== Object.keys(gaps).sort().join()) fail(id, 'los huecos del reto y del .rs no coinciden');
  const trials = challenge.gaps.flatMap((gap) => gap.options.map((option) => ({ gap, option })));
  await mapLimit(trials, async ({ gap, option }) => {
    const where = `${id} / ${gap.id} / ${option.text}`;
    if (option.correct) {
      if (option.text !== gaps[gap.id]) fail(where, `la solución del .rs es ${gaps[gap.id]}`);
      return;
    }
    const { code } = parseSource(raw, (gapId, solution) => (gapId === gap.id ? option.text : solution));
    const result = await compileAndRun(code);
    const works = result.compiles && !result.timedOut && result.runtimeOk && result.stdout === solved.stdout;
    if (works) fail(where, 'una opción incorrecta también resuelve el reto');
    const verdict = !result.compiles ? result.errors.map((e) => e.code || e.message).join(', ') : result.timedOut ? 'no termina' : 'otra salida';
    console.log(`    ✗ ${where} → ${verdict}`);
  });
}

/** Recorre las lecciones en orden y exige que cada concepto usado ya se haya enseñado. */
function checkConcepts(lessons: Lesson[], generated: Generated) {
  const taught = new Set<string>();
  const known = new Set(concepts.map((c) => c.id));
  for (const lesson of lessons) {
    for (const id of lesson.introduces) {
      if (!known.has(id)) fail(lesson.id, `concepto desconocido: ${id}`);
      if (taught.has(id)) fail(lesson.id, `el concepto ${id} ya se había introducido`);
      taught.add(id);
    }
    const sources = [...lessonSnippetIds(lesson), ...lesson.challenges.map((c) => `challenges/${c}`)]
      .map((id): [string, string] => [id, generated.snippets[id]?.code ?? ''])
      .concat([[`checkpoint ${lesson.checkpoint}`, generated.checkpoints[lesson.checkpoint]?.code ?? '']]);
    for (const [where, raw] of sources) {
      if (!raw) fail(lesson.id, `no existe ${where}`);
      const code = stripForConcepts(raw);
      const early = concepts.filter((c) => c.detect?.test(code) && !taught.has(c.id));
      if (early.length && lesson.kind !== 'install') fail(lesson.id, `${where} usa sin haberlo enseñado: ${early.map((c) => c.id)}`);
      const future = code.match(notYetTaught);
      if (future) fail(lesson.id, `${where} usa temario de otro mundo: ${future[0]}`);
    }
  }
  for (const id of known) if (!taught.has(id)) fail('conceptos', `${id} no se introduce en ninguna lección`);
}

const lessonSnippetIds = (lesson: Lesson) =>
  [...lesson.body.matchAll(/<Snippet id="([^"]+)"/g)].map((m) => `lessons/${m[1]}`);

async function buildCheckpoints(): Promise<Generated['checkpoints']> {
  const tests = await run('cargo', ['test', '--quiet', '--workspace']);
  if (!tests.ok) fail('cargo test', `${tests.stdout}\n${tests.stderr}`);
  const build = await run('cargo', ['build', '--quiet', '--workspace']);
  if (build.stderr.includes('warning')) fail('cargo build', build.stderr);
  const ids = (await readdir(CHECKPOINTS)).sort();
  const entries = await mapLimit(ids, async (id): Promise<[string, Generated['checkpoints'][string]]> => {
    const code = (await readFile(join(CHECKPOINTS, id, 'src/main.rs'), 'utf8')).trimEnd();
    const input = await readFile(join(CHECKPOINTS, id, 'demo-input.txt'), 'utf8').catch(() => '');
    const game = await run('cargo', ['run', '--quiet', '--package', `dungeon-${id}`], { input });
    if (!game.ok) fail(`checkpoint ${id}`, game.stderr);
    return [id, { code, stdout: game.stdout.trimEnd() }];
  });
  return Object.fromEntries(entries);
}

/** La Pantalla 0 enseña lo que hace `cargo new` de verdad, y su código debe ser el checkpoint 0-0. */
async function runCargoNew(): Promise<{ message: string; code: string }> {
  const dir = await mkdtemp(join(tmpdir(), 'goblins-new-'));
  try {
    const active = (await run('rustup', ['show', 'active-toolchain'])).stdout.split(' ')[0] ?? '';
    const result = await run('cargo', ['new', 'dungeon'], { cwd: dir, env: { RUSTUP_TOOLCHAIN: active } });
    if (!result.ok) throw new Error(result.stderr);
    return {
      message: result.stderr.trim().split('\n')[0]!.trim(),
      code: (await readFile(join(dir, 'dungeon/src/main.rs'), 'utf8')).trimEnd(),
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function conceptTable(lessons: Lesson[]): string {
  const rows = lessons.flatMap((lesson) =>
    lesson.introduces.map((id) => `| ${concepts.find((c) => c.id === id)?.name.replaceAll('|', '\\|')} | ${lesson.id} ${lesson.title} |`),
  );
  return `# Concept → lesson that introduces it\n\nGenerated by \`npm run verify\`, which fails if anything is used before its lesson.\n\n| Concept | Lesson |\n|---|---|\n${rows.join('\n')}\n`;
}

async function main() {
  const [lessons, challenges, sources] = await Promise.all([readLessons(), readChallenges(), readSources()]);
  const checkpoints = await buildCheckpoints();
  const snippets = Object.fromEntries(await mapLimit([...sources], ([id, raw]) => buildSnippet(id, raw)));
  const cargoNew = await runCargoNew();
  if (cargoNew.code !== checkpoints['0-0']?.code) fail('checkpoint 0-0', 'ya no coincide con lo que crea `cargo new`');
  const version = (await run('rustc', ['--version'])).stdout.trim();
  const generated: Generated = { rustc: version, cargoNew: cargoNew.message, snippets, checkpoints };

  for (const [name, challenge] of challenges) {
    const id = `challenges/${name}`;
    const snippet = snippets[id];
    if (!snippet) fail(id, 'falta su fichero .rs');
    else if (challenge.type === 'output') checkOutput(id, challenge, snippet);
    else if (challenge.type === 'error') checkError(id, challenge, snippet);
    else await checkGaps(id, challenge, sources.get(id)!, snippet);
  }
  const used = new Set(lessons.flatMap((l) => [...lessonSnippetIds(l), ...l.challenges.map((c) => `challenges/${c}`)]));
  for (const id of Object.keys(snippets)) if (!used.has(id)) fail(id, 'ninguna lección lo usa');
  checkConcepts(lessons, generated);

  if (problems.length) {
    console.error(`\n✗ ${problems.length} discrepancias entre contenido y compilador:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  await mkdir(join(ROOT, 'src/generated'), { recursive: true });
  await writeFile(join(ROOT, 'src/generated/rust.json'), JSON.stringify(generated, null, 2));
  await writeFile(join(ROOT, 'CONCEPTS.md'), conceptTable(lessons));
  console.log(`✓ ${version}: ${Object.keys(snippets).length} snippets, ${challenges.size} retos y ${Object.keys(checkpoints).length} checkpoints verificados`);
}

await main();
