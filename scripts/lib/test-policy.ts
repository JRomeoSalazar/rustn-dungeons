import { posix } from 'node:path';

export type Suite = 'unit' | 'integration' | 'e2e';

/** Porcentaje mínimo y máximo de cada tipo sobre el total de tests. */
export const SHARES: Record<Suite, readonly [min: number, max: number]> = {
  unit: [70, 80],
  integration: [10, 20],
  e2e: [5, 10],
};

/** Módulos que ningún test importa, con el motivo. Añadir uno es una decisión que se revisa en la PR. */
export const EXEMPT: Record<string, string> = {
  'scripts/build-sprites.ts': 'solo lee y escribe ficheros; la lógica está en scripts/lib/png.ts',
  'scripts/check-links.ts': 'solo lee ficheros y pide webs; la lógica está en scripts/lib/links.ts',
  'scripts/check-tests.ts': 'solo lee ficheros; la lógica está en scripts/lib/test-policy.ts',
  'scripts/verify-rust.ts': 'los tests de integración lo ejecutan como programa',
  'src/content.config.ts': 'configuración de Astro; los esquemas están en src/content/schema.ts',
  'src/islands/continue-link.ts': 'necesita un navegador: e2e',
  'src/islands/hud.ts': 'necesita un navegador: e2e',
  'src/islands/level-game.ts': 'necesita un navegador: e2e',
  'src/islands/world-map.ts': 'necesita un navegador: e2e',
  'src/lib/content.ts': 'necesita astro:content; lo usa el build',
  'src/lib/generated.ts': 'solo contiene tipos',
};

/** Cuenta declaraciones: un test dentro de un bucle cuenta una vez. Los saltados o comentados no cuentan. */
export const countTests = (source: string): number => source.match(/^[ \t]*(?:(?:test|it)(?:\.only)?\(|#\[test\])/gm)?.length ?? 0;

export function shareProblems(counts: Record<Suite, number>): string[] {
  const total = counts.unit + counts.integration + counts.e2e;
  if (total === 0) return ['no hay ningún test'];
  return (Object.keys(SHARES) as Suite[]).flatMap((suite) => {
    const [min, max] = SHARES[suite];
    const share = (counts[suite] * 100) / total;
    return share < min || share > max ? [`${suite}: ${share.toFixed(1)} % de los tests, debe estar entre ${min} y ${max} %`] : [];
  });
}

/** Módulos locales que importa un fichero, relativos a la raíz. Importar solo tipos no prueba nada. */
export function importedModules(file: string, source: string): string[] {
  const code = source.replace(/^import type\b[^;]*;/gm, '');
  return [...code.matchAll(/\b(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((match) => posix.join(posix.dirname(file), match[1]!));
}

export function untestedProblems(modules: string[], tested: Set<string>, exempt: Record<string, string> = EXEMPT): string[] {
  const missing = modules.filter((path) => !tested.has(path) && !Object.hasOwn(exempt, path));
  const stale = Object.keys(exempt).filter((path) => tested.has(path) || !modules.includes(path));
  return [
    ...missing.map((path) => `${path}: ningún test unitario o de integración lo importa`),
    ...stale.map((path) => `${path}: sobra en EXEMPT, porque ya tiene test o no existe`),
  ];
}
