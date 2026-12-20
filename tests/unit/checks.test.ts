import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  checkConcepts, checkError, checkGapSolutions, checkOutput, checkSnippet, checkUnused,
  conceptTable, gapTrials, gapVerdict, lessonSnippetIds, parseLesson, type Lesson,
} from '../../scripts/lib/checks.ts';
import { concepts } from '../../src/data/concepts.ts';
import { error, failing, gaps, GAPS_SOURCE, output, rawError, rawGaps, rawOutput, snippet } from '../fixtures.ts';

const compiled = { compiles: true, timedOut: false, runtimeOk: true, stdout: 'real', errors: [], warnings: [] };
const compilerError = { code: 'E0382', line: 1, message: 'movido', rendered: '' };

const matches = (problems: string[], ...expected: RegExp[]) => {
  assert.equal(problems.length, expected.length, problems.join('\n'));
  expected.forEach((pattern, i) => assert.match(problems[i]!, pattern));
};

// Snippets
test('un snippet limpio no da problemas, compile o falle con un solo error', () => {
  assert.deepEqual(checkSnippet(compiled), []);
  assert.deepEqual(checkSnippet({ ...compiled, compiles: false, runtimeOk: false, errors: [compilerError] }), []);
});

test('un snippet no puede colgarse ni fallar al ejecutarse', () => {
  matches(checkSnippet({ ...compiled, timedOut: true, runtimeOk: false }), /no termina bien/);
  matches(checkSnippet({ ...compiled, runtimeOk: false }), /no termina bien/);
});

test('un snippet que compila no puede dar avisos', () => {
  matches(checkSnippet({ ...compiled, warnings: ['unused variable'] }), /unused variable/);
});

test('un snippet que falla debe mostrar un solo error', () => {
  matches(checkSnippet({ ...compiled, compiles: false, errors: [compilerError, compilerError] }), /hay 2/);
});

// Predecir la salida
test('un reto de salida coherente pasa', () => {
  assert.deepEqual(checkOutput(output(), snippet()), []);
});

test('una opción incorrecta no puede ser la salida real', () => {
  matches(checkOutput(output(), snippet({ stdout: 'otra' })), /es la salida real: otra/);
});

test('la salida correcta no se escribe a mano', () => {
  const raw = rawOutput();
  raw.options[0] = { ...raw.options[0]!, stdout: 'real' };
  matches(checkOutput(output(raw), snippet()), /no debe escribir/);
});

test('la opción correcta debe coincidir en si compila', () => {
  matches(checkOutput(output(), snippet({ compiles: false })), /discrepa del compilador/);
});

test('"no compila" como opción incorrecta falla si el código no compila', () => {
  const raw = rawOutput();
  raw.options = [{ ...raw.options[0]!, compiles: false } as never, { ...raw.options[1]!, compiles: false, stdout: undefined } as never];
  matches(checkOutput(output(raw), snippet({ compiles: false })), /es la salida real/);
  matches(checkOutput(output(raw), snippet()), /discrepa/);
});

test('una opción incorrecta que compila necesita su salida', () => {
  const raw = rawOutput();
  raw.options[1] = { ...raw.options[1]!, stdout: undefined } as never;
  matches(checkOutput(output(raw), snippet()), /falta `stdout`/);
});

// Detectar el error
const MARKERS = { move: 2, use: 3 };

test('un reto de error coherente pasa', () => {
  assert.deepEqual(checkError(error(), failing('E0382', 3, MARKERS)), []);
});

test('un reto de error no puede compilar', () => {
  matches(checkError(error(), snippet()), /el código compila/);
});

test('el código de error debe ser el del compilador', () => {
  matches(checkError(error(), failing('E0505', 3, MARKERS)), /dice E0382 y el compilador E0505/);
});

test('la línea correcta debe ser la que señala el compilador', () => {
  matches(checkError(error(), failing('E0382', 2, MARKERS)), /marca use \(línea 3\)/, /marca move \(línea 2\)/);
});

test('avisa si una marca no existe', () => {
  const raw = rawError();
  raw.lines[1]!.marker = 'nada';
  matches(checkError(error(raw), failing('E0382', 3, MARKERS)), /no existe la marca \/\/@nada/);
});

// Completar huecos
test('los huecos del reto y del código deben coincidir', () => {
  assert.deepEqual(checkGapSolutions(gaps(), GAPS_SOURCE), []);
  const raw = rawGaps();
  raw.gaps[0]!.id = 'otro';
  matches(checkGapSolutions(gaps(raw), GAPS_SOURCE), /no coinciden/);
});

test('la opción correcta debe ser la solución del código', () => {
  matches(checkGapSolutions(gaps(), GAPS_SOURCE.replace('1 + 1', '2')), /value: la solución del \.rs es 2/);
});

test('se prueba un programa por cada opción incorrecta', () => {
  const trials = gapTrials(gaps(), GAPS_SOURCE);
  assert.deepEqual(trials.map((t) => t.where), ['value / 1 + 1;']);
  assert.match(trials[0]!.code, /\{ 1 \+ 1; \}/);
});

