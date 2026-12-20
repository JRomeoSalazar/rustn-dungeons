import type { Challenge } from '../../src/content/schema.ts';
import type { SnippetResult } from '../../src/lib/generated.ts';
import { checkError, checkGapSolutions, checkOutput, gapTrials, gapVerdict } from './checks.ts';
import { mapLimit } from './map-limit.ts';
import { compileAndRun } from './rust-runner.ts';

export interface ChallengeReport {
  problems: string[];
  /** Qué le ocurre a cada opción incorrecta de un reto de huecos. */
  verdicts: string[];
}

/** Contrasta un reto con su código. En los de huecos compila además cada opción incorrecta. */
export async function verifyChallenge(challenge: Challenge, raw: string, snippet: SnippetResult): Promise<ChallengeReport> {
  if (challenge.type === 'output') return { problems: checkOutput(challenge, snippet), verdicts: [] };
  if (challenge.type === 'error') return { problems: checkError(challenge, snippet), verdicts: [] };
  if (!snippet.compiles) return { problems: ['la solución no compila'], verdicts: [] };

  const problems = checkGapSolutions(challenge, raw);
  const verdicts = await mapLimit(gapTrials(challenge, raw), async ({ where, code }) => {
    const verdict = gapVerdict(await compileAndRun(code), snippet.stdout);
    if (verdict === null) problems.push(`${where}: una opción incorrecta también resuelve el reto`);
    return `${where} → ${verdict ?? 'resuelve el reto'}`;
  });
  return { problems, verdicts };
}
