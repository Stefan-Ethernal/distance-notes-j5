import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { CONVERSIONS_PATH, type Conversion } from '../src/shared/api.js';

// The tests share one database and run one after another (`workers: 1`).

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const field = (page: Page): Locator => page.getByRole('textbox', { name: 'Kilometres' });
const result = (page: Page): Locator => page.getByRole('status');
const alert = (page: Page): Locator => page.getByRole('alert');
const rows = (page: Page): Locator =>
  page.getByRole('region', { name: 'Last 10 conversions' }).getByRole('listitem');

async function convert(page: Page, km: string): Promise<void> {
  await field(page).fill(km);
  await page.getByRole('button', { name: 'Convert', exact: true }).click();
}

/** Stores conversions through the API and returns their texts on the screen, newest first. */
async function store(request: APIRequestContext, values: readonly string[]): Promise<string[]> {
  const texts: string[] = [];
  for (const km of values) {
    const response = await request.post(CONVERSIONS_PATH, { data: { km } });
    expect(response.status()).toBe(201);
    const { miles } = (await response.json()) as Conversion;
    texts.unshift(`${km} km = ${miles} miles`);
  }
  return texts;
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test('converts and remembers', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await expect(page).toHaveTitle('Distance Notes');
  await expect(page.getByRole('heading', { level: 1, name: 'Distance Notes' })).toBeVisible();

  await convert(page, '12.5');

  await expect(result(page)).toHaveText('12.5 km = 7.77 miles');
  await expect(rows(page).first()).toContainText('12.5 km = 7.77 miles');
  await page.reload();
  await expect(rows(page).first()).toContainText('12.5 km = 7.77 miles');
  expect(errors).toEqual([]);
});

test('shows only the last ten', async ({ page, request }) => {
  const values = Array.from({ length: 11 }, (_, index) => String(101 + index));
  const newestFirst = await store(request, values);

  await page.goto('/');

  await expect(rows(page)).toHaveCount(10);
  await expect(rows(page)).toContainText(newestFirst.slice(0, 10));
});

test('works by keyboard', async ({ page }) => {
  await page.goto('/');

  await page.keyboard.press('Tab');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('42.2');
  await page.keyboard.press('Enter');

  await expect(result(page)).toHaveText('42.2 km = 26.22 miles');
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveCSS('outline-style', 'solid');
  await expect(field(page)).toHaveCSS('outline-width', '3px');
});

test('refuses an invalid value', async ({ page, request }) => {
  const [newest = ''] = await store(request, ['21.1']);
  await page.goto('/');
  await expect(rows(page).first()).toContainText(newest);
  const before = await rows(page).allTextContents();

  await convert(page, '1.234');

  await expect(alert(page)).toContainText('at most two decimals');
  await expect(rows(page)).toHaveText(before);
  await page.reload();
  await expect(rows(page)).toHaveText(before);
});

test('recovers when the server is back', async ({ page }) => {
  await page.goto('/');
  await page.route(`**${CONVERSIONS_PATH}`, (route) => route.abort('connectionrefused'));

  await convert(page, '8.05');

  await expect(alert(page)).toContainText('did not work');
  await expect(field(page)).toHaveValue('8.05');

  await page.unroute(`**${CONVERSIONS_PATH}`);
  await page.getByRole('button', { name: 'Convert', exact: true }).click();

  await expect(result(page)).toHaveText('8.05 km = 5.00 miles');
  await expect(alert(page)).toHaveCount(0);
  await expect(rows(page).first()).toContainText('8.05 km = 5.00 miles');
});

test('has no accessibility violations', async ({ page }) => {
  async function expectAccessible(state: string): Promise<void> {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
      expect(violations, `${state}, ${colorScheme}`).toEqual([]);
    }
  }
  await page.goto('/');

  await convert(page, '12.5');
  await expect(result(page)).toContainText('miles');
  await expect(rows(page).first()).toBeVisible();
  await expectAccessible('result');

  await convert(page, '1.234');
  await expect(alert(page)).toBeVisible();
  await expectAccessible('error');
});

test.describe('at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('fits a narrow phone', async ({ page, request }) => {
    const texts = await store(request, Array<string>(10).fill('999999.99'));

    await page.goto('/');

    await expect(rows(page)).toContainText(texts);
    await expectNoSidewaysScroll(page);
  });

  test('fits a narrow phone with a result and an error', async ({ page }) => {
    await page.goto('/');

    await convert(page, '999999.99');
    await expect(result(page)).toHaveText('999999.99 km = 621370.99 miles');
    await expectNoSidewaysScroll(page);

    await convert(page, '1.234');
    await expect(alert(page)).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
