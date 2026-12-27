import type { Locator, Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const table = (page: Page): Locator => page.getByRole('table', { name: 'Ships' });
/** The names of the ships that show, from top to bottom. */
const names = (page: Page): Promise<string[]> =>
  table(page)
    .getByRole('rowheader')
    .evaluateAll((cells) => cells.map((cell) => cell.textContent));

for (const design of designs) {
  test.describe(design, () => {
    test('find the late ship that costs the most, and see why it is late', async ({ page }) => {
      await open(page, '/fleet', { design });
      await expect(page.getByText('84 ships, Saturday 26 December')).toBeVisible();
      const groups = page.getByRole('navigation', { name: 'Ships' });
      await groups.getByRole('button', { name: /^Late/ }).click();
      await expect(page.getByText('5 of 84 ships')).toBeVisible();
      expect(await names(page)).toEqual(['Bruinvis', 'Eider', 'Kokmeeuw', 'Noorderlicht', 'Westenwind']);

      // The latest first: people press the name of the column.
      await table(page).getByRole('button', { name: 'Status' }).click();
      expect(await names(page)).toEqual(['Kokmeeuw', 'Noorderlicht', 'Bruinvis', 'Westenwind', 'Eider']);

      // With the keyboard, and with a click beside the name.
      const details = page.getByRole('complementary', { name: 'Kokmeeuw' });
      await table(page).getByRole('button', { name: 'Kokmeeuw' }).press('Enter');
      await expect(details.getByText('Went back for a passenger who was ill. She is well again.')).toBeVisible();
      await expect(details.getByRole('meter', { name: 'Fuel' })).toBeVisible();
      await table(page).getByText('35 min late').click();
      await expect(page.getByRole('complementary', { name: 'Noorderlicht' })).toBeVisible();

      // All of it is in the address.
      await page.reload();
      await expect(page.getByRole('complementary', { name: 'Noorderlicht' })).toBeVisible();
      expect(await names(page)).toEqual(['Kokmeeuw', 'Noorderlicht', 'Bruinvis', 'Westenwind', 'Eider']);
      await expect(table(page).getByRole('columnheader', { name: 'Status' })).toHaveAttribute('aria-sort', 'ascending');
      // It closes with a key, and is only there when a ship is open.
      await page.getByRole('tab', { name: /^Now/ }).press('Escape');
      await expect(page.getByRole('complementary', { name: 'Noorderlicht' })).toHaveCount(0);
      expect([...new URL(page.url()).searchParams.keys()]).not.toContain('ship');
      await table(page).getByRole('button', { name: 'Noorderlicht' }).click();

      await page.getByRole('link', { name: 'Crossings of today' }).click();
      await expect(page.getByRole('heading', { level: 1, name: '17:40 Sundholm' })).toBeVisible();
      await expect(page.getByRole('table', { name: 'Crossings today' }).getByRole('rowheader')).toHaveText('17:40');
      expect([...new URL(page.url()).searchParams.keys()]).not.toContain('status');
    });

    test('search, take filters away, and the sums follow', async ({ page }) => {
      await open(page, '/fleet', { design, filter: 'home.is.Sundholm' });
      const foot = table(page).getByRole('rowgroup').last();
      const [all] = await foot.getByRole('cell').allTextContents();
      expect(all).toMatch(/^\d+ ships$/);
      await page.locator('body').press('/');
      await page.keyboard.type('eide');
      expect(await names(page)).toEqual([]);
      await expect(page.getByText('No ship fits all of this')).toBeVisible();
      await page.getByRole('button', { name: 'Remove Home port' }).click();
      expect(await names(page)).toEqual(['Eider']);
      await expect(foot).toContainText('1 ship');
      await page.getByRole('searchbox', { name: 'Search ships' }).fill('');
      await expect(page.getByText('84 ships, Saturday 26 December')).toBeVisible();
    });

    test('filter by what a ship needs, and give somebody the link', async ({ page }) => {
      await open(page, '/fleet', { design });
      await page.getByRole('button', { name: 'Filter', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Inspection' }).click();
      await page.keyboard.type('over');
      await page.getByRole('option', { name: 'Overdue' }).click();
      // The first Escape is for the list of values.
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Apply' }).click();
      await expect(page.getByText(/^\d+ of 84 ships$/)).toBeVisible();
      const overdue = await names(page);
      expect(overdue.length).toBeGreaterThan(0);
      expect(overdue.length).toBeLessThan(84);
      await page.reload();
      await expect.poll(() => names(page)).toEqual(overdue);
    });

    test('the harbour office does not answer, and then it does', async ({ page }) => {
      await open(page, '/fleet', { design, state: 'failed' });
      await expect(page.getByRole('alert')).toContainText('The ships do not answer');
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(table(page)).toHaveAttribute('aria-busy', 'true');
      await expect(table(page).getByRole('rowheader')).toHaveCount(84);
      await expect(table(page)).not.toHaveAttribute('aria-busy');
    });

    test('the focus goes on when a button takes itself away', async ({ page }) => {
      const focused = page.locator(':focus');
      const press = async (name: string): Promise<void> => {
        await page.getByRole('main').getByRole('button', { name, exact: true }).press('Enter');
        await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
      };
      // One of two filters goes, and the keys go on at the other one. After the last one they are at the button for a new one.
      await open(page, '/fleet', { design, filter: 'inspection.is.overdue~home.is.Sundholm' });
      await press('Remove Inspection');
      await expect(page.getByRole('group', { name: 'Home port' }).locator(':focus')).toHaveCount(1);
      await press('Clear filters');
      await expect(focused).toHaveText('Filter');
      await open(page, '/fleet', { design, state: 'failed' });
      await press('Try again');
      await expect(focused).toHaveText('Ship');
      await open(page, '/fleet', { design, q: 'zzzz' });
      await press('Show all ships');
      // The table was there already, so the first ship is what comes in the place of the message.
      await expect(focused).toHaveText('Aalscholver');
    });

    test('read about the crew of a ship that the palette finds', async ({ page }) => {
      await open(page, '/fleet', { design });
      await page.keyboard.press('ControlOrMeta+k');
      await page.keyboard.type('eider');
      await page.keyboard.press('Enter');
      const details = page.getByRole('complementary', { name: 'Eider' });
      await expect(details.getByRole('meter', { name: 'Fuel' })).toBeVisible();
      await details.getByRole('tab', { name: /^Now/ }).focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await expect(details.getByRole('tabpanel', { name: /^Crew/ }).getByText('Captain')).toBeVisible();
      await expect(details.getByRole('meter', { name: 'Fuel' })).toBeHidden();
      await expect(details.getByRole('tabpanel')).toHaveCount(1);

      // A command can ask a second question.
      await page.keyboard.press('ControlOrMeta+k');
      await page.keyboard.type('show only');
      await page.keyboard.press('Enter');
      await page.getByRole('option', { name: 'Late' }).click();
      await expect(table(page).getByRole('rowheader')).toHaveCount(5);
    });

    for (const width of [320, 390]) {
      test(`works on a phone of ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        await open(page, '/fleet', { design });
        await page.getByRole('button', { name: 'Show sidebar' }).click();
        const drawer = page.getByRole('dialog', { name: 'Veldhaven Ferries' });
        await drawer.getByRole('button', { name: /^Needs help/ }).click();
        await expect(drawer).toBeHidden();
        await table(page).getByRole('button', { name: 'Status' }).click();
        expect((await names(page)).slice(0, 3)).toEqual(['Deining', 'Voorspoed', 'Nachtwacht']);
        const cut = await page.evaluate(() => {
          const box = document.querySelector('[data-slot="table"]')!;
          return {
            page: document.documentElement.scrollWidth - innerWidth,
            table: box.scrollWidth - box.clientWidth,
            words: [...box.querySelectorAll('[data-slot="table-cell"]')]
              .filter((cell) => cell.scrollWidth > cell.clientWidth + 1)
              .map((cell) => cell.textContent),
          };
        });
        expect(cut).toEqual({ page: 0, table: 0, words: [] });

        // The details lie over the page, and open again for the same ship.
        const details = page.getByRole('dialog', { name: 'Deining' });
        const openAndClose = async (): Promise<void> => {
          await table(page).getByRole('button', { name: 'Deining' }).click();
          await expect(details.getByText('The port engine stopped.')).toBeVisible();
          await details.getByRole('button', { name: 'Close' }).click();
          await expect(details).toBeHidden();
        };
        await openAndClose();
        await openAndClose();
      });
    }
  });
}
