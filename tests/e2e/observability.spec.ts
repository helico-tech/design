import type { Locator, Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const grid = (page: Page): Locator => page.getByRole('grid', { name: 'Lines of the log' });
/** The line below the log. */
const foot = (page: Page): Locator => page.getByRole('group', { name: 'About these lines' });
const numberIn = (text: string): number => Number(/[\d,]+/.exec(text)![0].replaceAll(',', ''));
const found = async (page: Page): Promise<number> => numberIn(await foot(page).innerText());
/** What stands beside a value in the list at the side. */
const countOf = async (page: Page, name: string): Promise<number> => {
  const item = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name, exact: true }) });
  return numberIn((await item.innerText()).replace(name, ''));
};
/** The sum of all bars, read from the same numbers as a table. */
async function inBars(page: Page): Promise<number> {
  const bars = page.getByRole('group', { name: 'Lines a minute' });
  await bars.getByRole('button', { name: 'View as table' }).click();
  const sumOf = (): Promise<number> =>
    bars
      .getByRole('table')
      .getByRole('cell')
      .evaluateAll((cells) =>
        cells.reduce((all, { textContent }) => all + (Number(textContent.replaceAll(',', '')) || 0), 0),
      );
  // Three hours have two pages.
  const first = await sumOf();
  await bars.getByRole('button', { name: /2$/ }).click();
  const sum = first + (await sumOf());
  await bars.getByRole('button', { name: 'View as chart' }).click();
  return sum;
}

test('review: Back restores the stopped picture from the address', async ({ page }) => {
  await open(page, '/observability', { design: designs[0]!, live: 'off', service: 'ticket-api' });
  const live = page.getByRole('button', { name: 'Live', exact: true });
  await expect(live).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Read its log' }).click();
  await expect(grid(page)).toBeVisible();
  await live.click();
  await expect(live).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(page).toHaveURL(/live=off/);
  await expect(live).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText(/^Stopped at /)).toBeVisible();
});

