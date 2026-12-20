import { test, expect } from '@playwright/test';
import { completeVowelLesson } from './helpers';

test('the welcome guide shows once, on the first visit', async ({ page }) => {
  await page.goto('/');
  const guide = page.getByRole('dialog', { name: 'Welcome to Kana Quest' });
  await expect(guide).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole('dialog').getByRole('button', { name: 'Next' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start lesson 1' }).click();
  await expect(page).toHaveURL(/\/learn\/h1-vowels$/);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your first characters are waiting.' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('sections open as lessons are finished, with a note and a New dot', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button', { name: 'Skip' }).click();
  const rail = page.locator('.app-rail');
  await expect(rail.getByRole('link', { name: /Practice/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Coming up' })).toBeVisible();

  await completeVowelLesson(page);
  await page.goto('/');
  const note = page.getByRole('dialog', { name: /new things to explore/ });
  await expect(note).toContainText('Quizzes');
  await note.getByRole('button', { name: 'Got it' }).click();

  const practice = rail.getByRole('link', { name: /Practice/ });
  await expect(practice.locator('.nav-new-dot')).toBeVisible();
  await practice.click();
  await expect(page.getByRole('heading', { name: /^Practice/ })).toBeVisible();
  await expect(practice.locator('.nav-new-dot')).toHaveCount(0);
});

test('"Show every section" opens everything without notes', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('dialog').getByRole('button', { name: 'Skip' }).click();
  await page.getByText('Show every section now').click();
  await page.goto('/');
  await expect(page.locator('.app-rail').getByRole('link')).toHaveCount(6);
  await expect(page.locator('.unlock-dialog')).toHaveCount(0);
});
