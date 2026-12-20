/** Lee las marcas que llevan los ficheros .rs: `//@linea` y `/*<hueco*\/código/*>*\/`. */
const LINE_MARKER = /[ \t]*\/\/@([\w-]+)[ \t]*$/;
const GAP = /\/\*<([\w-]+)\*\/([\s\S]*?)\/\*>\*\//g;
const SEALED = /\/\/ PIEZA SELLADA[\s\S]*?\/\/ FIN DE LA PIEZA SELLADA/;

export interface ParsedSource {
  code: string;
  /** Nombre de marca → número de línea (desde 1). */
  markers: Record<string, number>;
  /** Id de hueco → solución escrita en el fichero. */
  gaps: Record<string, string>;
}

export function parseSource(raw: string, fill?: (id: string, solution: string) => string): ParsedSource {
  const gaps: Record<string, string> = {};
  const markers: Record<string, number> = {};
  const filled = raw.replace(GAP, (_, id: string, solution: string) => {
    gaps[id] = solution;
    return fill ? fill(id, solution) : solution;
  });
  const code = filled
    .trimEnd()
    .split('\n')
    .map((line, index) =>
      line.replace(LINE_MARKER, (_, name: string) => {
        markers[name] = index + 1;
        return '';
      }),
    )
    .join('\n');
  return { code, markers, gaps };
}

/** Código sin comentarios, pieza sellada ni texto; conserva {variable} seguido de § para detectarlo. */
export function stripForConcepts(code: string): string {
  return code
    .replace(SEALED, '')
    .replace(/"(?:[^"\\]|\\.)*"/g, (text) => (text.match(/\{[a-z_]+\}/g) ?? []).map((v) => `${v}§`).join(' '))
    .replace(/'[^']'/g, '')
    .replace(/\/\/.*$/gm, '');
}
