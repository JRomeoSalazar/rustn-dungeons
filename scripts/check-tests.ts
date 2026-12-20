/** Comprueba el reparto de tests por tipo y que ningún módulo o checkpoint se quede sin test. */
import { glob, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { countTests, importedModules, SHARES, shareProblems, untestedProblems, type Suite } from './lib/test-policy.ts';

const ROOT = new URL('../', import.meta.url).pathname;

const list = async (pattern: string): Promise<string[]> => (await Array.fromAsync(glob(pattern, { cwd: ROOT }))).sort();
const read = async (pattern: string) =>
  Promise.all((await list(pattern)).map(async (path) => ({ path, source: await readFile(join(ROOT, path), 'utf8') })));
const count = (files: { source: string }[]): number => files.reduce((total, { source }) => total + countTests(source), 0);

const [unit, integration, e2e, rust, checkpoints, modules] = await Promise.all([
  read('tests/unit/**/*.test.ts'),
  read('tests/integration/**/*.test.ts'),
  read('tests/e2e/**/*.spec.ts'),
  read('rust/checkpoints/*/tests/**/*.rs'),
  list('rust/checkpoints/*/Cargo.toml'),
  list('{src,scripts}/**/*.{ts,js,mjs}'),
]);

const counts: Record<Suite, number> = { unit: count(unit), integration: count(integration) + count(rust), e2e: count(e2e) };
const tested = new Set([...unit, ...integration].flatMap(({ path, source }) => importedModules(path, source)));
const untestedCheckpoints = checkpoints
  .map((path) => path.replace('Cargo.toml', ''))
  .filter((folder) => count(rust.filter(({ path }) => path.startsWith(folder))) === 0)
  .map((folder) => `${folder}: el checkpoint no tiene tests`);

const problems = [...shareProblems(counts), ...untestedProblems(modules, tested), ...untestedCheckpoints];
const total = counts.unit + counts.integration + counts.e2e;
for (const suite of Object.keys(SHARES) as Suite[]) console.log(`  ${suite}: ${counts[suite]} (${((counts[suite] * 100) / total).toFixed(1)} %)`);
for (const problem of problems) console.error(`✗ ${problem}`);
console.log(`${problems.length ? '✗' : '✓'} ${modules.length} módulos y ${checkpoints.length} checkpoints comprobados, ${problems.length} problemas`);
process.exit(problems.length ? 1 : 0);
