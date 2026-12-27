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

    test('compare the crossings of the day, and open one', async ({ page }) => {
      await open(page, '/departures', { design });
      const table = page.getByRole('table', { name: 'Crossings today' });
      await expect(table.getByRole('rowheader')).toHaveCount(8);
      await expect(table.getByRole('row', { name: /17:40/ })).toContainText(/512 of 640.*35 min late/);

      await table.getByText('Boarding').click();
      await expect(page.getByRole('heading', { level: 1, name: '16:15 Oosterbaai' })).toBeVisible();
      const details = page.getByRole('complementary', { name: 'Crossing details' });
      await expect(details.getByRole('meter', { name: 'Passengers' })).toHaveAttribute(
        'aria-valuetext',
        '288 of 320, Almost full',
      );
      await expect(details.getByText('Tij has no car deck.')).toBeVisible();

      // One that has left can be read and not changed.
      await table.getByRole('button', { name: '07:20' }).press('Enter');
      await expect(page.getByText('Departed crossings cannot be changed.')).toBeVisible();
      await expect(page.getByRole('main').getByRole('combobox', { name: 'Berth' })).toBeDisabled();

      await page.getByRole('searchbox', { name: 'Search crossings' }).fill('krakvik');
      await expect(table.getByRole('rowheader')).toHaveText(/^19:05\s+Cancelled$/);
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

      // It was a mistake.
      const message = page.getByRole('region', { name: 'Messages' }).getByText('23:55 Sundholm is cancelled');
      await expect(message).toBeVisible();
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect(page.getByText('Cancelled crossings cannot be changed.')).toBeHidden();
      await expect(message).toBeHidden();
    });

    test('do it with the palette, or with the menu of a row', async ({ page }) => {
      await open(page, '/departures', { design });
      await page.keyboard.press('ControlOrMeta+k');
      const palette = page.getByRole('dialog');
      await expect(palette.getByRole('combobox')).toBeFocused();
      await page.keyboard.type('open 20:30');
      await expect(palette.getByRole('option')).toHaveCount(1);
      await page.keyboard.press('Enter');
      await expect(palette).toBeHidden();
      await expect(page.getByRole('heading', { level: 1, name: '20:30 Lisse aan Zee' })).toBeVisible();

      const table = page.getByRole('table', { name: 'Crossings today' });
      await table.getByText('Boarding').click({ button: 'right' });
      await page.getByRole('menuitem', { name: 'Cancel crossing' }).click();
      // The question is about the row with the menu, and not about the one that is open.
      const question = page.getByRole('alertdialog', { name: 'Cancel the 16:15 to Oosterbaai?' });
      await question.getByRole('button', { name: 'Cancel crossing' }).click();
      await expect(table.getByRole('row', { name: /16:15/ })).toContainText('Cancelled');
      await expect(page.getByRole('heading', { level: 1, name: '20:30 Lisse aan Zee' })).toBeVisible();
      await table.getByRole('row', { name: /16:15/ }).getByText('Oosterbaai').click({ button: 'right' });
      await expect(page.getByRole('menuitem', { name: 'Cancel crossing' })).toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press('Escape');

      // Another page takes the messages of this one away.
      await expect(page.getByText('16:15 Oosterbaai is cancelled')).toBeVisible();
      await page.keyboard.press('ControlOrMeta+k');
      await expect(palette.getByRole('combobox')).toBeFocused();
      await page.keyboard.type('fleet');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { level: 1, name: 'Fleet' })).toBeVisible();
      await expect(page.getByText('16:15 Oosterbaai is cancelled')).toBeHidden();
    });

    test('the name of a ship shows what it is doing, and leads to the fleet', async ({ page }) => {
      await open(page, '/departures', { design });
      const link = page.getByRole('complementary', { name: 'Crossing details' }).getByRole('link');
      const name = (await link.textContent())!;
      await link.hover();
      await expect(page.locator('[data-slot="hover-card"]')).toContainText(name);
      await link.click();
      await expect(page).toHaveURL(/\/fleet\?.*ship=/);
      await expect(page.getByRole('complementary', { name: `Details of ${name}` })).toBeVisible();
    });

    test('two extra crossings at the same time to the same place are two crossings', async ({ page }) => {
      await open(page, '/departures', { design });
      const dialog = page.getByRole('dialog', { name: 'Add crossing' });
      /* oxlint-disable no-await-in-loop -- The second one comes after the first. */
      for (const count of [9, 10]) {
        await page.getByRole('button', { name: 'Add crossing' }).click();
        await dialog.getByRole('textbox', { name: 'Departure' }).fill('21:45');
        await dialog.getByRole('textbox', { name: 'Departure' }).press('Enter');
        await expect(dialog).toBeHidden();
        await expect(page.getByRole('table', { name: 'Crossings today' }).getByRole('rowheader')).toHaveCount(count);
      }
      /* oxlint-enable no-await-in-loop */
      const table = page.getByRole('table', { name: 'Crossings today' });
      await table.getByRole('button', { name: 'Destination' }).click();
      await expect(table.getByRole('rowheader', { name: '21:45' })).toHaveCount(2);
      await expect(table.getByRole('rowheader')).toHaveCount(10);
      await expect(table.locator('[aria-current="true"]')).toHaveCount(1);
    });

    test('the focus goes on when the message is gone', async ({ page }) => {
      await open(page, '/departures', { design });
      await page.getByRole('button', { name: 'Dismiss' }).press('Enter');
      await expect(page.getByRole('button', { name: 'Dismiss' })).toHaveCount(0);
      await expect(page.locator(':focus')).toHaveText('Time');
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

    for (const width of [1280, 390]) {
      test(`read the log with the newest message first, ${width} px wide`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        await open(page, '/departures', { design });
        const main = page.getByRole('main');
        await page.getByRole('button', { name: 'Log', exact: true }).click();
        await expect(main.getByText('Fuel for two crossings taken on board.')).toBeVisible();

        // In the bar, or in the menu of the bar when there is no room.
        const options = page.getByRole('toolbar', { name: 'View options' });
        const choose = async (name: string): Promise<void> => {
          const button = options.getByRole('button', { name });
          if (await button.isVisible()) {
            await button.click();
            return;
          }
          await options.getByRole('button', { name: 'More actions' }).click();
          await page.getByRole('menu').getByText(name).click();
        };
        await choose('Newest first');
        await choose('Only messages');
        await expect(main.getByText('Fuel for two crossings taken on board.')).toBeHidden();
        const [last, first] = await Promise.all(
          ['Free coffee on deck 5.', 'Moved from berth 3 to berth 4.'].map((text) =>
            main.getByText(text).boundingBox(),
          ),
        );
        expect(last?.y).toBeLessThan(first?.y ?? 0);

        // The view is in the address, and nothing makes the page wider than the screen.
        await page.reload();
        await expect(main.getByText('Fuel for two crossings taken on board.')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      });
    }

    test('a cancelled crossing says so in the sidebar', async ({ page }) => {
      await open(page, '/departures', { design });
      const sidebar = page.getByRole('navigation', { name: 'Crossings' });
      await expect(sidebar.getByRole('button', { name: '19:05 Kråkvik Cancelled' })).toBeVisible();
      await expect(sidebar.getByRole('button', { name: '17:40 Sundholm +35' })).toBeVisible();
    });

    test('works on a phone', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, '/departures', { design });
      const title = page.getByRole('heading', { level: 1 });
      expect(await title.evaluate((one) => one.scrollWidth - one.clientWidth), 'the title is cut').toBeLessThanOrEqual(
        0,
      );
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
