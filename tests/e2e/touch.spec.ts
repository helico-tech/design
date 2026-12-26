import { designs, expect, open, pageIds, test } from './showcase';

/** On a phone a finger must hit every control: 44 px high and wide, or up to the next control. */
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
test.skip(({ browserName }) => browserName === 'webkit', 'only Chromium can say that the pointer is a finger');

const controls = ':is(button, a, input, [role="combobox"])[data-slot]';

for (const design of designs) {
  for (const id of [
    ...pageIds,
    'kit/button',
    'kit/icon-button',
    'kit/text-field',
    'kit/select',
    'kit/toolbar',
    'kit/sidebar',
  ]) {
    test(`${design}: ${id} can be used with a finger`, async ({ page }) => {
      await open(page, `/${id}`, { design });
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
      if (pageIds.includes(id)) await page.getByRole('button', { name: 'Show sidebar' }).tap();
      const small = await page.evaluate((all) => {
        const wanted = 44;
        const result: string[] = [];
        for (const control of document.querySelectorAll<HTMLElement>(all)) {
          if (control.closest('[data-overflow], [data-visually-hidden], [aria-hidden="true"]')) continue;
          // A cell is as high as its row, and the skip link is for the keyboard.
          if (control.closest('[data-appearance="cell"], [data-slot="app-shell-skip-link"]')) continue;
          control.scrollIntoView({ block: 'center', inline: 'nearest' });
          const box = control.getBoundingClientRect();
          if (box.width === 0) continue;
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
          // A press on the frame of a field goes to its input.
          const target = control.matches('input') ? (control.closest('[data-slot="text-field"]') ?? control) : control;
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
              return hit?.closest(`${all}, [data-slot="text-field"]`) ? wanted : step - 1;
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
      }, controls);
      expect(small, 'a finger misses').toEqual([]);
    });
  }
}
