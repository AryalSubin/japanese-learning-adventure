import { test, expect } from '@playwright/test';
import { completeVowelLesson } from './helpers';

test('dashboard loads with the first lesson ready', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your first characters are waiting.' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Start lesson 1/ })).toBeVisible();
});

test('locked lessons cannot be opened', async ({ page }) => {
  await page.goto('/learn/h1-k');
  await expect(page.getByText(/The K row is still locked/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'See all lessons' })).toBeVisible();
});

test('completing a lesson persists across reloads and unlocks the next', async ({ page }) => {
  await completeVowelLesson(page);
  await expect(page.getByRole('link', { name: /Next: The K row/ })).toBeVisible();

  await page.reload();
  await page.goto('/');
  await expect(page.getByText('Basic hiragana learned')).toBeVisible();
  await expect(page.locator('.dash-stats .value').first()).toContainText('5');

  await page.goto('/learn');
  await expect(page.getByRole('link', { name: /The K row/ })).toBeVisible();
  await page.goto('/chart');
  await expect(page.getByRole('cell', { name: /あ, a\. (New|Learning)/ })).toBeVisible();
});

test('practice explains when nothing has been learned yet', async ({ page }) => {
  await page.goto('/practice/revision');
  await expect(page.getByText(/Revision starts once you have passed your first lesson/)).toBeVisible();
});

test('unknown routes show a helpful page', async ({ page }) => {
  await page.goto('/does-not-exist');
  await expect(page.getByText("This page doesn't exist.")).toBeVisible();
});
