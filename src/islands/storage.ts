import { emptyProgress, parseProgress, type Progress } from '../lib/progress.ts';

const STORAGE_KEY = 'rust-n-goblins:progress';
export const PROGRESS_EVENT = 'progress-change';

/** El navegador puede negar el almacenamiento (modo privado, cookies bloqueadas). */
export function canPersist(): boolean {
  try {
    const probe = `${STORAGE_KEY}:probe`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Sin almacenamiento se puede seguir jugando esta pantalla; solo no se recuerda.
  }
  document.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
}

export function resetProgress(): void {
  saveProgress(emptyProgress());
}
