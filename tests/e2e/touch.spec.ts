import type { Page } from '@playwright/test';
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

interface Point {
  x: number;
  y: number;
}

/** A real finger: Chromium makes the scrolling, the presses and the events of it, as on a phone. */
async function finger(page: Page): Promise<{ down: Finger; move: Finger; up: () => Promise<void> }> {
  const session = await page.context().newCDPSession(page);
  const send =
    (type: 'touchMove' | 'touchStart'): Finger =>
    async (point) => {
      await session.send('Input.dispatchTouchEvent', { type, touchPoints: [point] });
    };
  return {
    down: send('touchStart'),
    move: send('touchMove'),
    up: async () => {
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
  };
}
type Finger = (point: Point) => Promise<void>;

/** Pulls slowly enough that it is no throw: only the distance counts. */
async function pull(page: Page, { x, y }: Point, by: Point): Promise<void> {
  const { down, move, up } = await finger(page);
  await down({ x, y });
  for (let step = 1; step <= 10; step += 1) {
    /* oxlint-disable no-await-in-loop -- One movement after the other. */
    await page.waitForTimeout(16);
    await move({ x: x + (by.x * step) / 10, y: y + (by.y * step) / 10 });
    /* oxlint-enable no-await-in-loop */
  }
  await up();
}

async function middleOf(page: Page, selector: string): Promise<Point> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not in the page.`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

for (const design of designs) {
  test(`${design}: a finger pulls a sheet away, and scrolls what is in it`, async ({ page }) => {
    await open(page, '/kit/drawer/end', { design });
    const [drawer, body] = [page.locator('[data-slot="drawer"]'), page.locator('[data-slot="drawer-body"]')];
    await expect(drawer).toHaveAttribute('data-side', 'bottom');
    // A long text, or there is nothing to scroll in some designs.
    await body.evaluate((element) => {
      for (let line = 0; line < 60; line += 1)
        element.append(Object.assign(document.createElement('p'), { textContent: `Line ${line}` }));
    });
    const middle = await middleOf(page, '[data-slot="drawer-body"]');
    await pull(page, middle, { x: 0, y: -200 });
    await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
    await expect(drawer).toBeVisible();
    // Down again inside the text scrolls it back, and does not close it.
    await pull(page, middle, { x: 0, y: 40 });
    await expect(drawer).toBeVisible();
    // A small pull at the title is a mistake, and a large one closes it.
    const title = await middleOf(page, '[data-slot="drawer-title"]');
    const before = (await drawer.boundingBox())!.y;
    await pull(page, title, { x: 0, y: 12 });
    await expect.poll(async () => Math.round((await drawer.boundingBox())!.y)).toBe(Math.round(before));
    await pull(page, title, { x: 0, y: 600 });
    await expect(drawer).toHaveCount(0);
  });

  test(`${design}: a finger cannot pull a sheet away that must be answered`, async ({ page }) => {
    await open(page, '/kit/drawer/fixed', { design });
    const drawer = page.locator('[data-slot="drawer"]');
    const before = (await drawer.boundingBox())!.y;
    await page.getByRole('textbox', { name: 'Kapitän' }).fill('Bram');
    await pull(page, await middleOf(page, '[data-slot="drawer-title"]'), { x: 0, y: 400 });
    await expect.poll(async () => Math.round((await drawer.boundingBox())!.y)).toBe(Math.round(before));
    await expect(page.getByRole('textbox', { name: 'Kapitän' })).toHaveValue('Bram');
  });

  test(`${design}: a finger pulls a message away`, async ({ page }) => {
    await open(page, '/kit/toast/tones', { design });
    const toasts = page.locator('[data-slot="toast"]');
    await expect(toasts).toHaveCount(5);
    const title = page.getByText('Manifest sent', { exact: true });
    const box = (await title.boundingBox())!;
    await pull(page, { x: box.x + 10, y: box.y + box.height / 2 }, { x: 150, y: 0 });
    await expect(toasts).toHaveCount(4);
    await expect(title).toHaveCount(0);
  });

  test(`${design}: a finger presses for an explanation, and holds for a menu`, async ({ page }) => {
    await open(page, '/kit/info-tip', { design });
    await page.getByRole('button', { name: 'About Berth' }).last().tap();
    await expect(page.getByRole('dialog', { name: 'About Berth' })).toBeVisible();

    await open(page, '/kit/context-menu', { design });
    const part = page.locator('[data-slot="context-menu"]');
    await part.scrollIntoViewIfNeeded();
    const place = await middleOf(page, '[data-slot="context-menu"]');
    const { down, up } = await finger(page);
    await down(place);
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await up();
    await page.waitForTimeout(300);
    await expect(menu).toBeVisible();
    await page.getByRole('menuitem', { name: 'Open' }).tap();
    await expect(menu).toHaveCount(0);
    // A short press is for what is in the part.
    await page.touchscreen.tap(place.x, place.y);
    await page.waitForTimeout(700);
    await expect(menu).toHaveCount(0);
  });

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
      // Their places are on the page itself.
      const isWhole = ['back-office', 'mail'].includes(id);
      // A page with one task has no sidebar.
      const isTask = await page.locator('main[data-slot="focus-shell"], [data-slot="focus-shell"] main').count();
      // The menu of a website lies over the page, so there the page itself is what a finger has to use.
      const isSite = await page.locator('[data-slot="site-shell"]').count();
      if (pageIds.includes(id) && !isWhole && isTask + isSite === 0) {
        await page.getByRole('button', { name: 'Show sidebar' }).tap();
      }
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
          // A link in a sentence is as high as its line: there the words around it need their place (WCAG 2.5.8).
          const isInSentence = [...(control.parentElement?.childNodes ?? [])].some(
            (one) => one.nodeType === Node.TEXT_NODE && one.textContent?.trim(),
          );
          if (control.matches('[data-slot="link"]') && isInSentence) continue;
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

  for (const width of [390, 320]) {
    test(`${design}: seven steps stand in one row on a phone of ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await open(page, '/kit/steps/phone', { design });
      const { rows, narrow, wide } = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('[data-slot="steps-step"]')].map((one) =>
          one.getBoundingClientRect(),
        );
        return {
          rows: new Set(boxes.map(({ top }) => Math.round(top))).size,
          narrow: Math.min(...boxes.map((box) => box.width)),
          wide: document.documentElement.scrollWidth,
        };
      });
      expect(rows).toBe(1);
      expect(wide).toBeLessThanOrEqual(width);
      // The scene has more air at its sides than a page, so this is less than the 44 px of a finger.
      expect(narrow).toBeGreaterThanOrEqual(width === 390 ? 40 : 28);
    });
  }
}
