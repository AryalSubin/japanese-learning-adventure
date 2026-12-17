import { test, expect } from '@playwright/test';

test('phone layout uses the bottom navigation and fits the screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.bottom-nav')).toBeVisible();
  await expect(page.locator('.app-rail')).toBeHidden();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.locator('.bottom-nav').getByRole('link', { name: /Read/ }).click();
  await expect(page.getByRole('heading', { name: /^Read/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Nice to meet you/ })).toBeVisible();
});
