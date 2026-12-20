import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/** First visit: the welcome guide opens once the intro clears. Close it from the keyboard. */
async function openFresh(page: Page) {
  await page.goto('/');
  const guide = page.locator('.guide-dialog');
  await expect(guide).toBeVisible({ timeout: 10000 });
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
}

test('the app can be used from the keyboard', async ({ page }) => {
  await openFresh(page);

  // "?" lists the shortcuts; Escape closes the list.
  await page.keyboard.press('?');
  const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  // g then l goes to Learn.
  await page.keyboard.press('g');
  await page.keyboard.press('l');
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.getByRole('heading', { name: /^Lessons/ })).toBeVisible();

  // Open the first lesson and walk it with Enter and the arrow keys.
  await page.locator('a.lesson-row').first().focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/learn\/.+/);
  await expect(page.getByRole('button', { name: /Begin lesson/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/^1\/\d+$/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText(/^2\/\d+$/)).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByText(/^1\/\d+$/)).toBeVisible();

  // Escape steps back out of the lesson.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Begin lesson/ })).toBeVisible();
});

test('arrow keys move along the main menu', async ({ page }) => {
  await openFresh(page);
  const items = page.locator('.app-rail [data-roving] a');
  await items.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(items.first()).toBeFocused();
});
