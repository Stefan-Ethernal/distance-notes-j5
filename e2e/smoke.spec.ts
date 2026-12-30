import { expect, test } from '@playwright/test';

test('the page loads', async ({ page }) => {
  const uncaught: Error[] = [];
  page.on('pageerror', (error) => uncaught.push(error));

  await page.goto('/');

  await expect(page).toHaveTitle('Distance Notes');
  await expect(page.getByRole('heading', { level: 1, name: 'Distance Notes' })).toBeVisible();
  expect(uncaught).toEqual([]);
});

test('an unknown API path is not the page', async ({ request }) => {
  const response = await request.get('/api/nothing');

  expect(response.status()).toBe(404);
  expect(response.headers()['content-type']).toContain('application/json');
  expect(await response.json()).toEqual({ code: 'NOT_FOUND', message: expect.any(String) });
});
