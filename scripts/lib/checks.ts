/** Contrastes entre contenido y compilador. Funciones puras: devuelven la lista de discrepancias. */
import { parse } from 'yaml';
import { lessonSchema, type Challenge, type LessonData } from '../../src/content/schema.ts';
import { concepts, notYetTaught } from '../../src/data/concepts.ts';
import type { Generated, SnippetResult } from '../../src/lib/generated.ts';
import { parseSource, stripForConcepts } from '../../src/lib/rust-source.ts';
import type { CompileResult } from './rust-runner.ts';

export type Lesson = LessonData & { id: string; body: string };
type ChallengeOf<T extends Challenge['type']> = Extract<Challenge, { type: T }>;

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;

export function parseLesson(id: string, raw: string): Lesson {
  const [, frontmatter = '', body = ''] = raw.match(FRONTMATTER) ?? [];
  return { ...lessonSchema.parse(parse(frontmatter)), id, body };
}

export const lessonSnippetIds = (lesson: Pick<Lesson, 'body'>): string[] =>
  [...lesson.body.matchAll(/<Snippet id="([^"]+)"/g)].map((match) => `lessons/${match[1]}`);

const challengeIds = (lesson: Pick<Lesson, 'challenges'>) => lesson.challenges.map((id) => `challenges/${id}`);

export function checkSnippet(result: CompileResult): string[] {
  const problems: string[] = [];
  if (result.timedOut || (result.compiles && !result.runtimeOk)) problems.push('el programa no termina bien');
  if (result.compiles && result.warnings.length) problems.push(`avisos del compilador: ${result.warnings.join('; ')}`);
  if (!result.compiles && result.errors.length !== 1) problems.push(`se esperaba un solo error y hay ${result.errors.length}`);
  return problems;
}

export function checkOutput(challenge: ChallengeOf<'output'>, snippet: SnippetResult): string[] {
  const problems: string[] = [];
  for (const option of challenge.options) {
    if (option.correct) {
      if (option.stdout !== undefined) problems.push('la opción correcta no debe escribir `stdout`: lo pone el compilador');
      if (option.compiles !== snippet.compiles) problems.push('la opción correcta discrepa del compilador');
      continue;
    }
    if (option.compiles && option.stdout === undefined) problems.push('falta `stdout` en una opción incorrecta');
    const matches = option.compiles === snippet.compiles && (!option.compiles || option.stdout?.trimEnd() === snippet.stdout);
    if (matches) problems.push(`una opción incorrecta es la salida real: ${option.stdout}`);
  }
  return problems;
}

export function checkError(challenge: ChallengeOf<'error'>, snippet: SnippetResult): string[] {
  const error = snippet.errors[0];
  if (!error) return ['el reto espera un error y el código compila'];
  const problems: string[] = [];
  const code = challenge.options.find((o) => o.correct)?.code;
  if (code !== error.code) problems.push(`el reto dice ${code} y el compilador ${error.code}`);
  for (const line of challenge.lines) {
    const number = snippet.markers[line.marker];
    if (number === undefined) problems.push(`no existe la marca //@${line.marker}`);
    else if (line.correct !== (number === error.line)) {
      problems.push(`la marca ${line.marker} (línea ${number}) no cuadra: el error está en la ${error.line}`);
    }
  }
  return problems;
}

/** Los huecos declarados son los del .rs, y cada opción correcta es la solución escrita en él. */
export function checkGapSolutions(challenge: ChallengeOf<'gaps'>, raw: string): string[] {
  const { gaps } = parseSource(raw);
  const declared = challenge.gaps.map((gap) => gap.id).sort().join();
  if (declared !== Object.keys(gaps).sort().join()) return ['los huecos del reto y del .rs no coinciden'];
  return challenge.gaps.flatMap((gap) => {
    const correct = gap.options.find((option) => option.correct)?.text;
    return correct === gaps[gap.id] ? [] : [`${gap.id}: la solución del .rs es ${gaps[gap.id]}`];
  });
}

