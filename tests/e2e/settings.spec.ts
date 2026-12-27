import { designs, expect, open, test } from './showcase';

for (const design of designs) {
  test.describe(design, () => {
    test('a setting applies at once, and says so when it is not saved', async ({ page }) => {
      await open(page, '/settings', { design });
      const sidebar = page.getByRole('navigation', { name: 'Settings' });
      await sidebar.getByRole('button', { name: 'Notifications' }).click();
      await expect(page).toHaveURL(/panel=notifications/);
      await page.getByRole('switch', { name: 'Storm warnings' }).click();
      await expect(page.getByText('Saving…')).toBeVisible();
      await expect(page.getByText('1 change is not saved')).toBeVisible();
      await expect(sidebar.getByRole('button', { name: 'Notifications Failed' })).toBeVisible();
      await page.getByRole('button', { name: 'Try again' }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByText('All changes are saved')).toBeVisible();
      await expect(page.getByRole('switch', { name: 'Storm warnings' })).toBeChecked();
      // The button is gone, and the keyboard goes on at the setting.
      await expect(page.getByRole('switch', { name: 'Storm warnings' })).toBeFocused();
      // A setting that nobody here may change says why.
      const locked = page.getByRole('switch', { name: 'Safety messages' });
      await expect(locked).toBeDisabled();
      await expect(locked).toHaveAccessibleDescription(/^Always on/);

      await sidebar.getByRole('button', { name: 'Appearance' }).click();
      await page.getByRole('radio', { name: 'Dark' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
    });

    test('find a harbour in a long list, and read what a word means', async ({ page }) => {
      await open(page, '/settings', { design });
      const port = page.getByRole('combobox', { name: 'Home port' });
      await expect(port).toHaveValue('Veldhaven');
      await port.fill('krak');
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.getByRole('option', { name: 'Kråkvik' }).click();
      await expect(port).toHaveValue('Kråkvik');
      await expect(page.getByText('Some changes are not saved')).toBeVisible();

      await page.getByRole('navigation', { name: 'Settings' }).getByRole('button', { name: 'Crossings' }).click();
      await page.getByRole('button', { name: /Warn the captain/ }).click();
      await expect(page.getByText('The mean of the highest third of all waves.')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByText('The mean of the highest third of all waves.')).toBeHidden();
    });

    test('put the harbours in another order with the keyboard, and it stays', async ({ page }) => {
      await open(page, '/settings', { design, panel: 'crossings' });
      const harbours = page.getByRole('list', { name: 'Order of the harbours' });
      const first = harbours.getByRole('listitem').first();
      await expect(first).toContainText('Veldhaven');
      await page.getByRole('button', { name: 'Move Kråkvik' }).focus();
      await page.keyboard.press('Alt+ArrowUp');
      await page.keyboard.press('Alt+ArrowUp');
      await page.keyboard.press('Alt+ArrowUp');
      await expect(first).toContainText('Kråkvik');
      await expect(page.getByRole('button', { name: 'Move Kråkvik' })).toBeFocused();
      await expect(page.getByText('All changes are saved')).toBeVisible();
      await page.reload();
      await expect(first).toContainText('Kråkvik');
    });

    test('a section with a button keeps what people typed until they save it', async ({ page }) => {
      await open(page, '/settings', { design, panel: 'messages' });
      const sidebar = page.getByRole('navigation', { name: 'Settings' });
      const sender = page.getByRole('textbox', { name: 'Name of the sender' });
      const save = page.getByRole('button', { name: 'Save', exact: true });
      const before = await sender.inputValue();
      await expect(save).toBeDisabled();
      await sender.fill('');
      await save.click();
      await expect(sender).toHaveAttribute('aria-invalid', 'true');
      await expect(sender).toBeFocused();

      await sender.fill('Police');
      await sidebar.getByRole('button', { name: 'Tickets' }).click();
      await sidebar.getByRole('button', { name: 'Messages Not saved' }).click();
      await expect(sender).toHaveValue('Police');
      await save.click();
      await expect(sender).toHaveAttribute('aria-invalid', 'true');
      await expect(sender).toHaveValue('Police');
      await page.getByRole('button', { name: 'Undo changes' }).click();
      await expect(sender).toHaveValue(before);
      await expect(sender).not.toHaveAttribute('aria-invalid', 'true');
      await sender.fill('VeldFerry');
      await page.keyboard.press('Enter');
      await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
      await expect(save).toBeDisabled();
    });

    test('what people did is still there after another panel, another app and a reload', async ({ page }) => {
      page.on('dialog', (dialog) => void dialog.accept());
      await open(page, '/settings', { design, panel: 'security' });
      const sidebar = page.getByRole('navigation', { name: 'Settings' });
      const signOut = page.getByRole('button', { name: /^Sign out / });
      await expect(signOut).toHaveCount(5);
      await page.getByRole('button', { name: 'Sign out Phone of Ines' }).focus();
      await page.keyboard.press('Enter');
      await expect(signOut).toHaveCount(4);
      await expect(page.getByRole('button', { name: 'Sign out Bridge computer of Zilvermeeuw' })).toBeFocused();
      await sidebar.getByRole('button', { name: 'Notifications' }).click();
      await page.getByRole('switch', { name: 'Quiet at night' }).click();
      await sidebar.getByRole('button', { name: 'Profile' }).click();
      await page.getByRole('textbox', { name: 'Name on your badge' }).fill('Captain Ines');

      await page.getByRole('button', { name: 'Ines Achterberg' }).click();
      await page.getByRole('menuitem', { name: 'Departures' }).click();
      await expect(page).toHaveURL(/\/departures/);
      // Whoever goes back before a page is there cancels its files, and that is a message in the console.
      await expect(page.getByRole('table', { name: 'Crossings today' })).toBeVisible();
      await page.goBack();
      await expect(page.getByRole('textbox', { name: 'Name on your badge' })).toHaveValue('Captain Ines');
      await page.reload();
      await expect(page.getByRole('textbox', { name: 'Name on your badge' })).toHaveValue('Captain Ines');
      await sidebar.getByRole('button', { name: 'Security' }).click();
      await expect(signOut).toHaveCount(4);
      await sidebar.getByRole('button', { name: 'Notifications' }).click();
      await expect(page.getByRole('switch', { name: 'Quiet at night' })).not.toBeChecked();
    });

    test('find a setting, and close the account', async ({ page }) => {
      await open(page, '/settings', { design });
      await page.locator('body').press('/');
      await page.keyboard.type('silence');
      await expect(page.getByRole('switch', { name: 'Quiet at night' })).toBeVisible();
      await expect(page.getByRole('switch')).toHaveCount(1);
      await page.reload();
      const search = page.getByRole('searchbox', { name: 'Search settings' });
      // Only what fits counts, and not everything that a section shows with it.
      await search.fill('phone');
      await expect(page.getByText('5 results')).toBeVisible();
      await search.fill('archive');
      await expect(page.getByText('1 result', { exact: true })).toBeVisible();
      await search.fill('zeppelin');
      await expect(page.getByText('No setting with “zeppelin”')).toBeVisible();

      await open(page, '/settings', { design, panel: 'data' });
      await page.getByRole('button', { name: 'Empty the archive…' }).click();
      const archive = page.getByRole('alertdialog', { name: 'Empty the archive of 2019 to 2023?' });
      await archive.getByRole('button', { name: 'Empty the archive' }).click();
      await expect(archive.getByText(/^Tomasz Wilk is making an export/)).toBeVisible();
      await archive.getByRole('button', { name: 'Empty the archive' }).click();
      await expect(archive).toBeHidden();
      await expect(page.getByText('The archive is empty.')).toBeVisible();

      await page.getByRole('button', { name: 'Close the account…' }).click();
      const question = page.getByRole('alertdialog', { name: 'Close the account of Veldhaven Ferries?' });
      await expect(question.getByRole('button', { name: 'Close the account' })).toBeDisabled();
      await question.getByRole('textbox').fill('Veldhaven Ferries');
      await question.getByRole('button', { name: 'Close the account' }).click();
      await expect(page.getByText(/^Closes on Monday 25 January/)).toBeVisible();
      await page.getByRole('button', { name: 'Keep the account' }).click();
      await expect(page.getByRole('button', { name: 'Close the account…' })).toBeVisible();
    });
  });
}
