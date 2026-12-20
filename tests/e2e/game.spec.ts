import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { LEVELS, seedLevels, setStorage, solveLevel, STORAGE_KEY } from './helpers.ts';

const PAGES = ['/', '/mapa/', '/victoria/', '/creditos/', '/no-existe/', ...LEVELS.map((id) => `/nivel/${id}/`)];

test('se juega de la portada a la victoria y el progreso queda guardado', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Empezar' }).click();
  for (const id of LEVELS) {
    await expect(page).toHaveURL(`/nivel/${id}/`);
    const reward = page.locator('[data-part="reward"]');
    await expect(reward).toBeHidden();
    await solveLevel(page);
    await expect(reward).toBeVisible();
    await expect(page.locator('[data-part="xp"]')).toHaveText('+100 de experiencia.');
    await reward.getByRole('link').last().click();
  }
  await expect(page).toHaveURL('/victoria/');
  await page.goto('/mapa/');
  await page.reload();
  await expect(page.locator('[data-state="done"]')).toHaveCount(LEVELS.length);
  await expect(page.locator('[data-xp]')).toHaveText('1200');
  expect(errors).toEqual([]);
});

test('fallar explica el error, resta experiencia y deja reintentar', async ({ page }) => {
  await seedLevels(page, ['0-0']);
  await page.goto('/nivel/1-1/');
  const step = page.locator('[data-step]').first();
  await step.getByRole('button').click();
  await expect(step.getByRole('status')).toContainText('Elige una respuesta');
  await step.locator('input:not([data-correct])').first().check();
  await step.getByRole('button').click();
  await expect(step.locator('.feedback:visible')).toContainText('Fallo.');
  await expect(page.locator('[data-step]').nth(1)).toBeHidden();
  await page.reload();
  await solveLevel(page);
  await expect(page.locator('[data-part="xp"]')).toHaveText('+60 de experiencia.');
});

test('los huecos se rellenan en el código', async ({ page }) => {
  await seedLevels(page, LEVELS.slice(0, 4));
  await page.goto('/nivel/1-4/');
  await page.getByText('attack: i32, defense: i32', { exact: true }).last().click();
  await expect(page.locator('.slot').first()).toHaveText('attack: i32, defense: i32');
});

test('un nivel bloqueado se puede leer pero no jugar', async ({ page }) => {
  await page.goto('/nivel/1-5/');
  await expect(page.getByRole('heading', { name: 'Reto bloqueado' })).toBeVisible();
  await expect(page.locator('[data-part="arena"]')).toBeHidden();
});

for (const [name, value] of [['corrupto', '{"version":1,"les'], ['de otra versión', '{"version":42,"lessons":{"0-0":1}}'], ['absurdo', '[null]']] as const) {
  test(`un progreso ${name} no rompe la web`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await setStorage(page, value);
    await page.goto('/mapa/');
    await expect(page.locator('[data-state="current"]')).toHaveAttribute('data-lesson', '0-0');
    await page.goto('/nivel/0-0/');
    await solveLevel(page);
    await page.goto('/mapa/');
    await expect(page.locator('[data-state="current"]')).toHaveAttribute('data-lesson', '1-1');
    expect(errors).toEqual([]);
  });
}

test('sin localStorage el juego sigue funcionando', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError'); } });
  });
  await page.goto('/nivel/1-1/');
  await solveLevel(page);
  await expect(page.locator('[data-part="reward"]')).toBeVisible();
});

test('un nivel se supera solo con el teclado', async ({ page }) => {
  await seedLevels(page, LEVELS.slice(0, 8));
  await page.goto('/nivel/1-8/');
  for (const step of await page.locator('[data-step]').all()) {
    const radios = step.locator('input[type=radio]');
    for (let guard = 0; guard < 60; guard++) {
      await page.keyboard.press('Tab');
      if (await radios.evaluateAll((all) => all.includes(document.activeElement as HTMLElement))) break;
    }
    await page.keyboard.press('Space');
    const target = step.locator('input[data-correct]');
    for (let guard = 0; guard < 6 && !(await target.isChecked()); guard++) await page.keyboard.press('ArrowDown');
    await expect(target).toBeChecked();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('[data-part="reward"]')).toBeVisible();
});

test('borrar la partida pide confirmación', async ({ page }) => {
  await seedLevels(page, ['0-0']);
  await page.goto('/creditos/');
  await page.getByRole('button', { name: 'Borrar la partida' }).click();
  await expect(page.locator('[data-done]')).toHaveText('1');
  await page.getByRole('button', { name: 'Sí, borrar mi partida' }).click();
  await expect(page.locator('[data-done]')).toHaveText('0');
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toContain('"lessons":{}');
});

test('con movimiento reducido no hay animaciones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('todas las páginas son accesibles y caben en la pantalla', async ({ page }) => {
  test.setTimeout(120_000);
  await seedLevels(page, LEVELS.slice(0, -1));
  for (const path of PAGES) {
    await page.goto(path);
    // Se revela todo lo oculto para revisar también pistas, recompensas y avisos.
    await page.locator('main').evaluate((main) => {
      for (const element of main.querySelectorAll('[hidden]')) element.removeAttribute('hidden');
    });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect.soft(violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect.soft(overflow, `${path} se desborda`).toBe(0);
  }
});
