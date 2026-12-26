import type { Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const mail = 'ines.achterberg@veldhaven.example';
const password = 'zilvermeeuw-1905';

async function enterMail(page: Page): Promise<void> {
  // Capitals and a space at the end, as a phone makes them.
  await page.getByRole('textbox', { name: 'Email address' }).fill(`${mail.replace('i', 'I')} `);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Enter your password' })).toBeVisible();
}
const passwordField = (page: Page) => page.getByRole('textbox', { name: 'Password' });

for (const design of designs) {
  test.describe(design, () => {
    test('sign in with a wrong password first, a second step, and a return to the app', async ({ page }) => {
      await open(page, '/todo', { design, list: 'orders' });
      const sidebar = page.getByRole('button', { name: 'Ines Achterberg' });
      await sidebar.click();
      await page.getByRole('menuitem', { name: 'Sign out' }).click();
      await expect(page.getByText('After that you go back to To-do.')).toBeVisible();

      const field = page.getByRole('textbox', { name: 'Email address' });
      await expect(field).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByText(/^Enter your full email address/)).toBeVisible();
      await expect(field).toBeFocused();
      await enterMail(page);

      await expect(passwordField(page)).toBeFocused();
      await page.keyboard.type('zilvermeeuw');
      await page.keyboard.press('Enter');
      await expect(page.getByText('The email address or the password is not right.')).toBeVisible();
      await expect(passwordField(page)).toBeFocused();
      await expect(passwordField(page)).toHaveAttribute('aria-invalid', 'true');
      await passwordField(page).fill(password);
      await page.keyboard.press('Enter');

      await expect(page.getByRole('heading', { level: 1, name: 'Check your phone' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Send a new code in 0:/ })).toBeDisabled();
      // The last digit is enough, also with the space of the message in it.
      await page.getByRole('textbox', { name: 'Code' }).fill('482 913');
      await expect(page).toHaveURL(/\/todo\?/);
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
      expect(new URL(page.url()).searchParams.has('step')).toBe(false);
      await expect(page).toHaveTitle('To-do - Veldhaven Ferries');
      // The code was for once: the button Back does not lead into the middle of the door.
      await page.goBack();
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
      await expect(page).not.toHaveURL(/step=/);
    });

    test('five wrong tries lock the account for a while', async ({ page }) => {
      await page.clock.install();
      await open(page, '/sign-in', { design });
      await enterMail(page);
      for (let count = 1; count <= 5; count += 1) {
        /* oxlint-disable no-await-in-loop -- One try after the other. */
        await passwordField(page).fill(`guess ${count}`);
        await page.keyboard.press('Enter');
        const message = {
          4: 'The email address or the password is not right. You can try once more.',
          5: 'Too many tries. Wait 30 seconds.',
        }[count];
        await expect(
          page.getByText(message ?? 'The email address or the password is not right.', { exact: true }),
        ).toBeVisible();
        await expect(page.getByRole('button', { name: /^(Sign in|Wait 0:\d\d)$/ })).not.toHaveAttribute('data-loading');
        /* oxlint-enable no-await-in-loop */
      }
      await expect(page.getByRole('button', { name: /^Wait 0:\d\d$/ })).toBeDisabled();
      // A reload is no way around it.
      await page.reload();
      await passwordField(page).fill(password);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: /^Wait 0:\d\d$/ })).toBeDisabled();
      await expect(page.getByText(/^Too many tries/)).toBeVisible();
      await page.clock.fastForward(31_000);
      // A message that says to wait goes away with the wait.
      await expect(page.getByText(/^Too many tries/)).toBeHidden();
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
      await passwordField(page).fill(password);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { level: 1, name: 'Check your phone' })).toBeVisible();
    });

    test('nothing is lost without a network, and the browser goes back a step', async ({ page, context }) => {
      await open(page, '/sign-in', { design });
      await enterMail(page);
      await passwordField(page).fill(password);
      await context.setOffline(true);
      await page.keyboard.press('Enter');
      await expect(page.getByText(/^You are offline/)).toBeVisible();
      await expect(passwordField(page)).toHaveValue(password);
      await context.setOffline(false);
      await page.getByRole('button', { name: 'Forgot your password?' }).click();
      await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue(/achterberg/i);
      await page.getByRole('button', { name: 'Send me a link' }).click();
      await expect(page.getByText(`If ${mail} has an account, a link is on its way.`)).toBeVisible();
      await page.goBack();
      await page.goBack();
      await expect(page.getByRole('heading', { level: 1, name: 'Enter your password' })).toBeVisible();
      // A link to a later step does not skip the password.
      await open(page, '/sign-in', { design, step: 'code' });
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
      await expect(page).not.toHaveURL(/step=/);
    });

    test('a reload keeps the step, and a code that cannot be sent says so', async ({ page, context }) => {
      await page.clock.install();
      await open(page, '/sign-in', { design });
      await enterMail(page);
      await passwordField(page).fill(password);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { level: 1, name: 'Check your phone' })).toBeVisible();
      await page.reload();
      await expect(page.getByRole('heading', { level: 1, name: 'Check your phone' })).toBeVisible();
      await page.clock.fastForward(31_000);
      const send = page.getByRole('button', { name: /^Send a new code/ });
      await context.setOffline(true);
      await send.click();
      await expect(page.getByText(/^You are offline, so there is no new code/)).toBeVisible();
      await context.setOffline(false);
      await send.click();
      await expect(page.getByText(/^A new code is on its way/)).toBeVisible();
    });
  });
}
