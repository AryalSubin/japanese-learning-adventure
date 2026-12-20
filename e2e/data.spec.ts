import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { completeVowelLesson, dismissGuides } from './helpers';

test.beforeEach(({ page }) => dismissGuides(page));

test('exports a backup and restores it with REPLACE semantics', async ({ page }, testInfo) => {
  await completeVowelLesson(page);
  await page.goto('/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export backup/ }).click()]);
  expect(download.suggestedFilename()).toBe('japanese-learning-backup.json');
  const file = testInfo.outputPath('backup.json');
  await download.saveAs(file);
  const json = JSON.parse(await readFile(file, 'utf8'));
  expect(json.format).toBe('japanese-learning-backup');

  // Reset (with confirmation), then import the backup.
  await page.getByRole('button', { name: 'Reset progress…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset progress' }).click();
  await expect(page.getByText(/Progress reset/)).toBeVisible();
  await expect(page.getByText(/before reset/)).toBeVisible();

  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('dialog').getByRole('button', { name: 'Replace my progress' }).click();
  await expect(page.getByText(/Backup imported/)).toBeVisible();
  await page.goto('/learn');
  await expect(page.getByRole('link', { name: /The K row/ })).toBeVisible();
});

test('rejects an invalid backup without changing anything', async ({ page }, testInfo) => {
  await page.goto('/settings');
  const file = testInfo.outputPath('bad.json');
  await (await import('node:fs/promises')).writeFile(file, '{"format":"something-else"}');
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByText("This file can't be imported. Nothing was changed.")).toBeVisible();
});

test('works offline after the first load', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.dashboard')).toBeVisible();
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
    return reg.active?.state;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.dashboard')).toBeVisible();
  await page.goto('/chart');
  await expect(page.getByRole('heading', { name: /Hiragana chart/ })).toBeVisible();
  await page.goto('/writing');
  await expect(page.locator('canvas.draw-canvas')).toBeVisible();
  await context.setOffline(false);
});
