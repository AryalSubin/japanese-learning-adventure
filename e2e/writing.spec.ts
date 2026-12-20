import { test, expect } from '@playwright/test';
import { dismissGuides } from './helpers';

test.beforeEach(({ page }) => dismissGuides(page));

test('drawing strokes on the canvas produces feedback', async ({ page }) => {
  await page.goto('/writing/' + encodeURIComponent('い'));
  const canvas = page.locator('canvas.draw-canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const at = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;

  // Two strokes roughly shaped like い.
  const strokes: [number, number][][] = [
    [[0.3, 0.3], [0.3, 0.5], [0.33, 0.68], [0.38, 0.72]],
    [[0.62, 0.32], [0.68, 0.45], [0.7, 0.55]],
  ];
  for (const s of strokes) {
    await page.mouse.move(...at(...s[0]!));
    await page.mouse.down();
    for (const p of s.slice(1)) await page.mouse.move(...at(...p), { steps: 6 });
    await page.mouse.up();
  }
  await expect(page.getByText('Strokes drawn: 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('out of 100')).toBeVisible();
  // The first writing session unlocks an achievement; its celebration must be dismissible.
  const celebration = page.getByRole('dialog', { name: 'Achievement unlocked' });
  await expect(celebration).toBeVisible();
  await celebration.getByRole('button', { name: 'Continue' }).click();
  await expect(celebration).toBeHidden();
  await page.getByRole('button', { name: /Undo/ }).click();
  await expect(page.getByText('Strokes drawn: 1 of 2')).toBeVisible();
});
