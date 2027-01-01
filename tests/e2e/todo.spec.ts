import type { Locator, Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

/** What people see: the words of every task, with a dash for each level. */
async function outline(page: Page): Promise<string[]> {
  return page.getByRole('textbox', { name: 'Task', exact: true }).evaluateAll((inputs) =>
    inputs.map((input) => {
      let level = 0;
      let around = input.parentElement?.closest('[data-slot="item-children"]');
      while (around) {
        level += 1;
        around = around.parentElement?.closest('[data-slot="item-children"]');
      }
      return '-'.repeat(level) + (input as HTMLInputElement).value;
    }),
  );
}
const seen = (page: Page) => expect.poll(() => outline(page));
const focused = (page: Page): Locator => page.locator('input:focus');

/** Not with the real clipboard, which belongs to the person at this computer. */
async function paste(page: Page, text: string): Promise<void> {
  await focused(page).evaluate((input, words) => {
    // Firefox leaves the data out of a `ClipboardEvent` that a script makes.
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => words } });
    input.dispatchEvent(event);
  }, text);
}

for (const design of designs) {
  test.describe(design, () => {
    test('rename a list, delete it, and bring it back with its tasks', async ({ page }) => {
      await open(page, '/todo', { design, list: 'today' });
      const lists = page.getByRole('navigation', { name: 'Lists' });
      const crew = lists.getByRole('button', { name: /^Crew/ });
      await crew.click({ button: 'right' });
      await page.getByRole('menuitem', { name: 'Rename' }).click();
      const dialog = page.getByRole('dialog', { name: 'Rename list' });
      const name = dialog.getByRole('textbox', { name: 'Name' });
      await expect(name).toHaveValue('Crew');
      await name.fill('Orders');
      await name.press('Enter');
      await expect(dialog.getByText('There is a list with this name.')).toBeVisible();
      await name.fill('People');
      await name.press('Enter');
      await expect(dialog).toBeHidden();
      const people = lists.getByRole('button', { name: /^People/ });
      await expect(people).toBeVisible();
      await expect(crew).toHaveCount(0);

      // The same without a second button of the mouse.
      await people.click();
      const tasks = await outline(page);
      expect(tasks.length).toBeGreaterThan(5);
      await page.getByRole('button', { name: 'Delete list' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
      await expect(people).toHaveCount(0);
      await page.getByRole('region', { name: 'Messages' }).getByRole('button', { name: 'Undo' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
      await seen(page).toEqual(tasks);

      // New tasks need a place: the first list has no menu of its own.
      await page.getByRole('button', { name: /^Inbox/ }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Delete list' })).toHaveCount(0);
    });

    test('put the lists in another order, and take it back', async ({ page }) => {
      await open(page, '/todo', { design, list: 'today' });
      const lists = page.getByRole('navigation', { name: 'Lists' });
      const names = async (): Promise<string[]> =>
        (await lists.getByRole('button', { name: /^(Dry dock|Safety survey|Crew)/ }).allTextContents()).map((name) =>
          name.replace(/\d+$/, ''),
        );
      expect(await names()).toEqual(['Dry dock', 'Safety survey', 'Crew']);
      await lists.getByRole('button', { name: /^Crew/ }).click({ button: 'right' });
      await page.getByRole('menuitem', { name: 'Order of the lists' }).click();
      const dialog = page.getByRole('dialog', { name: 'Order of the lists' });
      // The first list is not in it: new tasks go there.
      await expect(dialog.getByRole('button', { name: 'Move Inbox' })).toHaveCount(0);
      await dialog.getByRole('button', { name: 'Move Crew' }).click();
      await page.getByRole('menuitem', { name: 'Move to the start' }).click();
      await dialog.getByRole('button', { name: 'Done' }).click();
      await expect(dialog).toBeHidden();
      expect(await names()).toEqual(['Crew', 'Dry dock', 'Safety survey']);
      await page.keyboard.press('ControlOrMeta+z');
      await expect.poll(names).toEqual(['Dry dock', 'Safety survey', 'Crew']);
    });

    test('a deleted task comes back, and never something else', async ({ page }) => {
      await open(page, '/todo', { design, list: 'orders' });
      await page
        .getByRole('button', { name: /^Details/ })
        .first()
        .click();
      // With the words in the details.
      const before = await outline(page);
      const messages = page.getByRole('region', { name: 'Messages' });
      await page.getByRole('button', { name: 'Delete task' }).click();
      await messages.getByRole('button', { name: 'Undo' }).click();
      await seen(page).toEqual(before);

      // After another change that button would undo the change, so it goes away.
      await page
        .getByRole('button', { name: /^Details/ })
        .first()
        .click();
      await page.getByRole('button', { name: 'Delete task' }).click();
      await expect(messages.getByRole('button', { name: 'Undo' })).toBeVisible();
      await page.getByRole('checkbox').last().click();
      await expect(messages.getByRole('button', { name: 'Undo' })).toHaveCount(0);
    });

    test('the palette knows the lists', async ({ page }) => {
      await open(page, '/todo', { design, list: 'today' });
      await page.getByRole('main').getByRole('textbox', { name: 'New task' }).focus();
      await page.keyboard.press('ControlOrMeta+k');
      const palette = page.getByRole('dialog');
      await page.keyboard.type('krakvik');
      await expect(palette.getByRole('option')).toHaveCount(1);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { level: 1, name: 'Kråkvik' })).toBeVisible();
      await expect(palette).toBeHidden();
      await page.keyboard.press('ControlOrMeta+k');
      await page.keyboard.type('new list');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog', { name: 'New list' }).getByRole('textbox')).toBeFocused();
    });

    test('write a list with the keyboard only', async ({ page }) => {
      await open(page, '/todo', { design, list: 'summer' });
      await expect(page.getByText(/^This list is empty/)).toBeVisible();
      await page.getByRole('textbox', { name: 'New task' }).focus();
      await page.keyboard.type('Pack');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Tent');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Leave');
      await page.keyboard.press('Enter');
      await seen(page).toEqual(['Pack', 'Tent', 'Leave']);

      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('ArrowUp');
      await expect(focused(page)).toHaveValue('Tent');
      await page.keyboard.press('Tab');
      await seen(page).toEqual(['Pack', '-Tent', 'Leave']);
      await expect(focused(page)).toHaveValue('Tent');
      await page.keyboard.press('ControlOrMeta+ArrowRight');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Stove');
      await seen(page).toEqual(['Pack', '-Tent', '-Stove', 'Leave']);
      await page.keyboard.press('Alt+ArrowUp');
      await seen(page).toEqual(['Pack', '-Stove', '-Tent', 'Leave']);
      await expect(focused(page)).toHaveValue('Stove');

      // Enter in the words makes two tasks, and Backspace in an empty one takes it away.
      await page.keyboard.press('ControlOrMeta+ArrowLeft');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await seen(page).toEqual(['Pack', '-S', '-tove', '-Tent', 'Leave']);
      await page.keyboard.press('Meta+z');
      await seen(page).toEqual(['Pack', '-Stove', '-Tent', 'Leave']);
      await focused(page).fill('');
      await page.keyboard.press('Backspace');
      await seen(page).toEqual(['Pack', '-Tent', 'Leave']);
      await expect(focused(page)).toHaveValue('Pack');

      // Done goes for everything below it. It stays in view until people look at something else.
      await page.keyboard.press('Meta+Enter');
      await expect(page.getByRole('checkbox', { name: 'Done: Pack' })).toBeChecked();
      await expect(page.getByRole('checkbox', { name: 'Done: Tent' })).toBeChecked();
      await page.getByRole('button', { name: 'All', exact: true }).click();
      await page.getByRole('button', { name: 'Open', exact: true }).click();
      await seen(page).toEqual(['Leave']);

      // Tab belongs to the list, so Escape is the way out.
      await page.getByRole('textbox', { name: 'Task', exact: true }).focus();
      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      await expect(page.getByRole('textbox', { name: 'Task', exact: true })).not.toBeFocused();
      await seen(page).toEqual(['Leave']);
    });

    test('paste a list, and undo it in one step', async ({ page }) => {
      await open(page, '/todo', { design, list: 'krakvik' });
      const before = await outline(page);
      await page.getByRole('textbox', { name: 'New task' }).focus();
      await paste(page, '- Paint\n  - Blue\n  - [x] White\n- Brushes\n');
      await seen(page).toEqual([...before, 'Paint', '-Blue', '-White', 'Brushes']);
      await expect(page.getByRole('checkbox', { name: 'Done: White' })).toBeChecked();
      await page.keyboard.press('Meta+z');
      await seen(page).toEqual(before);
      await page.keyboard.press('Shift+Meta+z');
      await seen(page).toEqual([...before, 'Paint', '-Blue', '-White', 'Brushes']);
    });

    test('find a task in every list, change its details, and keep it in the link', async ({ page }) => {
      await open(page, '/todo', { design });
      await page.locator('body').press('/');
      const search = page.getByRole('searchbox', { name: 'Search tasks' });
      await expect(search).toBeFocused();
      await page.keyboard.type('compass');
      await seen(page).toEqual(['Compass adjusted by Mrs Þórdís Jónsdóttir']);
      await page.getByRole('button', { name: /^Details of Compass/ }).click();
      const details = page.getByRole('complementary', { name: 'Task details' });
      await details.getByRole('switch', { name: 'Important' }).click();
      await details.getByRole('combobox', { name: 'Day' }).click();
      await page.getByRole('option', { name: 'Tomorrow' }).click();
      await search.fill('');
      await page
        .getByRole('navigation', { name: 'Lists' })
        .getByRole('button', { name: /^Important/ })
        .click();
      await expect(
        page.getByRole('textbox', { name: 'Task', exact: true, description: 'Important, Tomorrow' }),
      ).toHaveValue(/^Compass/);
      // The link opens the list and the task. The rest of what people changed is still there.
      await open(page, '/todo', { design, list: 'inbox', task: 'inbox-5' });
      await expect(details.getByRole('textbox', { name: 'Notes' })).toHaveValue(/The dog is no problem/);
      await open(page, '/todo', { design, q: 'krakvik' });
      await expect(page.getByRole('textbox', { name: 'Task', exact: true }).first()).toHaveValue(/Kråkvik/);
      await expect(page.getByText(/^\d+ tasks found$/)).toBeVisible();
      await open(page, '/todo', { design, q: 'zeppelin' });
      await expect(page.getByText('Nothing with “zeppelin”')).toBeVisible();
      await page.getByRole('button', { name: 'Clear the search' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
    });

    test('keeps the work, and undo shows what it changes', async ({ page }) => {
      await open(page, '/todo', { design, list: 'summer' });
      const lists = page.getByRole('navigation', { name: 'Lists' });
      const add = page.getByRole('textbox', { name: 'New task' });
      await add.focus();
      await page.keyboard.type('Pack');
      await page.keyboard.press('Enter');
      // As the line below the row says: Tab makes it a part of the task above it.
      await page.keyboard.type('Tent');
      await page.keyboard.press('Tab');
      await seen(page).toEqual(['Pack', '-Tent']);
      await expect(focused(page)).toHaveValue('Tent');
      await page.reload();
      await seen(page).toEqual(['Pack', '-Tent']);

      await page.getByRole('textbox', { name: 'Task', exact: true }).first().fill('Pack early');
      await lists.getByRole('button', { name: /^Crew/ }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Crew' })).toBeVisible();
      await page.getByRole('button', { name: 'Shortcuts' }).click();
      await page.keyboard.press('Meta+z');
      await page.getByRole('button', { name: 'Close', exact: true }).last().click();
      await expect(page.getByRole('heading', { level: 1, name: 'Crew' })).toBeVisible();
      await page.keyboard.press('Meta+z');
      await expect(page.getByRole('heading', { level: 1, name: 'Summer 2027' })).toBeVisible();
      await seen(page).toEqual(['Pack', '-Tent']);
      await expect(focused(page)).toHaveValue('Pack');
    });

    test('a new list has a name of its own, and starts with a task', async ({ page }) => {
      await open(page, '/todo', { design });
      const lists = page.getByRole('navigation', { name: 'Lists' });
      await lists.getByRole('button', { name: 'New list' }).click();
      const dialog = page.getByRole('dialog', { name: 'New list' });
      // The field takes the focus by itself, about 50 ms after the click. This types faster than that.
      await expect(dialog.getByRole('textbox')).toBeFocused();
      await page.keyboard.type('crew ');
      await page.keyboard.press('Enter');
      await expect(dialog.getByText('There is a list with this name.')).toBeVisible();
      await dialog.getByRole('textbox').fill('Harbour party');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { level: 1, name: 'Harbour party' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'New task' })).toBeFocused();
      await page.keyboard.press('Meta+z');
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
      await expect(page).not.toHaveURL(/list=/);
    });

    test('an arrow key in a long list draws two rows, not all of them', async ({ page, browser, browserName }) => {
      test.skip(browserName !== 'chromium', 'Only Chromium says how much it looked at.');
      await open(page, '/todo', { design, list: 'summer' });
      await page.getByRole('textbox', { name: 'New task' }).focus();
      await paste(page, Array.from({ length: 200 }, (_, index) => `Task ${index}`).join('\n'));
      await page.getByRole('textbox', { name: 'Task', exact: true }).nth(2).focus();
      await browser.startTracing(page, { categories: ['devtools.timeline', 'blink'] });
      await page.keyboard.press('ArrowDown');
      await expect(focused(page)).toHaveValue('Task 3');
      await page.waitForTimeout(100);
      const { traceEvents } = JSON.parse((await browser.stopTracing()).toString()) as {
        traceEvents: { name: string; args: { elementCount?: number } }[];
      };
      const counts = traceEvents.flatMap(({ name, args }) =>
        name === 'UpdateLayoutTree' ? [args.elementCount ?? 0] : [],
      );
      expect(Math.max(...counts)).toBeGreaterThan(0);
      expect(Math.max(...counts)).toBeLessThan(1000);
    });

    test('works on a phone', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, '/todo', { design });
      await page.getByRole('button', { name: 'Show sidebar' }).click();
      const drawer = page.getByRole('dialog', { name: 'Veldhaven Ferries' });
      await drawer.getByRole('button', { name: /^Orders/ }).click();
      await expect(drawer).toBeHidden();
      await expect(page.getByRole('heading', { level: 1, name: 'Orders' })).toBeVisible();
      const first = page.getByRole('textbox', { name: 'Task', exact: true }).first();
      // The day and the steps stand below the words, or there is no room for these.
      expect((await first.boundingBox())!.width).toBeGreaterThan(200);
      const title = await first.inputValue();
      await page
        .getByRole('button', { name: /^Details of/ })
        .first()
        .click();
      const details = page.getByRole('dialog', { name: 'Task details' });
      await expect(details.getByRole('textbox', { name: 'Task' })).toHaveValue(title);
      await details.getByRole('button', { name: 'Delete task' }).click();
      await page.keyboard.press('Escape');
      await expect(details).toBeHidden();
      await expect(first).not.toHaveValue(title);
    });
  });
}
