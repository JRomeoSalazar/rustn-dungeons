import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addFailure, complete, emptyProgress, isUnlocked, nextLesson, parseProgress, totalXp } from '../../src/lib/progress.ts';

test('lo vacío, corrupto o desconocido da una partida nueva', () => {
  const broken = [null, '', '{', 'null', '[]', '7', '"hola"', '{}', '{"version":1}', '{"version":1,"lessons":[]}', '{"version":0,"lessons":{}}', '{"version":99,"lessons":{"1-1":{}}}', '{"version":"__proto__","lessons":{}}'];
  for (const raw of broken) assert.deepEqual(parseProgress(raw), emptyProgress(), String(raw));
});

test('descarta solo las entradas rotas', () => {
  const good = { completed: true, attempts: 1, xp: 100 };
  const raw = JSON.stringify({
    version: 1,
    lessons: { '0-0': good, '1-1': { completed: 'sí', attempts: 1, xp: 1 }, '1-2': null, '1-3': { completed: true, attempts: -1, xp: 5 }, otra: good },
  });
  assert.deepEqual(parseProgress(raw).lessons, { '0-0': good });
});

test('migra versiones anteriores y reinicia si la migración no avanza', () => {
  const old = JSON.stringify({ version: 0, done: ['0-0'] });
  const entry = { completed: true, attempts: 1, xp: 30 };
  const upgrade = { 0: () => ({ version: 1, lessons: { '0-0': entry } }) };
  assert.deepEqual(parseProgress(old, upgrade).lessons, { '0-0': entry });
  assert.deepEqual(parseProgress(old, { 0: (data) => data }), emptyProgress());
});

test('la experiencia baja con los fallos y no se gana dos veces', () => {
  const xpAfter = (failures: number) => {
    let progress = emptyProgress();
    for (let i = 0; i < failures; i++) progress = addFailure(progress, '1-1');
    return complete(progress, '1-1');
  };
  assert.deepEqual([0, 1, 2, 9].map((n) => totalXp(xpAfter(n))), [100, 60, 30, 30]);
  const done = xpAfter(1);
  assert.equal(complete(done, '1-1'), done);
  assert.equal(addFailure(done, '1-1'), done);
});

test('cada nivel se abre al superar el anterior', () => {
  const progress = complete(emptyProgress(), '0-0');
  assert.equal(isUnlocked(progress, undefined), true);
  assert.equal(isUnlocked(progress, '0-0'), true);
  assert.equal(isUnlocked(progress, '1-1'), false);
  assert.equal(nextLesson(progress, ['0-0', '1-1']), '1-1');
  assert.equal(nextLesson(progress, ['0-0']), undefined);
});
