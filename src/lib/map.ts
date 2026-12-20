export type Exit = 'left' | 'right' | 'down' | 'none';

/** Recorrido en zigzag: cada fila avanza en sentido contrario a la anterior. */
export function place(index: number, columns: number, total: number): { row: number; column: number; exit: Exit } {
  const row = Math.floor(index / columns);
  const step = index % columns;
  const forward = row % 2 === 0;
  const column = forward ? step : columns - 1 - step;
  const exit = index === total - 1 ? 'none' : step === columns - 1 ? 'down' : forward ? 'right' : 'left';
  return { row: row + 1, column: column + 1, exit };
}
