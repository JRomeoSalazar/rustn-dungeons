/**
 * Conceptos en orden de aparición. `detect` encuentra su uso en código Rust (sin cadenas ni
 * comentarios): así el build comprueba que nada aparece antes de enseñarse.
 */
export interface Concept {
  id: string;
  name: string;
  detect?: RegExp;
}

export const concepts: Concept[] = [
  { id: 'cargo', name: 'rustup, rustc y cargo new / run' },
  { id: 'main', name: 'Función main', detect: /\bfn main\b/ },
  { id: 'println', name: 'println!, print! y huecos {}', detect: /\bprint(ln)?!/ },
  { id: 'comments', name: 'Comentarios //' },
  { id: 'let', name: 'Variables con let', detect: /\blet\b/ },
  { id: 'mut', name: 'Mutabilidad con mut', detect: /\bmut\b/ },
  { id: 'compound', name: 'Asignación compuesta (+=, -=)', detect: /[-+*]=/ },
  { id: 'interpolation', name: 'Variables dentro de {}', detect: /\{[a-z_]+\}(?=§)/ },
  { id: 'shadowing', name: 'Shadowing' },
  { id: 'types', name: 'i32, f64, bool, char y anotaciones', detect: /\b(i32|f64|bool|char)\b/ },
  { id: 'cast', name: 'Conversión explícita con as', detect: /\bas\b/ },
  { id: 'fn', name: 'Funciones con parámetros', detect: /\bfn (?!main\b)/ },
  { id: 'return', name: 'Valor de retorno y return', detect: /->|\breturn\b/ },
  { id: 'expression', name: 'Última expresión sin ; y bloques con valor' },
  { id: 'if', name: 'if / else if / else', detect: /\b(if|else)\b/ },
  { id: 'if-expression', name: 'if como expresión', detect: /= if\b/ },
  { id: 'logic', name: 'Comparaciones y &&, ||', detect: /==|&&|\|\||<=|>=| < | > / },
  { id: 'for', name: 'for y rangos', detect: /\bfor\b|\.\./ },
  { id: 'while', name: 'while', detect: /\bwhile\b/ },
  { id: 'loop', name: 'loop y break (con valor)', detect: /\b(loop|break)\b/ },
  { id: 'string', name: 'String: String::from, push_str, is_empty, ==', detect: /\bString\b|\.push_str|\.is_empty/ },
  { id: 'format', name: 'format!', detect: /\bformat!/ },
  { id: 'scope', name: 'Dueño, ámbito y drop' },
  { id: 'move', name: 'Move' },
  { id: 'copy', name: 'Copy' },
  { id: 'clone', name: 'clone', detect: /\.clone\(\)/ },
  { id: 'ownership-fn', name: 'Ownership al llamar y devolver', detect: /: String[,)]|-> String/ },
  { id: 'sealed', name: 'Pieza sellada read_command()', detect: /\bread_command\(/ },
];

/** Temario de mundos posteriores: no puede aparecer fuera de la pieza sellada. */
export const notYetTaught =
  /(?<!&)&(?!&)\s*(mut\b|[a-z_'"])|\b(match|struct|enum|impl|trait|use|mod|const|static|Vec|Option|Result|Some|None|Ok|Err|unwrap|expect)\b|vec!|\?;|\.iter\(/;
