import { components, expect, open, test } from './showcase';

/**
 * Cellwork puts every letter in a cell of 8 by 20 pixels. One wrong size or padding is hard to see and spoils it, so this
 * measures all text and all controls in the pages of the kit.
 */
const slotsOnTheGrid = ['button', 'icon-button', 'select-trigger', 'sidebar-item', 'text', 'field', 'form-section'];

for (const density of ['compact', 'regular', 'relaxed']) {
  test(`cellwork, ${density}: letters are whole cells wide and controls whole half lines high`, async ({ page }) => {
    // It opens every page, and other tests want the computer too.
    test.slow();
    let measured = 0;
    for (const path of ['/departures', ...components.map(({ name }) => `/kit/${name}`)]) {
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      await open(page, path, { design: 'cellwork', density });
      // Until its font is there, the page shows another one with other widths.
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      await page.evaluate(() =>
        Promise.all([400, 700].map((weight) => document.fonts.load(`${weight} 14px "JetBrains Mono Variable"`))),
      );
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      const { count, wrong } = await page.evaluate((slots) => {
        const found = { count: 0, wrong: [] as string[] };
        const measure = (what: string, size: number, unit: number): void => {
          found.count += 1;
          if (Math.abs(size - Math.round(size / unit) * unit) > 0.35)
            found.wrong.push(`${what}: ${size}, not n x ${unit}`);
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
          const range = document.createRange();
          range.selectNodeContents(text);
          const [line, second] = [...range.getClientRects()].filter(({ width }) => width > 1);
          if (!line || second) continue;
          measure(text.data, line.width, Number.parseFloat(getComputedStyle(parent).fontSize) === 16 ? 9 : 8);
        }
        for (const slot of slots)
          for (const element of document.querySelectorAll(`[data-slot='${slot}']:not([data-appearance='cell'])`))
            if (here(element))
              measure(
                slot,
                element.getBoundingClientRect().height,
                element.matches("[data-variant='reading']") ? 12 : 10,
              );
        return found;
      }, slotsOnTheGrid);
      measured += count;
      expect(wrong, path).toEqual([]);
    }
    expect(measured).toBeGreaterThan(500);
  });
}
