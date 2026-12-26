import { designs, expect, open, test } from './showcase';

/** One piece of real work on the example page, with the same steps in every design. */
for (const design of designs) {
  test.describe(design, () => {
    test('change a crossing', async ({ page }) => {
      await open(page, '/departures', { design });
      const main = page.getByRole('main');
      await main.getByRole('combobox', { name: 'Berth' }).click();
      const options = page.getByRole('option');
      await options
        .filter({ hasNot: page.locator('[data-selected]') })
        .last()
        .click();
      await main.getByRole('textbox', { name: 'Minutes late' }).fill('x');
      await expect(main.getByText('Enter a whole number of minutes')).toBeVisible();
      await expect(main.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-disabled', 'true');
      await main.getByRole('textbox', { name: 'Minutes late' }).fill('20');
      await main.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText(/^20 minutes late, berth/)).toBeVisible();
    });

    test('add a crossing, find it, and cancel it', async ({ page }) => {
      await open(page, '/departures', { design });
      await page.getByRole('button', { name: 'Add crossing' }).click();
      const dialog = page.getByRole('dialog', { name: 'Add crossing' });
      await dialog.getByRole('button', { name: 'Add crossing' }).click();
      await expect(dialog.getByText('Enter a time such as 21:45.')).toBeVisible();
      await dialog.getByRole('textbox', { name: 'Departure' }).fill('23:55');
      await dialog.getByRole('textbox', { name: 'Departure' }).press('Enter');
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('heading', { level: 1, name: '23:55 Sundholm' })).toBeVisible();

      await page.getByRole('searchbox', { name: 'Search crossings' }).fill('23:55');
      const sidebar = page.getByRole('navigation', { name: 'Crossings' });
      await expect(sidebar.getByRole('list', { name: 'Found 1' }).getByRole('button')).toHaveCount(1);

      await page.getByRole('button', { name: 'Cancel crossing' }).click();
      const question = page.getByRole('alertdialog', { name: 'Cancel the 23:55 to Sundholm?' });
      await expect(question.getByRole('button', { name: 'Keep it' })).toBeFocused();
      await question.getByRole('button', { name: 'Cancel crossing' }).click();
      await expect(question).toBeHidden();
      await expect(page.getByText('Cancelled crossings cannot be changed.')).toBeVisible();
    });

    test('the address keeps the open crossing and the closed sidebar', async ({ page }) => {
      await open(page, '/departures', { design });
      const sidebar = page.getByRole('navigation', { name: 'Crossings' });
      const crossing = sidebar.locator('[data-slot="sidebar-item"]:not([data-selected])').first();
      const name = (await crossing.locator('[data-slot="sidebar-item-label"]').textContent()) ?? '';
      await crossing.click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await page.getByRole('button', { name: 'Hide sidebar' }).click();
      await page.reload();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Show sidebar' })).toBeVisible();
    });

    test('works on a phone', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, '/departures', { design });
      await page.getByRole('button', { name: 'Show sidebar' }).click();
      const drawer = page.getByRole('dialog', { name: 'Veldhaven Ferries' });
      const crossing = drawer.locator('[data-slot="sidebar-item"]:not([data-selected])').first();
      const name = (await crossing.locator('[data-slot="sidebar-item-label"]').textContent()) ?? '';
      await crossing.click();
      await expect(drawer).toBeHidden();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await page.getByRole('button', { name: 'Show details' }).click();
      await expect(page.getByRole('dialog', { name: 'Crossing details' })).toBeVisible();
    });
  });
}
