import type { Locator, Page } from '@playwright/test';
import { address, designs, expect, test } from './showcase';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const next = (page: Page) => page.getByRole('button', { name: 'Continue', exact: true });

async function choose(page: Page, label: string, value: string): Promise<void> {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: value, exact: true }).click();
}

async function tabTo(page: Page, target: Locator): Promise<void> {
  // Walk the actual tab order. Do not move focus with Playwright, even if a field is far down the page.
  await expect(target).toBeVisible();
  const focused = target.and(page.locator(':focus'));
  for (let count = 0; count < 20; count += 1) {
    /* oxlint-disable no-await-in-loop -- each key depends on where the last one went */
    if (await focused.count()) return;
    await page.keyboard.press('Tab');
    /* oxlint-enable no-await-in-loop */
  }
  await expect(target).toBeFocused();
}

async function typeAt(page: Page, target: Locator, text: string): Promise<void> {
  await tabTo(page, target);
  await page.keyboard.type(text);
}

async function activate(page: Page, target: Locator): Promise<void> {
  await tabTo(page, target);
  await page.keyboard.press('Enter');
}

async function noOverflow(page: Page): Promise<void> {
  const overflow = await page.getByRole('main').evaluate((main) => ({
    page: document.documentElement.scrollWidth - innerWidth,
    main: main.scrollWidth - main.clientWidth,
  }));
  expect(overflow).toEqual({ page: 0, main: 0 });
}

for (const design of designs) {
  test.describe(design, () => {
    test('registration for three on a phone: repair a name, go back, and change one answer from review', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(address('/registration', { design }));
      await field(page, 'Contact name').pressSequentially('Emil Soren');
      await field(page, 'Email address').fill('emil@example.test');
      await next(page).click();
      await expect(heading(page)).toHaveText('Who’s coming?');
      await expect(heading(page)).toBeFocused();
      await expect(page.getByText(/up to 20 people/)).toBeVisible();
      await field(page, 'Badge name 1').fill('Emil Soren');
      const add = page.getByRole('button', { name: 'Add', exact: true });
      await add.click();
      await expect(field(page, 'Badge name 2')).toBeFocused();
      await add.click();
      await field(page, 'Badge name 3').fill('Lea Holm');
      await next(page).click();
      const summary = page.getByRole('group', { name: 'Check the answers below' });
      await expect(summary).toBeFocused();
      await expect(page).toHaveURL(/step=people/);
      await summary.getByRole('link', { name: /Badge name 2/ }).click();
      await expect(field(page, 'Badge name 2')).toBeFocused();
      await field(page, 'Badge name 2').fill('Dana Elin');
      await noOverflow(page);
      await next(page).click();
      await expect(page).toHaveURL(/step=tickets/);
      await page.goBack();
      await expect(heading(page)).toBeFocused();
      await expect(field(page, 'Badge name 2')).toHaveValue('Dana Elin');
      await page.goForward();
      await page.getByRole('radio', { name: /Forum and workshop pass/ }).click();
      await next(page).click();
      await expect(page.getByText(/Sold-out sessions/)).toBeVisible();
      await choose(page, 'Workshop day', 'Thursday 9 September');
      await page.getByRole('combobox', { name: 'Workshop session' }).click();
      await expect(page.getByRole('option', { name: /sold out/ })).toBeDisabled();
      await page.getByRole('option', { name: /09:00 — Writing for passengers/ }).click();
      await next(page).click();
      const diet = page.getByRole('combobox', { name: 'Dietary requirements' });
      await diet.pressSequentially('Vegan');
      await diet.press('Enter');
      await expect(page.getByRole('button', { name: 'Remove Vegan' })).toBeVisible();
      await next(page).click();
      await field(page, 'Billing name').fill('Southbank Rowing Group');
      await field(page, 'Street address').fill('1 Reed Lane');
      await page.getByRole('combobox', { name: 'City' }).pressSequentially('Veldhaven');
      await page.getByRole('option', { name: 'Veldhaven', exact: true }).click();
      await field(page, 'Postal code').fill('1781 AB');
      await choose(page, 'Country', 'Netherlands');
      await next(page).click();
      await expect(heading(page)).toHaveText('Review your registration');
      await expect(page.getByText('Dana Elin', { exact: true })).toBeVisible();
      await expect(page.getByText('Vegan', { exact: true })).toBeVisible();
      await noOverflow(page);
      await page.getByRole('button', { name: 'Change billing address' }).click();
      await expect(heading(page)).toBeFocused();
      await field(page, 'Street address').fill('12 Reed Lane');
      await page.getByRole('button', { name: 'Save and return to review' }).click();
      await expect(heading(page)).toHaveText('Review your registration');
      await expect(heading(page)).toBeFocused();
      await expect(page.getByText(/12 Reed Lane/)).toBeVisible();
      await field(page, 'Confirmation code').pressSequentially('482913');
      await page.getByRole('button', { name: 'Confirm and pay €345' }).click();
      await expect(heading(page)).toHaveText('Registration complete');
      await expect(page.getByText(/3 places reserved/)).toBeVisible();
    });

    test('registration with only keys at 320 pixels, reading from right to left', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 780 });
      await page.goto(address('/registration', { design, dir: 'rtl' }));
      // A link to this page moves no focus: only the next step does.
      await expect(heading(page)).not.toBeFocused();
      await typeAt(page, field(page, 'Contact name'), 'Adi Reed');
      await expect(field(page, 'Contact name')).toHaveValue('Adi Reed');
      await typeAt(page, field(page, 'Email address'), 'adi@example.test');
      await page.keyboard.press('Enter');
      await expect(heading(page)).toHaveText('Who’s coming?');
      await expect(heading(page)).toBeFocused();
      await typeAt(page, field(page, 'Badge name 1'), 'Adi Reed');
      await activate(page, next(page));
      await tabTo(page, page.getByRole('radio', { name: /^Forum pass/ }));
      await page.keyboard.press('Space');
      await activate(page, next(page));
      await expect(page.getByText('No workshop with this pass')).toBeVisible();
      await activate(page, next(page));
      await activate(page, next(page));
      await typeAt(page, field(page, 'Billing name'), 'Adi Reed');
      await typeAt(page, field(page, 'Street address'), '2 Reed Lane');
      await typeAt(page, page.getByRole('combobox', { name: 'City' }), 'Reed Bay');
      await typeAt(page, field(page, 'Postal code'), '1741');
      await tabTo(page, page.getByRole('combobox', { name: 'Country' }));
      await page.keyboard.press('Space');
      await page.keyboard.press('Home');
      await page.keyboard.press('Enter');
      await activate(page, next(page));
      await expect(heading(page)).toHaveText('Review your registration');
      await noOverflow(page);
      await typeAt(page, field(page, 'Confirmation code'), '482913');
      await activate(page, page.getByRole('button', { name: 'Confirm and pay €85' }));
      await expect(heading(page)).toHaveText('Registration complete');
    });
  });
}
