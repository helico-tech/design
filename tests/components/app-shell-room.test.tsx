import { ToolbarButton } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { icon, misplaced, renderShell, withShell } from '../support/app-shell';
import { designs } from '../support/designs';
import { settleSize, slot } from '../support/render';

/** What gives way first when a bar gets narrow. Apart from `app-shell.test.tsx`, because these take long and files run side by side. */
describe.each(designs)('Room in the bars of AppShell in $id', (design) => {
  test('keeps the name of the page whole, and moves actions into the menu', async () => {
    await page.viewport(390, 700);
    const title = '17:40 Sundholm';
    const screen = await renderShell(design, {
      title,
      // Without icons, so that they are wide in every design.
      actions: ['Print', 'Cancel crossing', 'Copy to tomorrow', 'Assign a berth', 'Tell passengers'].map((name) => (
        <ToolbarButton key={name}>{name}</ToolbarButton>
      )),
    });
    await expect.element(screen.getByRole('button', { name: 'More actions' })).toBeVisible();
    const heading = slot('app-shell-title');
    expect(heading.scrollWidth).toBeLessThanOrEqual(heading.clientWidth);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
  });

  test('never cuts the name of the page while there are actions that can go into the menu', async () => {
    await renderShell(design, {
      title: 'Orders',
      subtitle: undefined,
      actions: ['Undo', 'Redo', 'Outdent', 'Indent', 'Move up'].map((name) => (
        <ToolbarButton key={name} icon={icon}>
          {name}
        </ToolbarButton>
      )),
    });
    const title = slot('app-shell-title');
    const cut: number[] = [];
    // The steps are smaller than the border and the padding that a title can have.
    for (let width = 960; width >= 840; width -= 6) {
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await page.viewport(width, 700);
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await settleSize();
      const shown = document.querySelectorAll('[data-part="actions"] [data-action]:not([data-overflow])').length;
      if (shown > 0 && title.scrollWidth > title.clientWidth) cut.push(width);
    }
    expect(cut).toEqual([]);
  });

  test('makes room again when the font of the title comes late', async () => {
    await page.viewport(390, 700);
    await renderShell(design, {
      title: '17:40 Sundholm',
      subtitle: undefined,
      actions: ['Print', 'Copy', 'Berth'].map((name) => (
        <ToolbarButton key={name} icon={icon}>
          {name}
        </ToolbarButton>
      )),
    });
    await settleSize();
    const title = slot('app-shell-title');
    const hidden = (): number => document.querySelectorAll('[data-action][data-overflow]').length;
    const before = hidden();
    // Wider letters in a box that already has all the room it can get, as when the real font replaces another one.
    title.style.letterSpacing = '0.4em';
    document.fonts.dispatchEvent(new Event('loadingdone'));
    await settleSize();
    const after = hidden();
    await page.viewport(391, 700);
    await settleSize();
    expect(after).toBe(hidden());
    expect(after).toBeGreaterThanOrEqual(before);
  });

  // It waits for about 150 frames, and a busy browser draws only 15 in a second. A loop that is cut off goes on with the
  // window of the next test.
  test('the search gets smaller before a name is cut', { timeout: 60_000 }, async () => {
    const one = withShell(design, {
      regular: {
        contentBar: {
          controlSize: 'md',
          toolbarDisplay: 'icon',
          rows: [
            { start: ['title'], end: ['search', 'inspectorToggle', 'account'] },
            { start: ['views', 'sidebarToggle'], end: ['viewActions', 'actions'] },
          ],
        },
        omit: ['brand', 'breadcrumbs', 'history'],
      },
    });
    await renderShell(one, {
      title: '17:40 from Veldhaven to Lisse aan Zee, with a stop at Sundholm',
      subtitle: undefined,
    });
    const seen: { cut: boolean; search: number }[] = [];
    // Wide enough for this title in the design with the largest letters.
    for (let width = 2100; width >= 720; width -= 30) {
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await page.viewport(width, 700);
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await settleSize();
      const title = slot('app-shell-title');
      const search = document.querySelector('[data-part="search"]')?.getBoundingClientRect().width ?? 0;
      seen.push({ cut: title.scrollWidth > title.clientWidth, search });
    }
    const smallest = Math.min(...seen.map(({ search }) => search));
    expect(smallest).toBeGreaterThan(80);
    expect(seen[0]).toEqual({ cut: false, search: expect.any(Number) as number });
    expect(seen[0]?.search).toBeGreaterThan(smallest + 20);
    expect(seen.some(({ cut }) => cut)).toBe(true);
    for (const { cut, search } of seen) if (cut) expect(search).toBeLessThan(smallest + 1);
  });

  test('view options go into their menu before the views do', async () => {
    await page.viewport(390, 700);
    const words = withShell(design, {
      narrow: {
        contentBar: {
          controlSize: 'md',
          toolbarDisplay: 'label',
          rows: [
            { start: ['sidebarToggle', 'title'], end: ['actions', 'inspectorToggle'] },
            { start: ['views'], end: ['viewActions'] },
            { start: ['search'], end: ['account'] },
          ],
        },
        omit: ['brand', 'breadcrumbs', 'history'],
      },
    });
    const screen = await renderShell(words, {
      viewActions: ['Newest first', 'Only messages', 'Group by harbour', 'Show cancelled'].map((name) => (
        <ToolbarButton key={name} icon={icon}>
          {name}
        </ToolbarButton>
      )),
    });
    const options = screen.getByRole('toolbar', { name: 'View options' });
    await expect.element(options.getByRole('button', { name: 'More actions' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Plan' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Log' })).toBeVisible();
    await options.getByRole('button', { name: 'More actions' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'Show cancelled' })).toBeVisible();
    expect(misplaced()).toEqual([]);
  });
});
