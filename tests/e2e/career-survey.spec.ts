import { test, expect } from '@playwright/test';
const path = '/skilled-sapiens-survey-iim-guwahati';
test.beforeEach(async ({ page }) => {
  await page.goto(path);
  const consent = page.getByRole('checkbox', { name: /18 or older/ });
  await expect(consent).not.toBeChecked();
  await expect(consent).toHaveAttribute('required', '');
  await consent.check();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
});
for (const [country, currency, price] of [
  ['Singapore', 'SGD', '1,000+'],
  ['United Arab Emirates', 'AED', '2,000+'],
  ['Vietnam', 'VND', '5M+'],
  ['Indonesia', 'IDR', '2M+'],
]) {
  test(country + ' career preview', async ({ page }) => {
    const choices = page.locator('.career .lab-option');
    for (let i = 1; i <= 10; i++) {
      await expect(page.getByText('Question ' + i + ' of 10')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (i === 2) await expect(page.locator('#scenario')).toContainText(country);
      await expect(page.locator('.career')).not.toContainText('—');
      if (i === 2)
        await expect(page.locator('#career-title')).toHaveText('What is your current professional status?');
      if (i === 10) {
        await expect(page.locator('#career-title')).toContainText('same choices in real life');
        await expect(choices).toHaveCount(5);
      }
      if (i === 4)
        await expect(choices.first()).toContainText(
          ['SGD', 'AED'].includes(currency) ? 'target industry' : 'startup mentors',
        );
      if (i === 1) await choices.filter({ hasText: country }).click();
      else if (i === 8) {
        await expect(page.locator('#career-help')).toContainText(currency);
        await choices.filter({ hasText: price }).click();
      } else {
        const n = i === 6 ? 2 : 1;
        for (let j = 0; j < n; j++) await choices.nth(j).click();
        if (i === 6) await expect(choices.nth(n).locator('input')).toBeDisabled();
        if (n > 1) {
          await choices.last().click();
          await expect(choices.locator('input:checked')).toHaveCount(1);
          await expect(choices.last().locator('input')).toBeChecked();
          for (let j = 0; j < n; j++) await choices.nth(j).click();
          await expect(choices.last().locator('input')).not.toBeChecked();
        }
      }
      await page.locator('.career .lab-primary').click();
    }
    await expect(page.getByText('Preview complete. No answers were saved.')).toBeVisible();
  });
}
test('Other ends without posting', async ({ page }) => {
  let posted = false;
  page.on('request', (r) => {
    if (r.url().endsWith('/api/career-survey')) posted = true;
  });
  await page.locator('.career .lab-option').last().click();
  await page.locator('.career .lab-primary').click();
  await expect(page.getByText(/No answers were saved/)).toBeVisible();
  expect(posted).toBe(false);
});
