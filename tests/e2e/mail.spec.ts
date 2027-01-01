import type { Locator, Page } from '@playwright/test';
import { makeMail } from '../../apps/showcase/src/data/mail';
import { designs, expect, open, test } from './showcase';

const list = (page: Page): Locator => page.getByRole('grid', { name: 'Inbox' });
const line = (page: Page, index: number): Locator => list(page).locator(`[data-index="${index}"]`);
const folders = (page: Page): Locator =>
  page.getByRole('treegrid', { name: 'Folders' }).or(page.getByRole('tree', { name: 'Folders' }));
const wordsOf = (page: Page, index: number): Promise<string> =>
  line(page, index).evaluate((row) => row.querySelector('[data-slot="list-item-description"]')!.textContent);

async function press(page: Page, key: string, times: number): Promise<void> {
  // oxlint-disable-next-line no-await-in-loop -- Keys come one after the other.
  for (let step = 0; step < times; step += 1) await page.keyboard.press(key);
}

test('review: undo restores an open message to unread', async ({ page }) => {
  const message = makeMail(50_000).find((one) => one.box === 'inbox' && one.unread)!;
  await open(page, '/mail', { design: designs[0]!, message: message.id });
  const read = page.getByRole('button', { name: 'Mark as read', exact: true });
  const unread = page.getByRole('button', { name: 'Mark as unread', exact: true });
  await read.click();
  await expect(unread).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(read).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`message=${message.id}`));
});