test('el veredicto explica por qué falla cada opción', () => {
  assert.equal(gapVerdict({ ...compiled, compiles: false, errors: [compilerError] }, 'real'), 'E0382');
  assert.equal(gapVerdict({ ...compiled, compiles: false, errors: [{ ...compilerError, code: '' }] }, 'real'), 'movido');
  assert.equal(gapVerdict({ ...compiled, timedOut: true, runtimeOk: false }, 'real'), 'no termina');
  assert.equal(gapVerdict({ ...compiled, runtimeOk: false }, 'real'), 'falla al ejecutarse');
  assert.equal(gapVerdict({ ...compiled, stdout: 'otra' }, 'real'), 'otra salida');
});

test('el veredicto es null si la opción también resuelve el reto', () => {
  assert.equal(gapVerdict(compiled, 'real'), null);
});

// Lecciones y conceptos
const makeLesson = (changes: Partial<Lesson>): Lesson => ({
  id: '1-1', body: '', world: 'mina', order: 1, kind: 'level', title: 'Título', summary: '', hook: '',
  introduces: concepts.map((c) => c.id), links: [], challenges: [], checkpoint: 'cp', checkpointNote: '', ...changes,
});
const world = (code: string, snippets = {}) => ({ snippets, checkpoints: { cp: { code, stdout: '' } } });

test('parseLesson separa los datos del texto', () => {
  const raw = `---\nworld: mina\norder: 3\nkind: level\ntitle: T\nsummary: S\nhook: H\nintroduces: [let]\nlinks: [{ label: B, url: 'https://a.es' }]\nchallenges: ['1-3']\ncheckpoint: '1-3'\ncheckpointNote: N\n---\nTexto\n`;
  const lesson = parseLesson('1-3', raw);
  assert.deepEqual([lesson.id, lesson.order, lesson.body], ['1-3', 3, 'Texto\n']);
  assert.throws(() => parseLesson('1-3', 'sin cabecera'));
});

test('lessonSnippetIds encuentra los ejemplos del texto', () => {
  assert.deepEqual(lessonSnippetIds({ body: 'a\n<Snippet id="1-1/a" />\n<Snippet id="1-1/b" />' }), ['lessons/1-1/a', 'lessons/1-1/b']);
});

test('checkConcepts acepta lo que ya se ha enseñado', () => {
  assert.deepEqual(checkConcepts([makeLesson({})], world('fn main() { let a = 1; }')), []);
});

test('checkConcepts rechaza lo que se enseña en una lección posterior', () => {
  const early = makeLesson({ introduces: ['main'] });
  const later = makeLesson({ id: '1-2', introduces: concepts.map((c) => c.id).filter((id) => id !== 'main') });
  matches(checkConcepts([early, later], world('fn main() { let a = 1; }')), /^1-1: checkpoint cp usa sin haberlo enseñado: let$/);
});

test('checkConcepts rechaza temario de otro mundo', () => {
  matches(checkConcepts([makeLesson({})], world('fn main() { match a {} }')), /otro mundo: match/);
});

test('checkConcepts no revisa la pantalla de instalación', () => {
  const install = makeLesson({ id: '0-0', kind: 'install', introduces: ['cargo'] });
  const rest = makeLesson({ introduces: concepts.map((c) => c.id).filter((id) => id !== 'cargo') });
  assert.deepEqual(checkConcepts([install, rest], world('fn main() {}')), []);
});

test('checkConcepts detecta conceptos repetidos, desconocidos y olvidados', () => {
  const all = concepts.map((c) => c.id);
  matches(checkConcepts([makeLesson({ introduces: [...all, 'let'] })], world('a')), /let ya se había introducido/);
  matches(checkConcepts([makeLesson({ introduces: [...all, 'magia'] })], world('a')), /desconocido: magia/);
  matches(checkConcepts([makeLesson({ introduces: all.slice(1) })], world('a')), /cargo no se introduce/);
});

test('checkConcepts avisa si falta un ejemplo o un reto', () => {
  const lesson = makeLesson({ body: '<Snippet id="x" />', challenges: ['y'] });
  matches(checkConcepts([lesson], world('a')), /no existe lessons\/x/, /no existe challenges\/y/);
});

test('checkUnused encuentra código que ninguna lección usa', () => {
  const lesson = makeLesson({ body: '<Snippet id="a" />', challenges: ['b'] });
  assert.deepEqual(checkUnused([lesson], ['lessons/a', 'challenges/b', 'lessons/c']), ['lessons/c: ninguna lección lo usa']);
});

test('conceptTable escapa las barras para no romper la tabla', () => {
  const table = conceptTable([makeLesson({ introduces: ['logic'] })]);
  assert.match(table, /\| Comparaciones y &&, \\\|\\\| \| 1-1 Título \|/);
});
