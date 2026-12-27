import { designs, expect, open, pageIds, test } from './showcase';

/** On a phone a finger must hit every control: 44 px high and wide, or up to the next control. */
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
test.skip(({ browserName }) => browserName === 'webkit', 'only Chromium can say that the pointer is a finger');

const selectors = {
  controls:
    ':is(button, a, input, textarea, [role="combobox"], [role="checkbox"], [role="radio"], [role="switch"])[data-slot], ' +
    '[data-slot="slider-thumb"]',
  /** A press anywhere on these goes to the control in them. */
  around: '[data-slot="field-frame"], [data-slot="checkbox"], [data-slot="radio-option"], [data-slot="switch"]',
  /** The name of a row is the link, and the table sends it every press on the row. */
  inRow: '[data-slot="table-link"]',
  row: '[data-slot="table-row"]',
};

for (const design of designs) {
  for (const id of [
    ...pageIds,
    'kit/button',
    'kit/icon-button',
    'kit/text-field',
    'kit/select',
    'kit/toolbar',
    'kit/sidebar',
    'kit/checkbox',
    'kit/checkbox-group',
    'kit/radio-group',
    'kit/switch',
    'kit/toggle',
    'kit/toggle-group',
    'kit/segmented-control',
    'kit/item',
    'kit/text-area',
    'kit/number-field',
    'kit/slider',
    'kit/tag',
    'kit/banner',
    'kit/empty-state',
    'kit/table',
    'kit/card',
    'kit/collapsible',
    'kit/accordion',
  ]) {
    test(`${design}: ${id} can be used with a finger`, async ({ page }) => {
      await open(page, `/${id}`, { design });
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
      // A page with one task has no sidebar.
      const isTask = await page.locator('main[data-slot="focus-shell"], [data-slot="focus-shell"] main').count();
      if (pageIds.includes(id) && isTask === 0) await page.getByRole('button', { name: 'Show sidebar' }).tap();
      const small = await page.evaluate(({ controls, around, inRow, row }) => {
        const wanted = 44;
        const result: string[] = [];
        for (const control of document.querySelectorAll<HTMLElement>(controls)) {
          if (control.closest('[data-overflow], [data-visually-hidden], [aria-hidden="true"]')) continue;
          // A cell is as high as its row, and the skip link is for the keyboard.
          if (control.closest('[data-appearance="cell"], [data-slot="app-shell-skip-link"]')) continue;
          control.scrollIntoView({ block: 'center', inline: 'nearest' });
          const box = control.getBoundingClientRect();
          if (box.width === 0) continue;
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
          const outside = control.matches(inRow) ? row : around;
          const target =
            control.matches('button, a') && !control.matches(inRow) ? control : (control.closest(outside) ?? control);
          if (!target.contains(document.elementFromPoint(x, y))) continue;
          let clip = control.parentElement;
          while (clip && getComputedStyle(clip).overflowX === 'visible') clip = clip.parentElement;
          const edge = clip?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);

          /** How far the target goes in one direction. As far as anyone wants where something else ends it. */
          const reach = (dx: number, dy: number): number => {
            for (let step = 1; step < wanted; step += 1) {
              const [px, py] = [x + dx * step, y + dy * step];
              // A box ends just before its right and its bottom edge: a point on them is outside.
              if (px < edge.left || px >= edge.right || py < edge.top || py >= edge.bottom) return wanted;
              const hit = document.elementFromPoint(px, py);
              if (target.contains(hit)) continue;
              return hit?.closest(`${controls}, ${around}`) ? wanted : step - 1;
            }
            return wanted;
          };
          const width = reach(-1, 0) + reach(1, 0) + 1;
          const height = reach(0, -1) + reach(0, 1) + 1;
          // A point is less exact than a box.
          if (width < wanted - 1 || height < wanted - 1) {
            const name = control.getAttribute('aria-label') ?? control.textContent;
            result.push(`${control.dataset['slot']} "${name}" reaches ${width}x${height}`);
          }
        }
        return [...new Set(result)];
      }, selectors);
      expect(small, 'a finger misses').toEqual([]);
    });
  }

  test(`${design}: a settings row shows its whole number and does not cut its name on the smallest phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await open(page, '/kit/form-section/phone', { design });
    const faults = await page.evaluate(() => {
      const result: string[] = [];
      for (const field of document.querySelectorAll('[data-slot="field"]:has([data-slot="number-field"])')) {
        const label = field.querySelector('[data-slot="field-label"]')!;
        const rows = (): number => {
          const range = document.createRange();
          range.selectNodeContents(label);
          return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
        };
        if (rows() > label.textContent.split(' ').length) result.push(`${label.textContent}: a word is cut`);
        const frame = field.querySelector('[data-slot="field-frame"]')!.getBoundingClientRect();
        const unit = field.querySelector('[data-slot="number-field-unit"]')!.getBoundingClientRect();
        if (unit.right > frame.right) result.push(`${label.textContent}: the unit is cut`);
      }
      return result;
    });
    expect(faults).toEqual([]);
  });
}