for (const design of designs) {
  test.describe(design, () => {
    test('see what is wrong, and find the cause in the log', async ({ page }) => {
      await open(page, '/observability', { design });
      await expect(page.getByText('The ticket API is slow since release 4.12')).toBeVisible();
      await expect(page.getByRole('application')).toHaveCount(24);
      // The blocks say it in words too, and one of them opens the details.
      const blocks = page.getByRole('group', { name: 'All services', exact: true });
      await expect(blocks.getByRole('button', { name: /^Tides, Down, since 01:52$/ })).toBeVisible();
      await blocks.getByRole('button', { name: /^Ticket API, Slow, answers in/ }).click();
      const service = page.getByRole('complementary', { name: 'Details of Ticket API' });
      await expect(service.getByText(/^Slow since release 4\.12 at 02:14/)).toBeVisible();
      await expect(service.getByRole('img', { name: /^Slowest answers: 1,\d{3} ms/ })).toBeVisible();
      await service.getByRole('button', { name: 'Read its log' }).click();

      // Only its own lines, and then those of the moment of the release.
      await expect(page.getByRole('button', { name: 'Logs' })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('checkbox', { name: 'Ticket API' })).toBeChecked();
      await page.locator('body').press('/');
      await page.keyboard.type('dropped the index');
      await expect(foot(page)).toContainText('1 line');
      await grid(page)
        .getByText(/^Dropped the index/)
        .click();
      const line = page.getByRole('complementary', { name: 'Details of the line' });
      await expect(line.getByText('27 December at 02:14:00')).toBeVisible();

      // A link has all of it.
      await page.reload();
      await expect(line.getByText(/^Dropped the index seats_by_crossing/)).toBeVisible();
      await expect(foot(page)).toContainText('1 line');
    });

    test('the list at the side, the bars and the table say the same number', async ({ page }) => {
      await open(page, '/observability', { design, tab: 'logs', live: 'off' });
      expect(await found(page)).toBeGreaterThan(100_000);
      await page.getByRole('checkbox', { name: 'Error', exact: true }).click();
      await page.getByRole('checkbox', { name: 'Payments', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Remove Service' })).toBeVisible();
      const count = await found(page);
      expect(count).toBeGreaterThan(50);
      expect(await countOf(page, 'Error')).toBe(count);
      expect(await countOf(page, 'Payments')).toBe(count);
      expect(await inBars(page)).toBe(count);
      await expect(grid(page)).toHaveAttribute('aria-rowcount', String(count + 1));

      // With the keys: the last three minutes of the bars.
      const bars = page.getByRole('application', { name: 'Lines a minute' });
      await bars.focus();
      await page.keyboard.press('End');
      await page.keyboard.press('Shift+ArrowLeft');
      await page.keyboard.press('Shift+ArrowLeft');
      await page.keyboard.press('Enter');
      await expect.poll(() => found(page)).toBeLessThan(count);
      const part = await found(page);
      expect(part).toBeGreaterThan(0);
      expect(await countOf(page, 'Error')).toBe(part);
      // The bars stay whole, or nobody could choose another part.
      expect(await inBars(page)).toBe(count);
      await page.goBack();
      await expect.poll(() => found(page)).toBe(count);
      await page.getByRole('button', { name: 'Clear filters' }).click();
      await expect.poll(() => found(page)).toBeGreaterThan(100_000);
    });

    test('new lines come by themselves, and nothing moves while people read', async ({ page }) => {
      await open(page, '/observability', { design, tab: 'logs' });
      const first = grid(page).getByRole('rowheader').first();
      const before = await first.textContent();
      await expect(first).not.toHaveText(before!, { timeout: 5000 });
      await first.click();
      const line = page.getByRole('complementary', { name: 'Details of the line' });
      await expect(line.getByRole('button', { name: 'Only this request' })).toBeVisible();
      const read = await first.textContent();
      const more = foot(page).getByRole('button', { name: /^Show [\d,]+ new lines?$/ });
      await expect(more).toBeVisible({ timeout: 5000 });
      await expect(first).toHaveText(read!);
      await more.click();
      await expect(first).not.toHaveText(read!);
    });
  });
}

test.describe('the night', () => {
  const [design] = designs as [string];

  test('Live stops the picture and not the numbers', async ({ page }) => {
    await open(page, '/observability', { design, span: '1m' });
    const live = page.getByRole('button', { name: 'Live', exact: true });
    await expect(live).toHaveAttribute('aria-pressed', 'true');
    const plot = page.getByRole('application', { name: 'Ticket API, slowest answers' });
    const picture = (): Promise<string> =>
      plot.evaluate((one) => [...one.querySelectorAll('path')].map((path) => path.getAttribute('d')).join('|'));
    const one = await picture();
    await expect.poll(picture).not.toBe(one);
    await live.click();
    await expect(page.getByText(/^Stopped at 02:2\d:\d\d$/)).toBeVisible();
    const held = await picture();
    await page.waitForTimeout(1500);
    expect(await picture()).toBe(held);
    await live.click();
    await expect.poll(picture).not.toBe(held);
    await expect(page.getByText(/^Stopped at/)).toHaveCount(0);
  });

  test('on a calm night nothing asks for attention', async ({ page }) => {
    await open(page, '/observability', { design, night: 'calm' });
    await expect(page.getByText('40 Well')).toBeVisible();
    await expect(page.getByText('Need attention')).toHaveCount(0);
    await expect(page.getByRole('main').getByText(/^(?:Slow|Down)$/)).toHaveCount(0);
    const loud = page.getByRole('main').locator('[data-tone="danger"]:visible, [data-tone="warning"]:visible');
    await expect(loud).toHaveCount(0);
  });

  test('one request goes through several services, and each step of it is a line', async ({ page }) => {
    await open(page, '/observability', { design, tab: 'logs', live: 'off', q: 'was not paid' });
    await grid(page).getByRole('rowheader').nth(3).click();
    const line = page.getByRole('complementary', { name: 'Details of the line' });
    await expect(line.getByText('Where it went wrong')).toBeVisible();
    await line.getByRole('button', { name: 'Only this request' }).click();
    await expect(foot(page)).toContainText('3 lines');
    const services = grid(page).getByRole('gridcell', { name: /^(?:Payments|Ticket API|Ticket database)$/ });
    expect((await services.allTextContents()).toSorted()).toEqual(['Payments', 'Ticket API', 'Ticket database']);
  });

  test('a message of 40 kB is short in the list and whole in the details', async ({ page }) => {
    await open(page, '/observability', { design, tab: 'logs', live: 'off', q: 'too large' });
    const cell = grid(page).getByText(/^Message is too large/);
    expect((await cell.textContent())!.length).toBeLessThan(500);
    await cell.click();
    const whole = page.getByRole('complementary', { name: 'Details of the line' }).getByText(/^Message is too large/);
    expect((await whole.textContent())!.length).toBeGreaterThan(35_000);
  });

  test('the log does not answer, and then it does', async ({ page }) => {
    await open(page, '/observability', { design, tab: 'logs', state: 'failed' });
    await expect(page.getByText('The log does not answer')).toBeVisible();
    await expect(foot(page)).toContainText('Not available');
    await page.getByRole('main').getByRole('button', { name: /again/i }).click();
    await expect.poll(() => foot(page).innerText()).toMatch(/^10\d,\d{3} lines/);
  });

  test('on a phone the lines come first, and the filters are one press away', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/observability', { design, tab: 'logs', live: 'off' });
    await expect(grid(page)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Error', exact: true })).toBeHidden();
    await page
      .getByRole('button', { name: /back|filters/i })
      .first()
      .click();
    await page.getByRole('checkbox', { name: 'Error', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: 'Error', exact: true })).toBeChecked();
  });
});
