import type { Page } from '@playwright/test';
import { components, expect, open, test } from './showcase';

/**
 * Cellwork puts every letter in a cell of 8 by 20 pixels. One wrong size or padding is hard to see and spoils it, so this
 * measures all text and all controls in the pages of the kit.
 */
const slotsOnTheGrid = ['button', 'icon-button', 'select-trigger', 'sidebar-item', 'text', 'field', 'form-section'];

async function measure(page: Page): Promise<{ count: number; wrong: string[] }> {
  return page.evaluate((slots) => {
    const found = { count: 0, wrong: [] as string[] };
    const check = (what: string, size: number, unit: number): void => {
      found.count += 1;
      if (Math.abs(size - Math.round(size / unit) * unit) > 0.35) found.wrong.push(`${what}: ${size}, not n x ${unit}`);
    };
    // The kit also shows other designs, side by side.
    const here = (element: Element): boolean =>
      element.checkVisibility() && element.closest('[data-design]')?.getAttribute('data-design') === 'cellwork';
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      const parent = text.parentElement;
      // Letters that the font does not have come from another one, which has no cells.
      if (!parent || !here(parent) || !/^[ -~\u00C0-\u017F]*[^\s]$/.test(text.data)) continue;
      // The last one can be such a letter too, and an avatar has only one.
      if (/(?!\p{Script=Latin})\p{L}/u.test(text.data)) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const [line, second] = [...range.getClientRects()].filter(({ width }) => width > 1);
      if (!line || second) continue;
      check(text.data, line.width, Number.parseFloat(getComputedStyle(parent).fontSize) === 16 ? 9 : 8);
    }
    for (const slot of slots)
      for (const element of document.querySelectorAll(`[data-slot='${slot}']:not([data-appearance='cell'])`))
        if (here(element))
          check(slot, element.getBoundingClientRect().height, element.matches("[data-variant='reading']") ? 12 : 10);
    return found;
  }, slotsOnTheGrid);
}

/** Where the text of a real page starts and stands. A button of a line and a half has its name between two lines. */
async function offTheLines(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const wrong: string[] = [];
    const check = (what: string, { left, top, bottom }: DOMRect): void => {
      const across = Math.abs(left - Math.round(left / 8) * 8);
      const middle = (top + bottom) / 2;
      const down = Math.abs(middle - Math.round(middle / 10) * 10);
      if (across > 0.6 || down > 0.6) wrong.push(`${what}: ${left} is not n x 8, or ${middle} is not n x 10`);
    };
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      if (!text.parentElement?.checkVisibility()) continue;
      if (text.parentElement.closest(`[data-visually-hidden], [data-slot='button'], [data-slot='app-shell-skip-link']`))
        continue;
      // The library hides a letter in each meter for one screen reader. Nobody sees it.
      if (getComputedStyle(text.parentElement).clipPath === 'inset(50%)') continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const line = [...range.getClientRects()].find(({ width }) => width > 1);
      if (line) check(text.data, line);
    }
    for (const input of document.querySelectorAll(`[data-slot='text-field-input']`))
      check(input.getAttribute('aria-label') ?? 'input', input.getBoundingClientRect());
    return wrong;
  });
}

for (const density of ['compact', 'regular', 'relaxed']) {
  test(`cellwork, ${density}: sidebar, page, details and an open list stand on the same lines`, async ({ page }) => {
    // Both a whole number of cells.
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/departures', { design: 'cellwork', density });
    await expect(async () => expect(await offTheLines(page)).toEqual([])).toPass({ timeout: 8000 });
    await page.getByRole('combobox', { name: 'Ship' }).click();
    await expect(page.getByRole('option', { name: 'Zilvermeeuw' })).toBeVisible();
    await expect(async () => expect(await offTheLines(page)).toEqual([])).toPass({ timeout: 8000 });
  });

  test(`cellwork, ${density}: letters are whole cells wide and controls whole half lines high`, async ({ page }) => {
    // It opens every page, and other tests want the computer too.
    test.slow();
    let measured = 0;
    for (const path of ['/departures', ...components.map(({ name }) => `/kit/${name}`)]) {
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      await open(page, path, { design: 'cellwork', density });
      let count = 0;
      // Until its font is there and in use, a page shows another one with other widths. On a busy computer that takes a while.
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      await expect(async () => {
        const found = await measure(page);
        expect(found.wrong, path).toEqual([]);
        ({ count } = found);
      }).toPass({ timeout: 8000 });
      measured += count;
    }
    expect(measured).toBeGreaterThan(500);
  });
}
