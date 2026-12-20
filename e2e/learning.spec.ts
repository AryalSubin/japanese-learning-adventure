import { test, expect } from '@playwright/test';
import { completeVowelLesson, dismissGuides } from './helpers';

test.beforeEach(({ page }) => dismissGuides(page));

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
  // Progress bars keep their real width after their entrance animation (5 of 46 ≈ 11%).
  await page.goto('/progress');
  const bar = page.getByRole('progressbar', { name: 'Basic hiragana learned' }).locator('span').first();
  await expect.poll(async () => bar.evaluate((el) => el.getBoundingClientRect().width), { timeout: 6000 }).toBeGreaterThan(5);
  await page.waitForTimeout(2000);
  expect(await bar.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(5);
  await page.goto('/');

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

test('the new learning pages open without errors', async ({ page }) => {
  for (const [url, heading] of [
    ['/flashcards', /Flashcards/],
    ['/read', /^Read/],
    ['/read/c-meet', /はじめまして/],
    ['/daily', /Daily session/],
    ['/collection', /Pets & items/],
    ['/learn?track=grammar', /Lessons/],
  ] as const) {
    await page.goto(url);
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    await expect(page.getByText('This page ran into a problem')).toHaveCount(0);
  }
});

test('a conversation can be answered and its result is saved', async ({ page }) => {
  await page.goto('/read/c-greet');
  await page.getByRole('button', { name: /Answer \d+ questions/ }).click();
  for (let i = 0; i < 10; i++) {
    const next = page.getByRole('button', { name: /^(Next|See results)/ });
    if (await page.getByRole('heading', { name: 'Worth another look' }).or(page.getByText(/of \d+ correct/)).first().isVisible()) break;
    const choice = page.locator('.ex-options .choice:not([disabled])').first();
    if (await choice.isVisible()) {
      await choice.click();
      const reveal = page.getByRole('button', { name: 'Show the answer' });
      if (await reveal.isVisible()) await reveal.click();
    } else {
      // Matching: pair each Japanese line with any free meaning, then check.
      const left = page.locator('.ex-match-col').first().locator('.choice');
      const right = page.locator('.ex-match-col').nth(1).locator('.choice');
      const n = await left.count();
      for (let k = 0; k < n; k++) {
        await left.nth(k).click();
        await right.nth(k).click();
      }
      await page.getByRole('button', { name: 'Check' }).click();
    }
    await next.click();
    await page.waitForTimeout(400); // let the previous card animate out
  }
  await expect(page.getByText(/of \d+ correct/)).toBeVisible();
  await page.goto('/read');
  await expect(page.getByText(/conversations cleared/)).toBeVisible();
});

test('flashcards: grading moves on, swiping grades and moves on', async ({ page }) => {
  await page.goto('/flashcards');
  await page.getByRole('button', { name: /^Start \d+ cards/ }).click();
  const counter = page.locator('.quiz-counter');
  await expect(counter).toHaveText(/^1 \//);

  // A grade button records the grade and goes straight to the next card.
  await page.getByRole('button', { name: 'Flip card' }).click();
  await page.locator('.fc-grade-hard').click();
  await expect(counter).toHaveText(/^2 \//);

  // Swiping a flipped card to the right counts as "knew it" and moves on.
  await page.keyboard.press('Space');
  await page.waitForTimeout(700); // let the flip finish
  const box = (await page.locator('.fc-swipe').boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 220, y, { steps: 12 });
  await page.mouse.up();
  await expect(counter).toHaveText(/^3 \//);

  // Still learning (← key) brings the card back later in the session.
  const total = Number((await counter.innerText()).split('/')[1]);
  await page.keyboard.press('Space');
  await page.waitForTimeout(700);
  await page.keyboard.press('ArrowLeft');
  await expect(counter).toHaveText(new RegExp(`^4 / ${total + 1}$`));
});

test('the chart switches to katakana and remembers it', async ({ page }) => {
  await page.goto('/chart');
  await expect(page.getByRole('heading', { name: /Hiragana chart/ })).toBeVisible();
  await page.getByRole('button', { name: 'Katakana' }).click();
  await expect(page.getByRole('heading', { name: /Katakana chart/ })).toBeVisible();
  await expect(page.getByRole('cell', { name: /^ア, a\./ })).toBeVisible();
  await page.getByRole('button', { name: /Foreign sounds/ }).click();
  await expect(page.getByRole('cell', { name: /^ファ, fa\./ })).toBeVisible();
  await page.goto('/chart');
  await expect(page.getByRole('heading', { name: /Katakana chart/ })).toBeVisible();
});
