import { expect, type Page } from '@playwright/test';

export const STORAGE_KEY = 'rust-n-goblins:progress';
export const LEVELS = ['0-0', ...Array.from({ length: 11 }, (_, i) => `1-${i + 1}`)];

const done = { completed: true, attempts: 1, xp: 100 };

export async function setStorage(page: Page, value: string) {
  await page.addInitScript(
    ([key, text]) => {
      if (!sessionStorage.getItem('seeded')) localStorage.setItem(key!, text!);
      sessionStorage.setItem('seeded', '1');
    },
    [STORAGE_KEY, value],
  );
}

export const seedLevels = (page: Page, ids: string[]) =>
  setStorage(page, JSON.stringify({ version: 1, lessons: Object.fromEntries(ids.map((id) => [id, done])) }));

/** Resuelve el nivel abierto eligiendo las respuestas marcadas como correctas en el build. */
export async function solveLevel(page: Page) {
  const checks = page.locator('.checklist input');
  if (await checks.count()) {
    for (const check of await checks.all()) await check.check();
    await page.getByRole('button', { name: 'Coger el farol' }).click();
    return;
  }
  const steps = page.locator('[data-step]');
  for (let i = 0; i < (await steps.count()); i++) {
    const step = steps.nth(i);
    for (const answer of await step.locator('input[data-correct]').all()) {
      await answer.check();
      // En los huecos, el código muestra la opción elegida.
      const slot = await answer.getAttribute('data-fills');
      if (slot) await expect(page.locator(`[data-slot="${slot}"]`)).toHaveText((await answer.getAttribute('data-text'))!);
    }
    await step.getByRole('button', { name: '¡Golpear!' }).click();
  }
}
