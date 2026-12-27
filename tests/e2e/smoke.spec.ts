import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { components, designs, expect, open, pageIds, test } from './showcase';

const schemes = ['light', 'dark'] as const;

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = violations.flatMap(({ id, nodes }) =>
    nodes
      // Base UI gives its invisible focus guards a role in Safari only, because VoiceOver would step over them.
      .filter(({ html }) => !html.includes('data-base-ui-focus-guard'))
      .map(({ target, failureSummary }) => `${id}: ${target.flat().join(' ')}\n${failureSummary ?? ''}`),
  );
  expect(summary).toEqual([]);
}

for (const design of designs) {
  test.describe(design, () => {
    for (const scheme of schemes) {
      for (const id of pageIds) {
        test(`page ${id}, ${scheme}`, async ({ page }) => {
          await open(page, `/${id}`, { design, scheme });
          await expect(page.getByRole('main')).toBeVisible();
          await expect(page.locator('html')).toHaveAttribute('data-design', design);
          await expectAccessible(page);
        });
      }

      for (const { name } of components) {
        test(`kit ${name}, ${scheme}`, async ({ page }) => {
          await open(page, `/kit/${name}`, { design, scheme });
          await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
          await expectAccessible(page);
        });
      }
    }

    for (const { name } of components) {
      test(`kit ${name} does not make a phone scroll sideways`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 700 });
        await open(page, `/kit/${name}`, { design });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      });
    }

    for (const id of pageIds) {
      test(`page ${id} mirrors itself`, async ({ page }) => {
        await open(page, `/${id}`, { design, dir: 'rtl' });
        if (await page.locator('[data-slot="focus-shell"]').isVisible()) {
          // A page with one task has no sidebar. There the words above a field start at the right.
          const space = await page.evaluate(() => {
            const words = document.createRange();
            words.selectNodeContents(document.querySelector('[data-slot="field-label"]')!);
            const [inner, outer] = [words, document.querySelector('[data-slot="field"]')!].map((one) =>
              one.getBoundingClientRect(),
            );
            return { left: inner!.left - outer!.left, right: outer!.right - inner!.right };
          });
          expect(space.left).toBeGreaterThan(space.right + 40);
        } else if (await page.locator('[data-slot="site-shell"]').isVisible()) {
          // The website has a header in place of a sidebar: the name stands at the right and the buttons at the left.
          const brand = await page.locator('[data-slot="site-shell-brand"]').boundingBox();
          const actions = await page.locator('[data-slot="site-shell-actions"]').boundingBox();
          expect(brand!.x).toBeGreaterThan(640);
          expect(actions!.x + actions!.width).toBeLessThan(brand!.x);
        } else if ((await page.locator('[data-slot="sidebar"]').count()) === 0) {
          // A page that is only panes: the first column of its table, or the first line of its tree, starts at the right.
          const first = await page
            .locator('[data-slot="split-pane"]')
            .first()
            .locator(':is([role="columnheader"], [data-slot="tree-item"])')
            .first()
            .boundingBox();
          expect(first!.x + first!.width).toBeGreaterThan(1200);
        } else {
          const sidebar = await page.locator('[data-slot="sidebar"]').first().boundingBox();
          expect(sidebar?.x).toBeGreaterThan(640);
        }
        await expectAccessible(page);
      });

      test(`page ${id} cuts nothing off a table between a phone and a large screen`, async ({ page }) => {
        await open(page, `/${id}`, { design });
        /* oxlint-disable no-await-in-loop -- There is one window. */
        for (const width of [768, 860, 1024, 1100, 1280]) {
          await page.setViewportSize({ width, height: 800 });
          // The bars and the panels find their places in a few steps.
          await expect
            .poll(
              () =>
                page.evaluate(() =>
                  [...document.querySelectorAll('[data-slot="table"], [data-slot="meter-value"]')]
                    .filter((part) => part.scrollWidth > part.clientWidth + 1)
                    // One with many columns scrolls sideways, and the first stays in sight. Then nothing is cut off.
                    .filter(
                      (part) =>
                        !part.closest('[data-slot="data-table"]') ||
                        getComputedStyle(part).overflowX !== 'auto' ||
                        !part.querySelector('[data-row-header][data-frozen]'),
                    )
                    .map((part) => part.getAttribute('data-slot')),
                ),
              { message: `${width} px` },
            )
            .toEqual([]);
        }
        /* oxlint-enable no-await-in-loop */
      });

      for (const width of [320, 390, 860]) {
        test(`page ${id} fits in ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 700 });
          await open(page, `/${id}`, { design });
          const cut = await page.evaluate(() => {
            const main = document.querySelector('main');
            return {
              page: document.documentElement.scrollWidth - innerWidth,
              main: (main?.scrollWidth ?? 0) - (main?.clientWidth ?? 0),
              // Every control in the bars must be on the screen.
              controls: [...document.querySelectorAll('[data-slot="app-shell-bar"] :is(button, a, input)')]
                .filter((control) => {
                  const box = control.getBoundingClientRect();
                  return box.width > 0 && (box.left < 0 || box.right > innerWidth + 0.5);
                })
                .map((control) => control.getAttribute('aria-label') ?? control.textContent),
            };
          });
          expect(cut).toEqual({ page: 0, main: 0, controls: [] });
          await expectAccessible(page);
        });
      }
    }

    test('home', async ({ page }) => {
      await open(page, '/', { design, embed: false });
      await expectAccessible(page);
    });

    test('all components', async ({ page }) => {
      await open(page, '/kit', { design, embed: false });
      await expect(page.getByRole('navigation', { name: 'Components' }).getByRole('link')).toHaveCount(
        components.length,
      );
      await expectAccessible(page);
    });

    test('the page of a component is as long as what it shows, and goes to each part', async ({ page }) => {
      await open(page, '/kit/separator', { design, embed: false });
      const length = await page.evaluate(() => document.querySelector('.kit')?.scrollHeight ?? 0);
      // The list of all components beside it is much longer than this.
      expect(length).toBeLessThan(1400);
      await open(page, '/kit/table', { design, embed: false });
      const last = page.locator('.kit-panel > h3').last();
      await expect(last).not.toBeInViewport();
      await page
        .getByRole('navigation', { name: 'On this page' })
        .getByRole('button', { name: (await last.textContent()) ?? '', exact: true })
        .click();
      await expect(last).toBeInViewport();
      await expectAccessible(page);
    });

    test('compare', async ({ page }) => {
      await open(page, '/compare', { design, embed: false });
      await expect(page.locator('iframe')).toHaveCount(designs.length);
    });
  });
}

test('an open list in a frame does not scroll the pages around it', async ({ page }) => {
  await open(page, '/compare', { page: 'kit/select', design: designs[0] ?? '', embed: false });
  for (const frame of page.frames().filter((one) => one.url().includes('/kit/select/'))) {
    // oxlint-disable-next-line no-await-in-loop -- There are only a few, and an error should name the first one.
    await frame.locator('[data-slot="select-item"][data-selected]').waitFor();
  }
  const scrolled = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLIFrameElement>('.small-window iframe')].map(
      (frame) => frame.contentWindow?.scrollY,
    ),
  );
  expect(scrolled).toEqual(designs.map(() => 0));
});

test('a press with a key or the middle button anywhere in a row opens one tab', async ({ page, context }) => {
  await open(page, '/kit/table', { design: designs[0] ?? '' });
  const table = page.getByRole('table', { name: 'Überfahrten' });
  const row = table.getByRole('row').filter({ hasText: '17:40' });
  const words = row.getByRole('cell').first();
  /* oxlint-disable no-await-in-loop -- One tab after the other. */
  for (const how of [{ modifiers: ['ControlOrMeta' as const] }, { button: 'middle' as const }]) {
    const opened = context.waitForEvent('page');
    await words.click({ ...how, position: { x: 4, y: 4 } });
    const tab = await opened;
    await expect(tab).toHaveURL(/#1740-sundholm$/);
    expect(context.pages()).toHaveLength(2);
    await tab.close();
  }
  /* oxlint-enable no-await-in-loop */
  await expect(page).not.toHaveURL(/#/);
});

test('a page loads the styles of one design', async ({ page }) => {
  const [first = '', second = ''] = designs;
  const loaded = async (): Promise<string[]> => {
    const css = await page.evaluate(() =>
      [...document.styleSheets].flatMap((sheet) => Array.from(sheet.cssRules, (rule) => rule.cssText)).join(''),
    );
    const names = css.matchAll(/\[data-design=["']?([\w-]+)["']?\]/g);
    return [...new Set(Array.from(names, ([, name = '']) => name))].toSorted();
  };
  await open(page, '/departures', { design: second });
  expect(await loaded()).toEqual([second]);
  // One that shows them inside each other has them all.
  await open(page, '/kit/design-root/nested', { design: first });
  await expect(page.getByRole('button', { name: 'Save' }).first()).toBeVisible();
  expect(await loaded()).toEqual([...designs].toSorted());
});

test('the switcher changes the design and keeps the page', async ({ page }) => {
  const [first = '', second = ''] = designs;
  await open(page, '/kit/button', { design: first, embed: false });
  await page.getByRole('combobox', { name: 'Design' }).click();
  await page.getByRole('option').nth(1).click();
  await expect(page.locator('html')).toHaveAttribute('data-design', second);
  expect(new URL(page.url()).searchParams.get('design')).toBe(second);
  // The new design loads its font now, and a reload in the middle of that is a failed request in the console.
  await page.evaluate(async () => {
    document.body.getBoundingClientRect();
    await document.fonts.ready;
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-design', second);
  await page.getByRole('combobox', { name: 'Direction' }).click();
  await page.getByRole('option', { name: 'Right to left' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('the policy for styles is strict', async ({ page }) => {
  await open(page, '/', { design: designs[0] ?? '', embed: false });
  const policy = page.locator('meta[http-equiv="Content-Security-Policy"]');
  await expect(policy).toHaveAttribute('content', /style-src 'self';/);
  await expect(page.locator('style')).toHaveCount(0);
});
