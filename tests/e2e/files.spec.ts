import type { Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const table = (page: Page) => page.getByRole('grid', { name: 'Files in this folder' });
const fileRow = (page: Page, name: string) =>
  table(page)
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name, exact: true }) });
const upload = (page: Page) => page.getByRole('dialog', { name: 'Upload files' });
const uploadStatus = (page: Page) => page.getByRole('button', { name: /^Uploads:/ });
const folderError = (page: Page) => page.getByRole('heading', { name: 'You don’t have access to this folder' });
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
      await expect(upload(page).getByRole('progressbar', { name: 'Upload progress' })).toBeVisible();
      await upload(page).getByRole('button', { name: 'Hide uploads' }).click();
      await expect(uploadStatus(page)).toHaveAccessibleName(/%/);
      await page.getByRole('link', { name: 'Ship drawings', exact: true }).click();
      await expect(uploadStatus(page)).toHaveAccessibleName(/199 uploaded, 1 failed/);
      await expect(table(page)).toHaveAttribute('aria-rowcount', '8001');
      await uploadStatus(page).click();
      const retry = upload(page).getByRole('button', { name: 'Retry Survey-101.txt' });
      await expect(upload(page).getByRole('button', { name: /^Retry / })).toHaveCount(1);
      await retry.click();
      await expect(upload(page).getByRole('status').filter({ hasText: '200 uploaded, 0 failed' })).toBeVisible();
      await upload(page).getByRole('button', { name: 'Done' }).click();
      await page.getByRole('link', { name: 'Inspection photos', exact: true }).click();
      await expect(table(page)).toHaveAttribute('aria-rowcount', '10201');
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
      await fileRow(page, 'Crew records').press('Enter');
      await expect(page).toHaveURL(/folder=restricted/);
      await expect(folderError(page)).toBeVisible();
      await expect(page.locator('[data-slot="empty-state"]')).toBeFocused();
      await expect(page.getByRole('button', { name: 'Upload', exact: true })).toBeDisabled();
      await page.getByRole('button', { name: 'Back to files' }).click();
      await expect(fileRow(page, 'Crew records')).toBeFocused();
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
      await expect(
        page
          .getByRole('grid', { name: 'File gallery' })
          .getByRole('row')
          .filter({ has: page.getByText('Gangway 0001.pdf', { exact: true }) }),
      ).toBeFocused();
      await expect(page.getByRole('searchbox', { name: 'Search files' })).toHaveValue('Gangway 0001');
      expect(new URL(page.url()).searchParams.get('range')).toBe('2027-03-01/2027-03-31');
    });

    test('search below the current folder, with the location but without restricted results', async ({ page }) => {
      await open(page, '/files', { design, folder: 'root' });
      const search = page.getByRole('searchbox', { name: 'Search files' });
      await search.fill('Gangway 0001');
      await expect(fileRow(page, 'Gangway 0001.pdf').getByRole('gridcell', { name: 'Ship drawings' })).toBeVisible();
      await expect(
        fileRow(page, 'Gangway 0001.svg').getByRole('gridcell', { name: 'Inspection photos' }),
      ).toBeVisible();
      await search.fill('Frame 28 measurements');
      await expect(
        fileRow(page, 'Frame 28 measurements.csv').getByRole('gridcell', { name: 'Measurements', exact: true }),
      ).toBeVisible();
      await search.fill('Crew roster confidential');
      await expect(page.getByRole('heading', { name: 'No files match' })).toBeVisible();
      await expect(search).toBeFocused();
    });

    test('keeps a place per folder, and focus survives Back, Forward and the palette', async ({ page }) => {
      await open(page, '/files', { design, folder: 'root' });
      const photos = fileRow(page, 'Inspection photos');
      await photos.press('Enter');
      await expect(fileRow(page, 'Gangway 0001.svg')).toBeFocused();
      await page.keyboard.press('End');
      const last = fileRow(page, 'Radar mast 1250.svg');
      await expect(last).toBeFocused();
      await page.goBack();
      await expect(photos).toBeFocused();
      await page.goForward();
      await expect(last).toBeFocused();
      await page.keyboard.press('ControlOrMeta+k');
      const command = page.getByRole('dialog').getByRole('combobox');
      await command.fill('Icons view');
      await command.press('Enter');
      const icon = page
        .getByRole('grid', { name: 'File icons' })
        .getByRole('row')
        .filter({ has: page.getByText('Radar mast 1250.svg', { exact: true }) });
      await expect(icon).toBeFocused();
      await page.getByRole('button', { name: 'Parent folder', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Parent folder', exact: true })).toHaveCount(0);
      const parent = page
        .getByRole('grid', { name: 'File icons' })
        .getByRole('row')
        .filter({ has: page.getByText('Inspection photos', { exact: true }) });
      await expect(parent).toBeFocused();
      await parent.press('F2');
      await expect(page.getByRole('dialog', { name: 'Rename file' })).toHaveCount(0);
      await parent.press('Enter');
      await expect(icon).toBeFocused();
    });

    test('shows the full names and a deep folder’s name', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, '/files', { design, folder: 'survey-12' });
      await expect(page.getByRole('heading', { name: 'Measurements', level: 1 })).toBeVisible();
      const parent = page.getByRole('button', { name: 'Parent folder', exact: true });
      await parent.click();
      await expect(page.getByRole('heading', { name: 'Frame 28', level: 1 })).toBeVisible();
      await expect(parent).toBeFocused();
      await page.getByRole('link', { name: 'Inspection photos', exact: true }).click();
      const suffixA = 'Rietgans starboard shell plating ultrasonic thickness survey – forward section 0002 A.svg';
      const suffixB = suffixA.replace('A.svg', 'B.svg');
      await expect(table(page).getByRole('columnheader', { name: /^Size/ })).toBeVisible();
      const sizeLabel = table(page).getByRole('button', { name: 'Size', exact: true }).locator('span').first();
      await expect(sizeLabel).toBeVisible();
      await expect
        .poll(() => sizeLabel.evaluate((label) => label.scrollWidth - label.clientWidth))
        .toBeLessThanOrEqual(1);
      await page.getByRole('button', { name: 'Icons', exact: true }).click();
      const grid = page.getByRole('grid', { name: 'File icons' });
      // People see the name in two parts, with its end, and who hears the page gets it whole and once.
      // oxlint-disable no-await-in-loop -- One name after the other.
      for (const [name, end] of [
        [suffixA, '0002 A.svg'],
        [suffixB, '0002 B.svg'],
      ] as const) {
        const shown = grid.getByTitle(name, { exact: true });
        await expect(shown).toBeVisible();
        const last = shown.getByText(end, { exact: true });
        await expect(last).toBeVisible();
        expect(await last.evaluate((part) => part.scrollWidth - part.clientWidth)).toBeLessThanOrEqual(0);
        await expect(grid.locator('[data-visually-hidden]').filter({ hasText: name })).toHaveText(name);
      }
      // oxlint-enable no-await-in-loop
    });

    test('offers Rename on a phone and does not take a name reserved for upload', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, '/files', { design });
      await page.getByRole('button', { name: 'Upload', exact: true }).click();
      await upload(page)
        .locator('input[type="file"]')
        .setInputFiles(Array.from({ length: 200 }, (_, index) => payload(`Run-${index + 1}.txt`)));
      await expect(upload(page).getByRole('status').filter({ hasText: '199 uploaded, 1 failed' })).toBeVisible();
      await upload(page).getByRole('button', { name: 'Hide uploads' }).click();
      await fileRow(page, 'Gangway 0001.svg')
        .getByRole('button', { name: 'More actions for Gangway 0001.svg' })
        .click();
      await page.getByRole('menuitem', { name: 'Rename' }).click();
      const rename = page.getByRole('dialog', { name: 'Rename file' });
      await rename.getByRole('textbox', { name: 'File name' }).fill('Run-101.txt');
      await rename.getByRole('button', { name: 'Save name' }).click();
      await expect(rename.getByText('An upload is already using this name.')).toBeVisible();
      await rename.getByRole('textbox', { name: 'File name' }).fill('Run-100.txt');
      await rename.getByRole('button', { name: 'Save name' }).click();
      await expect(rename.getByText('A file with this name already exists.')).toBeVisible();
      await rename.getByRole('textbox', { name: 'File name' }).fill('Revised gangway.svg');
      await rename.getByRole('button', { name: 'Save name' }).click();
      await expect(fileRow(page, 'Revised gangway.svg')).toBeVisible();
      await fileRow(page, 'Revised gangway.svg').click({ button: 'right' });
      await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      await page.keyboard.press('Escape');
      await uploadStatus(page).click();
      await upload(page).getByRole('button', { name: 'Remove Run-101.txt' }).click();
      await expect(upload(page).getByRole('status').filter({ hasText: '199 uploaded, 0 failed' })).toBeVisible();
    });

    test('leaves no invisible history step or stale preview link', async ({ page }) => {
      await open(page, '/files', { design, folder: 'root' });
      await fileRow(page, 'Inspection photos').press('Enter');
      await fileRow(page, 'Gangway 0001.svg').press('Enter');
      await page
        .getByRole('dialog', { name: 'Gangway 0001.svg' })
        .getByRole('button', { name: 'Back to files' })
        .click();
      await expect(page).not.toHaveURL(/open=/);
      await page.goBack();
      await expect(page).toHaveURL(/folder=root/);
      await open(page, '/files', { design, open: 'photos-1', q: 'winch' });
      await expect(page).not.toHaveURL(/open=/);
      await page.getByRole('searchbox', { name: 'Search files' }).fill('Gangway');
      await expect(fileRow(page, 'Gangway 0001.svg')).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('resolves clashes together, removes a waiting file and warns before an active upload is lost', async ({
      page,
    }) => {
      await open(page, '/files', { design });
      await page.getByRole('button', { name: 'Upload', exact: true }).click();
      await upload(page)
        .locator('input[type="file"]')
        .setInputFiles(['Gangway 0001.svg', 'Vehicle deck 0001.svg', 'Engine room 0001.svg'].map(payload));
      const clash = page.getByRole('dialog', { name: 'A file with this name already exists' });
      await clash.getByRole('button', { name: 'Hide uploads' }).click();
      await expect(uploadStatus(page)).toHaveAccessibleName(/3 waiting/);
      await uploadStatus(page).click();
      await clash.getByRole('button', { name: 'Remove Gangway 0001.svg' }).click();
      await clash.getByRole('checkbox', { name: 'Do the same for the other 1' }).click();
      await clash.getByRole('button', { name: 'Keep both' }).click();
      const warned = page.waitForEvent('dialog');
      await page.evaluate(() => {
        setTimeout(() => location.reload(), 0);
      });
      const warning = await warned;
      expect(warning.type()).toBe('beforeunload');
      await warning.dismiss();
      await upload(page).getByRole('button', { name: 'Cancel all' }).click();
      await expect(uploadStatus(page)).toHaveCount(0);
      await upload(page).getByRole('button', { name: 'Done' }).click();
      await expect(table(page)).toHaveAttribute('aria-rowcount', '10001');
    });

    test('shows the photos as icons, and the menu of a photo where the pointer is', async ({ page }) => {
      await open(page, '/files', { design, view: 'icons' });
      const grid = page.getByRole('grid', { name: 'File icons' });
      const file = grid.getByRole('row').filter({ has: page.getByText('Gangway 0001.svg', { exact: true }) });
      await expect
        .poll(() => file.locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth))
        .toBe(1600);
      const actions = file.locator('[data-slot="collection-grid-actions"]');
      await expect(actions).toHaveCSS('opacity', '0');
      await file.hover();
      await expect(actions).toHaveCSS('opacity', '1');
      await file.getByRole('button', { name: 'More actions for Gangway 0001.svg' }).click();
      await page.getByRole('menuitem', { name: 'Rename' }).click();
      await expect(page.getByRole('dialog', { name: 'Rename file' })).toBeVisible();
    });

    test.describe('with a finger', () => {
      test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
      test.skip(({ browserName }) => browserName === 'webkit', 'only Chromium can say that the pointer is a finger');

      test('always shows the menu of a photo, beside its box', async ({ page }) => {
        await open(page, '/files', { design, view: 'icons' });
        const file = page
          .getByRole('grid', { name: 'File icons' })
          .getByRole('row')
          .filter({ has: page.getByText('Mooring winch 0001.svg', { exact: true }) });
        await expect(file.locator('[data-slot="collection-grid-actions"]')).toHaveCSS('opacity', '1');
        await file.getByRole('checkbox').tap();
        await expect(file).toHaveAttribute('aria-selected', 'true');
        await file.getByRole('button', { name: 'More actions for Mooring winch 0001.svg' }).tap();
        await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
      });
    });

    test('on a phone return to the file that had focus', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, '/files', { design });
      const row = fileRow(page, 'Vehicle deck 0001.svg');
      await row.getByRole('button', { name: 'Vehicle deck 0001.svg', exact: true }).click();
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
