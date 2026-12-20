import { test, expect } from '@playwright/test';
import { dismissGuides } from './helpers';

test.beforeEach(({ page }) => dismissGuides(page));

test('phone layout uses the bottom navigation and fits the screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.bottom-nav')).toBeVisible();
  await expect(page.locator('.app-rail')).toBeHidden();
  // The bar stays pinned to the bottom of the screen while the page scrolls.
  await expect(page.locator('.bottom-nav')).toHaveCSS('position', 'fixed');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  // A new learner starts with Home, Learn and You; Read opens later.
  const nav = page.locator('.bottom-nav');
  await expect(nav.getByRole('link')).toHaveText([/Home/, /Learn/, /You/]);
  await nav.getByRole('link', { name: /Learn/ }).click();
  await expect(page.getByRole('heading', { name: /^Lessons/ })).toBeVisible();
  await page.goto('/read');
  await expect(page.getByRole('heading', { name: /^Read/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Nice to meet you/ })).toBeVisible();
});
