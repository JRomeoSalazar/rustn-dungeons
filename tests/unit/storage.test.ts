import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { complete, emptyProgress } from '../../src/lib/progress.ts';
import { canPersist, loadProgress, PROGRESS_EVENT, resetProgress, saveProgress } from '../../src/islands/storage.ts';

const data = new Map<string, string>();
let events: string[] = [];
const working = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => void data.set(key, value),
  removeItem: (key: string) => void data.delete(key),
};
const blocked = () => {
  throw new Error('almacenamiento bloqueado');
};

const useStorage = (storage: object) => Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });

beforeEach(() => {
  data.clear();
  events = [];
  useStorage(working);
  Object.defineProperty(globalThis, 'document', { value: { dispatchEvent: (e: Event) => events.push(e.type) }, configurable: true });
});

test('lo guardado se vuelve a leer igual', () => {
  const progress = complete(emptyProgress(), '0-0');
  saveProgress(progress);
  assert.deepEqual(loadProgress(), progress);
});

test('guardar avisa al resto de la página', () => {
  saveProgress(emptyProgress());
  assert.deepEqual(events, [PROGRESS_EVENT]);
});

test('reiniciar borra los niveles', () => {
  saveProgress(complete(emptyProgress(), '0-0'));
  resetProgress();
  assert.deepEqual(loadProgress(), emptyProgress());
});

test('canPersist no deja rastro', () => {
  assert.equal(canPersist(), true);
  assert.equal(data.size, 0);
});

test('con el almacenamiento bloqueado nada lanza errores y se sigue avisando', () => {
  useStorage({ getItem: blocked, setItem: blocked, removeItem: blocked });
  assert.equal(canPersist(), false);
  assert.deepEqual(loadProgress(), emptyProgress());
  saveProgress(emptyProgress());
  assert.deepEqual(events, [PROGRESS_EVENT]);
});
