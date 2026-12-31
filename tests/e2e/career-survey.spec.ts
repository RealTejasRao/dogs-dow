import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/survey2');
  await expect(page.locator('.career')).not.toContainText(
    /Skilled Sapiens|Singapore|Vietnam|Indonesia|Emirates/,
  );
  await page.getByRole('checkbox', { name: /18 or older/ }).check();
  await page.locator('.career .lab-primary').click();
});
for (const [country, local, price] of [
  ['United Arab Emirates', 'different industry', 'AED 399'],
  ['Singapore', 'SkillsFuture', 'SGD 149'],
  ['Vietnam', 'past three months', 'VND 990,000'],
  ['Indonesia', 'P2MW', 'IDR 599,000'],
]) {
  test(country, async ({ page }) => {
    const choices = page.locator('.career .lab-option'),
      next = page.locator('.career .lab-primary');
    for (let i = 1; i <= 8; i++) {
      await expect(page.getByText('Question ' + i + ' of 8')).toBeVisible();
      if (i === 6) await expect(page.locator('#career-title')).toContainText(local);
      if (i === 7) {
        await expect(page.locator('#concept')).toContainText(price);
        await expect(page.locator('#concept li')).toHaveCount(5);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await (i === 1 ? choices.filter({ hasText: country }) : choices.nth(i === 2 ? 1 : 0)).click();
      if (i === 8) {
        await expect(next).toContainText('Submit response');
        const posted = page.waitForRequest((r) => r.url().endsWith('/api/career-survey'));
        await next.click();
        const payload = (await posted).postDataJSON();
        expect(payload.answers).toHaveLength(8);
        expect(payload).not.toHaveProperty('email');
        expect(payload).not.toHaveProperty('followUp');
      } else await next.click();
    }
    await expect(page.getByText('Preview complete. No answers were saved.')).toBeVisible();
  });
}
for (const path of [[4], [0, 0], [1, 0], [2, 4, 5], [3, 0, 5]])
  test('screen out ' + path.join('-'), async ({ page }) => {
    let sent = false;
    page.on('request', (r) => {
      if (r.url().endsWith('/api/career-survey')) sent = true;
    });
    for (const i of path) {
      await page.locator('.career .lab-option').nth(i).click();
      await page.locator('.career .lab-primary').click();
    }
    await expect(page.getByText(/No answers were saved/)).toBeVisible();
    expect(sent).toBe(false);
  });