export interface GapTrial {
  where: string;
  code: string;
}

/** Un programa por cada opción incorrecta, con los demás huecos resueltos. */
export function gapTrials(challenge: ChallengeOf<'gaps'>, raw: string): GapTrial[] {
  return challenge.gaps.flatMap((gap) =>
    gap.options
      .filter((option) => !option.correct)
      .map((option) => ({
        where: `${gap.id} / ${option.text}`,
        code: parseSource(raw, (id, solution) => (id === gap.id ? option.text : solution)).code,
      })),
  );
}

/** Qué le pasa al programa con una opción incorrecta. `null` si, por error, también resuelve el reto. */
export function gapVerdict(result: CompileResult, solvedStdout: string): string | null {
  if (!result.compiles) return result.errors.map((error) => error.code || error.message).join(', ');
  if (result.timedOut) return 'no termina';
  if (!result.runtimeOk) return 'falla al ejecutarse';
  return result.stdout === solvedStdout ? null : 'otra salida';
}

function checkSource(where: string, raw: string, taught: Set<string>): string[] {
  if (!raw) return [`no existe ${where}`];
  const problems: string[] = [];
  const code = stripForConcepts(raw);
  const early = concepts.filter((concept) => concept.detect?.test(code) && !taught.has(concept.id));
  if (early.length) problems.push(`${where} usa sin haberlo enseñado: ${early.map((c) => c.id)}`);
  const future = code.match(notYetTaught);
  if (future) problems.push(`${where} usa temario de otro mundo: ${future[0]}`);
  return problems;
}

/** Recorre las lecciones en orden y exige que cada concepto usado ya se haya enseñado. */
export function checkConcepts(lessons: Lesson[], generated: Pick<Generated, 'snippets' | 'checkpoints'>): string[] {
  const problems: string[] = [];
  const taught = new Set<string>();
  const known = new Set(concepts.map((c) => c.id));
  for (const lesson of lessons) {
    for (const id of lesson.introduces) {
      if (!known.has(id)) problems.push(`${lesson.id}: concepto desconocido: ${id}`);
      if (taught.has(id)) problems.push(`${lesson.id}: el concepto ${id} ya se había introducido`);
      taught.add(id);
    }
    // La pantalla de instalación enseña lo que crea `cargo new`, todavía sin explicarlo.
    if (lesson.kind === 'install') continue;
    const sources: [string, string][] = [...lessonSnippetIds(lesson), ...challengeIds(lesson)].map((id) => [id, generated.snippets[id]?.code ?? '']);
    sources.push([`checkpoint ${lesson.checkpoint}`, generated.checkpoints[lesson.checkpoint]?.code ?? '']);
    problems.push(...sources.flatMap(([where, raw]) => checkSource(where, raw, taught)).map((problem) => `${lesson.id}: ${problem}`));
  }
  for (const id of known) if (!taught.has(id)) problems.push(`conceptos: ${id} no se introduce en ninguna lección`);
  return problems;
}

export function checkUnused(lessons: Lesson[], snippetIds: string[]): string[] {
  const used = new Set(lessons.flatMap((lesson) => [...lessonSnippetIds(lesson), ...challengeIds(lesson)]));
  return snippetIds.filter((id) => !used.has(id)).map((id) => `${id}: ninguna lección lo usa`);
}

export function conceptTable(lessons: Pick<Lesson, 'id' | 'title' | 'introduces'>[]): string {
  const rows = lessons.flatMap((lesson) =>
    lesson.introduces.map((id) => `| ${concepts.find((c) => c.id === id)?.name.replaceAll('|', '\\|')} | ${lesson.id} ${lesson.title} |`),
  );
  return `# Concept → lesson that introduces it\n\nGenerated by \`bun run verify\`, which fails if anything is used before its lesson.\n\n| Concept | Lesson |\n|---|---|\n${rows.join('\n')}\n`;
}
