import type { Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const table = (page: Page) => page.getByRole('grid', { name: 'Files in this folder' });
const fileRow = (page: Page, name: string) =>
  table(page)
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name, exact: true }) });
const upload = (page: Page) => page.getByRole('dialog', { name: 'Upload files' });
const payload = (name: string) => ({ name, mimeType: 'text/plain', buffer: Buffer.from('Quay inspection complete.') });

for (const design of designs) {
  test.describe(design, () => {
    test('choose with the keys, switch views, and come back to the same files', async ({ page }) => {
      await open(page, '/files', { design });
      await expect(table(page)).toHaveAttribute('aria-rowcount', '10001');
      expect(await table(page).getByRole('row').count()).toBeLessThan(150);
      await fileRow(page, 'Gangway 0001.svg').focus();
      await page.keyboard.press('End');
      await page.keyboard.press('Shift+ArrowUp');
      await page.keyboard.press('Shift+ArrowUp');
      const lastPlace = fileRow(page, 'East quay 1250.svg');
      await expect(lastPlace).toBeFocused();
      await expect(lastPlace).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText('3 selected')).toBeVisible();

      await page.getByRole('button', { name: 'Icons', exact: true }).click();
      const grid = page.getByRole('grid', { name: 'File icons' });
      const icon = grid.getByRole('row').filter({ has: page.getByText('East quay 1250.svg', { exact: true }) });
      await expect(icon).toBeInViewport();
      await expect(icon).toHaveAttribute('tabindex', '0');
      await expect(icon).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText('3 selected')).toBeVisible();

      await page.getByRole('button', { name: 'List', exact: true }).click();
      await expect(lastPlace).toBeInViewport();
      await expect(lastPlace).toHaveAttribute('tabindex', '0');
      await expect(lastPlace).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText('3 selected')).toBeVisible();
    });

    test('upload two hundred files and retry only the failed one', async ({ page }) => {
      await open(page, '/files', { design });
      await page.getByRole('button', { name: 'Upload', exact: true }).click();
      await upload(page)
        .locator('input[type="file"]')
        .setInputFiles(Array.from({ length: 200 }, (_, index) => payload(`Survey-${index + 1}.txt`)));
      await expect(upload(page).getByRole('status').filter({ hasText: '199 uploaded, 1 failed' })).toBeVisible();
      const retry = upload(page).getByRole('button', { name: 'Retry Survey-101.txt' });
      await expect(upload(page).getByRole('button', { name: /^Retry / })).toHaveCount(1);
      await retry.click();
      await expect(upload(page).getByRole('status').filter({ hasText: '200 uploaded, 0 failed' })).toBeVisible();
      await upload(page).getByRole('button', { name: 'Done' }).click();
      await page.getByRole('searchbox', { name: 'Search files' }).fill('Survey-101');
      await expect(fileRow(page, 'Survey-101.txt')).toBeVisible();
      await expect(table(page)).toHaveAttribute('aria-rowcount', '2');
    });

    test('keep a new file without replacing one already there', async ({ page }) => {
      await open(page, '/files', { design });
      await page.getByRole('button', { name: 'Upload', exact: true }).click();
      await upload(page).locator('input[type="file"]').setInputFiles(payload('Gangway 0001.svg'));
      const clash = page.getByRole('dialog', { name: 'A file with this name already exists' });
      await expect(clash.getByText(/Gangway 0001\.svg/)).toBeVisible();
      await clash.getByRole('button', { name: 'Keep both' }).click();
      await expect(upload(page).getByRole('status').filter({ hasText: '1 uploaded, 0 failed' })).toBeVisible();
      await upload(page).getByRole('button', { name: 'Done' }).click();
      await page.getByRole('searchbox', { name: 'Search files' }).fill('Gangway 0001');
      await expect(fileRow(page, 'Gangway 0001.svg')).toBeVisible();
      await expect(fileRow(page, 'Gangway 0001 (2).svg')).toBeVisible();
    });

    test('a restricted folder says why and offers a way back', async ({ page }) => {
      await open(page, '/files', { design, folder: 'root' });
      await fileRow(page, 'Crew records').getByRole('button', { name: 'Crew records' }).click();
      await expect(page).toHaveURL(/folder=restricted/);
      await expect(page.getByRole('heading', { name: 'You don’t have access to this folder' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Upload', exact: true })).toBeDisabled();
      await page.getByRole('button', { name: 'Back to files' }).click();
      await expect(fileRow(page, 'Crew records')).toBeVisible();
    });

    test('a copied link opens the same folder, gallery, date filter and file', async ({ page }) => {
      await open(page, '/files', { design, folder: 'drawings' });
      await page.getByRole('button', { name: 'Filters and order' }).click();
      const filters = page.getByRole('dialog', { name: 'Filters and order' });
      await filters.getByRole('button', { name: 'Choose a period' }).click();
      await page.getByRole('button', { name: 'March inspections' }).click();
      await filters.getByRole('button', { name: 'Done' }).click();
      await page.getByRole('button', { name: 'Gallery', exact: true }).click();
      await page.getByRole('searchbox', { name: 'Search files' }).fill('Gangway 0001');
      await page
        .getByRole('grid', { name: 'File gallery' })
        .getByRole('row')
        .filter({ has: page.getByText('Gangway 0001.pdf', { exact: true }) })
        .press('Enter');
      await expect(page.getByRole('dialog', { name: 'Gangway 0001.pdf' })).toBeVisible();
      const link = page.url();
      expect(Object.fromEntries(new URL(link).searchParams)).toMatchObject({
        folder: 'drawings',
        view: 'gallery',
        range: '2027-03-01/2027-03-31',
        open: 'drawings-1',
        q: 'Gangway 0001',
      });
      await page.goto(link);
      await expect(page.getByRole('dialog', { name: 'Gangway 0001.pdf' })).toBeVisible();
      await page.getByRole('button', { name: 'Back to files' }).click();
      await expect(page.getByRole('grid', { name: 'File gallery' })).toBeVisible();
      await expect(page.getByRole('searchbox', { name: 'Search files' })).toHaveValue('Gangway 0001');
      expect(new URL(page.url()).searchParams.get('range')).toBe('2027-03-01/2027-03-31');
    });

    test('on a phone return to the file that had focus', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, '/files', { design });
      const row = fileRow(page, 'Vehicle deck 0001.svg');
      await row.getByRole('button', { name: 'Vehicle deck 0001.svg' }).click();
      const preview = page.getByRole('dialog', { name: 'Vehicle deck 0001.svg' });
      await expect(preview).toBeVisible();
      await expect
        .poll(() => preview.getByRole('img').evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(0);
      await preview.getByRole('button', { name: 'Back to files' }).click();
      await expect(preview).toBeHidden();
      await expect(row).toBeFocused();
    });
  });
}