for (const design of designs) {
  test.describe(design, () => {
    test('archive three with the keyboard, go on at the next, and take it back', async ({ page }) => {
      await open(page, '/mail', { design });
      await expect(page.getByText('496 messages')).toBeVisible();
      const next = await wordsOf(page, 4);
      const first = await wordsOf(page, 1);
      await line(page, 0).focus();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Shift+ArrowDown');
      await page.keyboard.press('Shift+ArrowDown');
      await expect(page.getByText('3 messages chosen')).toBeVisible();
      await page.keyboard.press('e');
      await expect(page.getByText('3 messages archived')).toBeVisible();
      await expect(page.getByText('493 messages')).toBeVisible();
      // The next one is chosen, has the keys, and opens.
      expect(await wordsOf(page, 1)).toBe(next);
      await expect(line(page, 1)).toBeFocused();
      await expect(line(page, 1)).toHaveAttribute('aria-selected', 'true');
      const subject = page.getByRole('region', { name: 'The open message' }).getByRole('heading', { level: 2 });
      expect(next).toContain((await subject.textContent())!);
      await page.keyboard.press('ControlOrMeta+z');
      await expect(page.getByText('496 messages')).toBeVisible();
      expect(await wordsOf(page, 1)).toBe(first);
    });

    test('opens the last message only, and unread is not only a colour', async ({ page }) => {
      await open(page, '/mail', { design });
      const unread = list(page).getByRole('row', { name: /unread/i });
      const before = await unread.count();
      expect(before).toBeGreaterThan(0);
      await page.evaluate(() => {
        const seen: string[] = [];
        Object.assign(globalThis, { seen });
        new MutationObserver(() => {
          const id = new URL(location.href).searchParams.get('message');
          if (id && seen.at(-1) !== id) seen.push(id);
        }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
      });
      await line(page, 0).focus();
      // As a key that people hold.
      await press(page, 'ArrowDown', 12);
      await expect(page).toHaveURL(/message=/);
      const id = new URL(page.url()).searchParams.get('message');
      await expect(line(page, 12)).toHaveAttribute('aria-current', 'true');
      expect(await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen)).toEqual([id]);
      // U makes it unread again, and it stays so.
      await page.keyboard.press('u');
      await expect(line(page, 12)).toHaveAccessibleName(/unread/i);
    });

    test('new mail does not move what people read', async ({ page }) => {
      await open(page, '/mail', { design });
      await list(page).evaluate((box) => {
        box.scrollTop = 2000;
      });
      const middle = async (): Promise<{ words: string; top: number }> =>
        list(page).evaluate((box) => {
          const top = box.getBoundingClientRect().top + 200;
          const row = [...box.querySelectorAll('[data-slot="list-item"]')].find(
            (one) => one.getBoundingClientRect().top > top,
          );
          // The rows of the new place come a moment after the list has scrolled.
          return { words: row?.textContent ?? '', top: Math.round(row?.getBoundingClientRect().top ?? 0) };
        });
      await expect.poll(() => middle().then(({ words }) => words)).not.toBe('');
      await page.waitForTimeout(300);
      const before = await middle();
      expect(before.words).not.toBe('');
      await page.getByRole('button', { name: 'Get mail' }).click();
      await expect(page.getByText('497 messages')).toBeVisible();
      const after = await middle();
      expect(after.words).toBe(before.words);
      expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(1);
    });

    test('move a mailbox with its menu, and find the panes as they were', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, '/mail', { design });
      const refunds = folders(page)
        .getByRole('row', { name: /^Refunds/ })
        .or(folders(page).getByRole('treeitem', { name: /^Refunds/ }));
      await expect(refunds).toHaveAttribute('aria-level', '2');
      await refunds.getByRole('button', { name: 'Move Refunds' }).click();
      await page.getByRole('menuitem', { name: /out/i }).click();
      await expect(refunds).toHaveAttribute('aria-level', '1');

      const size = page.getByRole('separator', { name: 'Size of Messages' });
      const pane = page.getByRole('region', { name: 'Messages', exact: true }).first();
      const width = async (): Promise<number> => Math.round((await pane.boundingBox())!.width);
      const start = await width();
      await size.focus();
      await press(page, 'ArrowRight', 4);
      const wide = await width();
      expect(wide).toBeGreaterThan(start + 20);
      await page.reload();
      await expect(list(page).getByRole('row').first()).toBeVisible();
      expect(await width()).toBe(wide);
      await expect(refunds).toHaveAttribute('aria-level', '1');
    });

    test('search in a mailbox, then everywhere, and the states of the server', async ({ page }) => {
      await open(page, '/mail', { design, box: 'refunds' });
      await page.keyboard.press('/');
      await page.keyboard.type('zzz');
      await expect(page.getByText('Nothing with “zzz” in Refunds')).toBeVisible();
      await page.getByRole('searchbox').fill('fire drill');
      const everywhere = page.getByRole('button', { name: 'Search all mail' });
      await everywhere.click();
      await expect(page.getByRole('heading', { level: 1, name: 'All mail' })).toBeVisible();
      await expect(page.getByText(/^[\d,]+ of [\d,]+ messages$/)).toBeVisible();
      await expect(page.getByRole('grid', { name: 'All mail' }).getByRole('row').first()).toContainText(/fire drill/i);

      await open(page, '/mail', { design, state: 'failed' });
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(page.getByText('496 messages')).toBeVisible();
      await open(page, '/mail', { design, state: 'empty' });
      await expect(page.getByText('Nothing in Inbox')).toBeVisible();
    });

    test('fills the window, with at least ten messages in view', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, '/mail', { design });
      await expect(line(page, 0)).toBeVisible();
      const seen = await list(page).evaluate((box) => {
        const { top, bottom } = box.getBoundingClientRect();
        const rows = [...box.querySelectorAll('[data-slot="list-item"]')].map((one) => one.getBoundingClientRect());
        return {
          page: document.documentElement.scrollHeight,
          rows: rows.filter((one) => one.top >= top - 1 && one.bottom <= bottom + 1).length,
        };
      });
      expect(seen.page).toBeLessThanOrEqual(900);
      expect(seen.rows).toBeGreaterThanOrEqual(10);
    });

    for (const width of [320, 390]) {
      test(`three pages with Back on a phone of ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        await open(page, '/mail', { design });
        await list(page).evaluate((box) => {
          box.scrollTop = 3000;
        });
        await page.waitForTimeout(300);
        const place = await list(page).evaluate((box) => box.scrollTop);
        await list(page).click({ position: { x: 100, y: 200 } });
        const letter = page.getByRole('region', { name: 'The open message' });
        await expect(letter.getByRole('heading', { level: 2 })).toBeVisible();
        await expect(list(page)).toBeHidden();
        await letter.getByRole('button', { name: 'Back' }).click();
        await expect(list(page)).toBeVisible();
        expect(Math.abs((await list(page).evaluate((box) => box.scrollTop)) - place)).toBeLessThan(80);
        await page.getByRole('region', { name: 'Messages', exact: true }).getByRole('button', { name: 'Back' }).click();
        await page.getByText('Archive', { exact: true }).click();
        await expect(page.getByRole('grid', { name: 'Archive' })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
      });
    }
  });
}
