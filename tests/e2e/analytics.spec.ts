import type { Locator, Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const chart = (page: Page, name: RegExp | string): Locator => page.getByRole('application', { name });
const stat = (page: Page, name: string): Locator =>
  page.getByRole('group', { name: 'The period in five numbers' }).getByRole('group', { name, exact: true });
const rows = (page: Page): Locator =>
  page.getByRole('table', { name: 'Late and cancelled crossings' }).getByRole('rowheader');
const asked = (page: Page): Record<string, string> => {
  const own = new Set(['range', 'from', 'to', 'filter', 'show', 'sort', 'page']);
  return Object.fromEntries([...new URL(page.url()).searchParams].filter(([name]) => own.has(name)));
};

test('review: an office-only filter explains why there is no funnel', async ({ page }) => {
  await open(page, '/analytics', { design: designs[0]!, filter: 'channel.is.office' });
  const panel = page.getByRole('region', { name: 'From looking to paying' });
  await expect(panel.getByText('Ticket offices and travel agents do not tell us who only looked.')).toBeVisible();
});

for (const design of designs) {
  test.describe(design, () => {
    test('with the keys: choose three days in a chart, all panels have them, and Back brings the 90 days', async ({
      page,
    }) => {
      await open(page, '/analytics', { design });
      await expect(page.getByText('28 Sept to 26 Dec, 14 of 14 routes')).toBeVisible();
      const all = await stat(page, 'Ticket sales').textContent();
      await chart(page, 'Ticket sales per day').focus();
      await page.keyboard.press('Home');
      // The line is at the same day in the others, also in one that is far below.
      const lines = page.locator('[data-slot="chart-crosshair"]');
      const shown = (found: Element[]): number =>
        found.filter((one) => one.checkVisibility({ visibilityProperty: true })).length;
      await expect.poll(() => lines.evaluateAll(shown)).toBeGreaterThanOrEqual(8);
      await page.keyboard.press('Shift+ArrowRight');
      await page.keyboard.press('Shift+ArrowRight');
      await page.keyboard.press('Enter');

      await expect(page.getByText('28 Sept to 30 Sept, 14 of 14 routes')).toBeVisible();
      expect(asked(page)).toEqual({ from: '2026-09-28T00', to: '2026-10-01T00' });
      await expect(stat(page, 'Ticket sales')).not.toHaveText(all!);
      // Three days are shown by the hour, and the keyboard is still in the chart.
      await expect(chart(page, 'Ticket sales per hour')).toBeFocused();
      await expect(chart(page, 'Crossings per hour')).toBeVisible();
      await expect(chart(page, 'Where tickets were bought, per hour')).toBeVisible();
      await expect(rows(page).first()).toContainText('Sept');

      await page.goBack();
      await expect(page.getByText('28 Sept to 26 Dec, 14 of 14 routes')).toBeVisible();
      await expect(stat(page, 'Ticket sales')).toHaveText(all!);
      expect(asked(page)).toEqual({});
    });

    test('find out which route the new way of boarding hurt, and send a link', async ({ page }) => {
      await open(page, '/analytics', { design });
      await page.getByRole('button', { name: 'The new way of boarding' }).click();
      // The number that matters for this question is the large chart now.
      await stat(page, 'Left on time').getByRole('button', { name: 'Left on time', exact: true }).click();
      await expect(page.getByRole('heading', { name: /^Crossings that left on time per / })).toBeVisible();
      await page.getByRole('button', { name: 'Only Norvik' }).click();
      await expect(page.getByText(/, 1 of 14 routes$/)).toBeVisible();
      await expect(page.getByRole('region', { name: 'Norvik on time' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Skarholm on time' })).toHaveCount(0);
      const late = await stat(page, 'Left on time').textContent();
      const first = await rows(page).first().textContent();

      await page.reload();
      await expect(stat(page, 'Left on time')).toHaveText(late!);
      await expect(rows(page).first()).toHaveText(first!);
      await expect(page.getByRole('heading', { name: /^Crossings that left on time per / })).toBeVisible();
    });

    test('put a panel somewhere else, and it is still there the next time', async ({ page }) => {
      await open(page, '/analytics', { design });
      const panel = page.getByRole('region', { name: 'Hvidsand on time' });
      const left = async (): Promise<number> => (await panel.boundingBox())!.x;
      const before = await left();
      const move = page.getByRole('button', { name: 'Move Hvidsand on time' });
      // Without it nobody moves a panel by mistake.
      await expect(move).toHaveCount(0);
      await page.getByRole('button', { name: 'Arrange' }).click();
      await move.press('Enter');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      // Three of the twelve columns.
      await expect.poll(left).toBeGreaterThan(before + 150);
      const after = await left();
      await page.reload();
      await expect.poll(left).toBe(after);
      await expect(move).toHaveCount(0);
    });

    test('one panel fails and the others go on, and a slow answer keeps the old picture', async ({ page }) => {
      await open(page, '/analytics', { design, state: 'failed' });
      const retry = page.getByRole('main').getByRole('button', { name: /again/i });
      await expect(retry).toHaveCount(1);
      await expect(chart(page, 'Ticket sales per day')).toBeVisible();
      await retry.click();
      await expect(retry).toHaveCount(0);

      await open(page, '/analytics', { design, state: 'slow' });
      const sales = chart(page, 'Ticket sales per day');
      await expect(sales).toBeVisible();
      const height = await sales.evaluate((plot) => plot.clientHeight);
      await page.getByRole('button', { name: 'Only Norvik' }).click();
      // It says that it is busy, and what people read does not go away.
      await expect(page.getByRole('main').locator('[aria-busy="true"]').first()).toBeAttached();
      await expect(sales).toBeVisible();
      expect(await sales.evaluate((plot) => plot.clientHeight)).toBe(height);
      await expect(page.getByText(/, 1 of 14 routes$/)).toBeVisible();
      await expect(page.getByRole('main').locator('[aria-busy="true"]')).toHaveCount(0);
    });
  });
}

test.describe('the numbers', () => {
  const [design] = designs as [string];

  test('nothing to compare with is no change, and nothing sold is 0', async ({ page }) => {
    await open(page, '/analytics', { design, filter: 'route.is.hvidsand', range: '90d' });
    await expect(stat(page, 'Ticket sales')).toContainText('€');
    await expect(stat(page, 'Ticket sales')).not.toContainText('earlier');

    await open(page, '/analytics', {
      design,
      filter: 'route.is.krakvik',
      from: '2026-12-25T18',
      to: '2026-12-26T16',
    });
    await expect(stat(page, 'Ticket sales')).toContainText('€0');
    await expect(chart(page, 'Ticket sales per hour')).toBeVisible();
    // No ship sailed, so there is no delay either: that is not the same as 0 minutes.
    await expect(stat(page, 'Average delay')).toContainText('No value');
  });

  test('what does not exist in a link is left out', async ({ page }) => {
    await open(page, '/analytics', { design, filter: 'route.is.nowhere', from: 'yesterday', range: '9y', show: 'x' });
    await expect(page.getByText('28 Sept to 26 Dec, 14 of 14 routes')).toBeVisible();
    await expect(chart(page, 'Ticket sales per day')).toBeVisible();
  });

  for (const one of designs)
    test(`at 1920 by 1080 at least eight panels are on the screen in ${one}, and only a part of the app scrolls`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await open(page, '/analytics', { design: one });
      // With their name and something of what is in them.
      const seen = await page
        .locator('[data-slot="panel"]')
        .evaluateAll((panels) => panels.filter((panel) => panel.getBoundingClientRect().top < innerHeight - 80).length);
      expect(seen).toBeGreaterThanOrEqual(8);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(1080);
    });

  test('on a phone all panels are below each other', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/analytics', { design });
    const lefts = await page
      .locator('[data-slot="panel"]')
      .evaluateAll((panels) => panels.map((panel) => Math.round(panel.getBoundingClientRect().left)));
    expect(lefts.length).toBeGreaterThan(10);
    expect(new Set(lefts).size).toBe(1);
  });
});
