import type { CompilerError } from '../../src/lib/generated.ts';

interface Diagnostic {
  level: string;
  message: string;
  code: { code: string } | null;
  rendered: string;
  spans: { line_start: number; is_primary: boolean }[];
}

const toCompilerError = (diagnostic: Diagnostic): CompilerError => ({
  code: diagnostic.code?.code ?? '',
  line: diagnostic.spans.find((span) => span.is_primary)?.line_start ?? 0,
  message: diagnostic.message,
  rendered: diagnostic.rendered.trimEnd(),
});

/** Lee la salida de `rustc --error-format=json`. Los mensajes sin posición son resúmenes y se ignoran. */
export function parseDiagnostics(stderr: string): { errors: CompilerError[]; warnings: string[] } {
  const located = stderr
    .split('\n')
    .filter((line) => line.startsWith('{'))
    .map((line) => JSON.parse(line) as Diagnostic)
    .filter((diagnostic) => diagnostic.spans.length > 0);
  return {
    errors: located.filter((d) => d.level === 'error').map(toCompilerError),
    warnings: located.filter((d) => d.level === 'warning').map((d) => d.message),
  };
}
