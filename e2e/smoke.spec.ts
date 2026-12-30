import { expect, test } from '@playwright/test';

test('an unknown API path is not the page', async ({ request }) => {
  const response = await request.get('/api/nothing');

  expect(response.status()).toBe(404);
  expect(response.headers()['content-type']).toContain('application/json');
  expect(await response.json()).toEqual({ code: 'NOT_FOUND', message: expect.any(String) });
});
