/** Progreso del jugador. Funciones puras: quien las llama decide dónde se guarda. */
export const PROGRESS_VERSION = 1;
const XP_BY_FAILURES = [100, 60] as const;
const XP_MINIMUM = 30;
const ID_PATTERN = /^\d+-\d+$/;

export interface LessonProgress {
  completed: boolean;
  attempts: number;
  xp: number;
}

export interface Progress {
  version: typeof PROGRESS_VERSION;
  lessons: Record<string, LessonProgress>;
}

export const emptyProgress = (): Progress => ({ version: PROGRESS_VERSION, lessons: {} });

/** Versión antigua → función que la sube un escalón. Sin entrada para una versión, se reinicia. */
export const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

function migrate(data: Record<string, unknown>, steps: typeof migrations): Record<string, unknown> | null {
  let current = data;
  while (current.version !== PROGRESS_VERSION) {
    const from = current.version;
    const step = typeof from === 'number' && Object.hasOwn(steps, from) ? steps[from] : undefined;
    if (!step) return null;
    const next = step(current);
    if (typeof next.version !== 'number' || next.version <= (from as number)) return null;
    current = next;
  }
  return current;
}

/** Acepta cualquier texto. Lo que no reconoce lo descarta, entrada por entrada. */
export function parseProgress(raw: string | null, steps = migrations): Progress {
  const result = emptyProgress();
  if (!raw) return result;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return result;
  }
  const current = isRecord(data) ? migrate(data, steps) : null;
  if (!current || !isRecord(current.lessons)) return result;
  for (const [id, entry] of Object.entries(current.lessons)) {
    if (!ID_PATTERN.test(id) || !isRecord(entry)) continue;
    const { completed, attempts, xp } = entry;
    if (typeof completed !== 'boolean' || !isCount(attempts) || !isCount(xp)) continue;
    result.lessons[id] = { completed, attempts, xp: Math.min(xp, XP_BY_FAILURES[0]) };
  }
  return result;
}

export const xpForFailures = (failures: number): number => XP_BY_FAILURES[failures] ?? XP_MINIMUM;

const entryOf = (progress: Progress, id: string): LessonProgress =>
  progress.lessons[id] ?? { completed: false, attempts: 0, xp: 0 };

export function addFailure(progress: Progress, id: string): Progress {
  const entry = entryOf(progress, id);
  if (entry.completed) return progress;
  return { ...progress, lessons: { ...progress.lessons, [id]: { ...entry, attempts: entry.attempts + 1 } } };
}

/** Completar dos veces no da más XP: solo cuenta la primera. */
export function complete(progress: Progress, id: string): Progress {
  const entry = entryOf(progress, id);
  if (entry.completed) return progress;
  const done = { completed: true, attempts: entry.attempts + 1, xp: xpForFailures(entry.attempts) };
  return { ...progress, lessons: { ...progress.lessons, [id]: done } };
}

export const isCompleted = (progress: Progress, id: string): boolean => entryOf(progress, id).completed;

export const isUnlocked = (progress: Progress, previousId: string | undefined): boolean =>
  !previousId || isCompleted(progress, previousId);

export const totalXp = (progress: Progress): number =>
  Object.values(progress.lessons).reduce((sum, lesson) => sum + lesson.xp, 0);

export const nextLesson = (progress: Progress, order: string[]): string | undefined =>
  order.find((id) => !isCompleted(progress, id));

export type LessonState = 'done' | 'current' | 'locked';

/** Estado de cada nivel en el mapa. El primero sin superar es el actual; los demás esperan. */
export function lessonStates(progress: Progress, order: string[]): Record<string, LessonState> {
  const current = nextLesson(progress, order);
  return Object.fromEntries(order.map((id) => [id, isCompleted(progress, id) ? 'done' : id === current ? 'current' : 'locked']));
}

/** Adónde lleva la portada. `null` si todavía no hay partida. */
export function continueTarget(progress: Progress, order: string[]): { label: string; href: string } | null {
  if (!order[0] || !isCompleted(progress, order[0])) return null;
  const next = nextLesson(progress, order);
  return next ? { label: 'Continuar', href: `/nivel/${next}/` } : { label: 'Ver el mapa', href: '/mapa/' };
}

export const completedCount = (progress: Progress): number =>
  Object.values(progress.lessons).filter((lesson) => lesson.completed).length;
