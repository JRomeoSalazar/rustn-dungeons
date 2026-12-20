/**
 * Compila y ejecuta todo el Rust del proyecto, lo contrasta con lecciones y retos
 * y escribe src/generated/rust.json y CONCEPTS.md. Cualquier discrepancia detiene el build.
 */
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { challengeSchema, type Challenge } from '../src/content/schema.ts';
import type { Generated, SnippetResult } from '../src/lib/generated.ts';
import { parseSource } from '../src/lib/rust-source.ts';
import { checkConcepts, checkSnippet, checkUnused, conceptTable, parseLesson, type Lesson } from './lib/checks.ts';
import { mapLimit } from './lib/map-limit.ts';
import { compileAndRun, run } from './lib/rust-runner.ts';
import { verifyChallenge } from './lib/verify-challenge.ts';

const ROOT = new URL('../', import.meta.url).pathname;
const SNIPPETS = join(ROOT, 'rust/snippets');
const CHECKPOINTS = join(ROOT, 'rust/checkpoints');
const LESSONS = join(ROOT, 'src/content/lessons');
const CHALLENGES = join(ROOT, 'src/content/challenges');

const problems: string[] = [];
const fail = (where: string, what: string) => problems.push(`${where}: ${what}`);
const failAll = (where: string, found: string[]) => found.forEach((what) => fail(where, what));

async function readLessons(): Promise<Lesson[]> {
  const files = (await readdir(LESSONS)).filter((f) => f.endsWith('.mdx'));
  const lessons = await Promise.all(
    files.map(async (file) => {
      return parseLesson(file.replace('.mdx', ''), await readFile(join(LESSONS, file), 'utf8'));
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
  failAll(id, checkSnippet(result));
  const { compiles, stdout, errors } = result;
  return [id, { code, markers, compiles, stdout, errors }];
}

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
  const dir = await mkdtemp(join(tmpdir(), 'rustn-dungeons-new-'));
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
    if (!snippet) {
      fail(id, 'falta su fichero .rs');
      continue;
    }
    const report = await verifyChallenge(challenge, sources.get(id)!, snippet);
    failAll(id, report.problems);
    for (const verdict of report.verdicts) console.log(`    ✗ ${id} / ${verdict}`);
  }
  problems.push(...checkUnused(lessons, Object.keys(snippets)), ...checkConcepts(lessons, generated));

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
