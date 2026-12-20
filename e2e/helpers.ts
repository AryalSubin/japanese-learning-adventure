import { expect, type Page } from '@playwright/test';

/** Romaji for the vowel lesson, used to answer quiz questions correctly. */
export const VOWELS: Record<string, string> = { あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o' };

/** Answers every question in the running quiz correctly, using `answers` (kana → romaji). */
export async function answerQuizCorrectly(page: Page, answers: Record<string, string>) {
  const byRomaji = Object.fromEntries(Object.entries(answers).map(([k, r]) => [r, k]));
  for (let i = 0; i < 40; i++) {
    const results = page.getByText(/correct ·/);
    if (await results.isVisible().catch(() => false)) return;
    const prompt = page.locator('.quiz-prompt');
    await expect(prompt).toBeVisible();
    const text = (await prompt.innerText()).trim();
    const target = answers[text] ?? byRomaji[text];
    if (!target) throw new Error(`No answer known for prompt "${text}"`);
    await page.locator('.quiz-choices .choice').filter({ hasText: new RegExp(`^\\s*\\d\\s*${target}\\s*$`) }).first().click();
    const next = page.getByRole('button', { name: /^(Next|See results)$/ });
    await expect(next).toBeVisible();
    await next.click();
    // Wait for the next question or the results.
    await expect(page.locator('.quiz-prompt').filter({ hasText: text })).toHaveCount(0, { timeout: 5000 }).catch(() => undefined);
  }
}

/** Plays through the vowel lesson and its quiz. */
export async function completeVowelLesson(page: Page) {
  await page.goto('/learn/h1-vowels');
  await page.getByRole('button', { name: /Begin lesson/ }).click();
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.getByRole('heading', { name: 'Now you can read these words' })).toBeVisible();
  await page.getByRole('button', { name: /Practise matching/ }).click();
  await page.getByRole('button', { name: /Skip to the quiz|Start the quiz/ }).click();
  await answerQuizCorrectly(page, VOWELS);
  await expect(page.getByRole('img', { name: 'Lesson passed' })).toBeVisible();
}

/**
 * The welcome guide (first visit) and "new feature" notes are modal. Tests
 * that are not about them dismiss them whenever they appear.
 */
export async function dismissGuides(page: Page) {
  await page.addLocatorHandler(page.locator('.guide-dialog'), async () => {
    await page.locator('.guide-dialog').getByRole('button', { name: 'Skip' }).click();
  });
  await page.addLocatorHandler(page.locator('.unlock-dialog'), async () => {
    await page.locator('.unlock-dialog').getByRole('button', { name: /^(Got it|Later)$/ }).click();
  });
}
