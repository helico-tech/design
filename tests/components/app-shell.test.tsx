import {
  AppShell,
  type AppShellProps,
  Button,
  defineDesign,
  type DesignDefinition,
  type DesignOptions,
  DesignProvider,
  type ShellLayout,
  type ShellPart,
  shellParts,
  Sidebar,
  SidebarItem,
  SidebarSection,
  TextField,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { designs, packagedDesigns } from '../support/designs';
import { isInSight, pressTab, renderIn, settle, settleSize, slot, slots } from '../support/render';

const icon = <svg viewBox="0 0 24 24" />;
const everything: AppShellProps = {
  product: { name: 'Veldhaven Ferries', icon },
  title: 'Departures',
  subtitle: '6 today',
  breadcrumbs: [{ label: 'Harbour', href: '#harbour' }, { label: 'Departures' }],
  sidebar: (
    <Sidebar label="Main">
      <SidebarSection>
        <SidebarItem href="#departures" icon={icon} selected>
          Departures
        </SidebarItem>
        <SidebarItem href="#ships" icon={icon}>
          Ships
        </SidebarItem>
      </SidebarSection>
    </Sidebar>
  ),
  actions: <ToolbarButton icon={icon}>Add crossing</ToolbarButton>,
  views: (
    <Toolbar label="Views">
      <ToolbarButton pressed>Plan</ToolbarButton>
      <ToolbarButton pressed={false}>Log</ToolbarButton>
    </Toolbar>
  ),
  viewActions: <ToolbarButton icon={icon}>Filter</ToolbarButton>,
  search: <TextField type="search" aria-label="Search" />,
  account: <span>Ines</span>,
  history: { onBack: () => {} },
  inspector: <p>Tij, 140 cars</p>,
  inspectorTitle: 'Crossing',
  children: <p>Timetable</p>,
};

const partsOf = (layout: ShellLayout): ShellPart[] =>
  Object.values(layout)
    .flatMap((region: ShellLayout[keyof ShellLayout]) => (region && 'rows' in region ? region.rows : []))
    .flatMap(({ start, center, end }) => [start, center, end].flatMap((parts) => parts ?? []));
const shownParts = (): string[] => slots('app-shell-part').map((part) => part.dataset['part'] ?? '');
const pane = (name: 'inspector' | 'sidebar'): HTMLElement | null =>
  document.querySelector(`[data-slot="app-shell-pane"][data-pane="${name}"]`);

/** The same design with another frame. */
const withShell = (design: DesignDefinition, appShell: Partial<DesignOptions['appShell']>): DesignDefinition =>
  defineDesign({ ...design, options: { ...design.options, appShell: { ...design.options.appShell, ...appShell } } });
const allParts = shellParts.toSorted();

/** Parts and controls of one row that lie on each other, and controls in the bars that are not on the screen. */
function misplaced(): string[] {
  const problems: string[] = [];
  for (const row of slots('app-shell-row')) {
    // Controls too: a part can have room of its own while what is in it sticks out.
    for (const selector of ['[data-slot="app-shell-part"]', ':is(a, button)']) {
      const things = [...row.querySelectorAll<HTMLElement>(selector)]
        .map((thing) => ({
          name: thing.dataset['part'] ?? thing.getAttribute('aria-label') ?? thing.textContent,
          box: thing.getBoundingClientRect(),
        }))
        .filter(({ box }) => box.width > 0);
      for (const [index, { name, box }] of things.entries()) {
        for (const other of things.slice(index + 1)) {
          const shared = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
          if (shared > 0.5) problems.push(`${name} lies on ${other.name}`);
        }
      }
    }
  }
  for (const control of document.querySelectorAll('[data-slot="app-shell-bar"] :is(button, a, input)')) {
    const { left, right, width } = control.getBoundingClientRect();
    if (width > 0 && (left < -0.5 || right > innerWidth + 0.5))
      problems.push(`${control.getAttribute('aria-label') ?? control.textContent} is outside the screen`);
  }
  return problems;
}

/** Whether an element shows its whole text. `scrollWidth` is a whole number, and an ellipsis comes with less. */
function showsAllWords(element: Element): boolean {
  const words = document.createRange();
  words.selectNodeContents(element);
  const { paddingLeft, paddingRight } = getComputedStyle(element);
  const room = element.getBoundingClientRect().width - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
  return words.getBoundingClientRect().width <= room + 0.02;
}
const visible = (elements: readonly Element[]): Element[] =>
  elements.filter((element) => element.getBoundingClientRect().width > 0);

const renderShell = (design: DesignDefinition, props: Partial<AppShellProps> = {}) =>
  renderIn(design, <AppShell {...everything} {...props} />, { root: true });

describe.each(designs)('AppShell in $id', (design) => {
  test('puts every part in the place that the design chose, and nothing twice', async () => {
    const screen = await renderShell(design);
    expect(shownParts().toSorted()).toEqual(partsOf(design.options.appShell.regular).toSorted());
    await expect.element(screen.getByRole('main').getByText('Timetable')).toBeVisible();
    await expect.element(screen.getByRole('heading', { level: 1, name: 'Departures' })).toBeVisible();
    await expect.element(screen.getByRole('toolbar', { name: 'Departures' })).toBeVisible();
    await expect.element(screen.getByRole('navigation', { name: 'Main' })).toBeVisible();
    // The frame fills the window and the page itself never scrolls.
    expect(slot('app-shell').getBoundingClientRect().height).toBe(innerHeight);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(innerHeight);
  });

  test('keeps every part of the regular layout when there is no sidebar to see', async () => {
    const { regular, closed } = design.options.appShell;
    // A closed sidebar that stays as a strip of icons keeps its own parts.
    const hidden = withShell(design, { collapsedSidebar: 'hidden' });
    await renderShell(hidden, { defaultSidebarOpen: false });
    expect(shownParts().toSorted()).toEqual(partsOf(closed ?? regular).toSorted());
    const onSidebar = slots('app-shell-part').filter((part) => part.closest('[inert]'));
    expect(onSidebar).toEqual([]);
  });

  test('makes a bar for the parts of the sidebar when the design has none', async () => {
    const bare = withShell(design, {
      collapsedSidebar: 'hidden',
      closed: null,
      regular: {
        sidebarBar: {
          controlSize: 'sm',
          toolbarDisplay: 'icon',
          rows: [{ start: ['brand', 'sidebarToggle'] }, { start: ['search'] }],
        },
        sidebarFooter: { controlSize: 'sm', toolbarDisplay: 'icon', rows: [{ start: ['account'] }] },
        pageHeader: {
          controlSize: 'md',
          toolbarDisplay: 'label',
          rows: [
            { start: ['history', 'breadcrumbs'], end: ['inspectorToggle'] },
            { start: ['title'], end: ['actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
        },
        omit: [],
      },
    });
    const screen = await renderShell(bare);
    expect(shownParts().toSorted()).toEqual(allParts);
    await screen.getByRole('button', { name: 'Hide sidebar' }).click();
    await expect.element(screen.getByRole('button', { name: 'Show sidebar' })).toHaveFocus();
    expect(shownParts().toSorted()).toEqual(allParts);
    const bar = slots('app-shell-bar').find(({ dataset }) => dataset['region'] === 'contentBar');
    expect(bar?.querySelectorAll('[data-slot="app-shell-part"]')).toHaveLength(4);
    await expect.element(screen.getByText('Ines')).toBeVisible();
  });

  test.each(['ltr', 'rtl'] as const)('has room for three rows in the bar on a phone, %s', async (direction) => {
    await page.viewport(390, 700);
    const three = withShell(design, {
      narrow: {
        contentBar: {
          controlSize: 'lg',
          toolbarDisplay: 'primaryLabel',
          rows: [
            { start: ['sidebarToggle', 'title'], end: ['actions', 'inspectorToggle'] },
            { start: ['views'], end: ['viewActions'] },
            { start: ['search'], end: ['account'] },
          ],
        },
        omit: ['brand', 'breadcrumbs', 'history'],
      },
    });
    const screen = await renderIn(three, <AppShell {...everything} />, { root: true, direction });
    await expect.poll(() => slots('app-shell-row')).toHaveLength(3);
    const tops = slots('app-shell-row').map((row) => row.getBoundingClientRect());
    expect(tops[1]?.top).toBeGreaterThanOrEqual(tops[0]?.bottom ?? Infinity);
    expect(tops[2]?.top).toBeGreaterThanOrEqual(tops[1]?.bottom ?? Infinity);
    const left = (name: string): number => screen.getByRole('button', { name }).element().getBoundingClientRect().left;
    expect(left('Plan') < left('Filter')).toBe(direction === 'ltr');
    expect(misplaced()).toEqual([]);
  });

  test.each([390, 320])('on a phone a page without a sidebar keeps its title, %i px', async (width) => {
    await page.viewport(width, 700);
    await renderShell(design, {
      sidebar: undefined,
      history: { onBack: () => {}, onForward: () => {} },
      account: <Button variant="ghost">Ines Achterberg</Button>,
      actions: (
        <>
          <ToolbarButton icon={icon}>Print</ToolbarButton>
          <ToolbarButton icon={icon}>Cancel crossing</ToolbarButton>
          <ToolbarButton icon={icon}>Copy to tomorrow</ToolbarButton>
          <ToolbarButton icon={icon}>Assign a berth</ToolbarButton>
          <ToolbarButton icon={icon} primary>
            Add crossing
          </ToolbarButton>
        </>
      ),
    });
    await expect.poll(() => slot('app-shell').hasAttribute('data-narrow')).toBe(true);
    await settleSize();
    expect(shownParts()).toContain('account');
    expect(misplaced()).toEqual([]);
    expect(showsAllWords(slot('app-shell-title'))).toBe(true);
    // As a sign without words, or in the menu. Never without a name.
    await expect.element(page.getByRole('button', { name: /Add crossing|More actions/ }).first()).toBeVisible();
  });

  test('a path without room shows the whole name of the level above when there is room for that', async () => {
    const above = ['Veldhaven and Lisse aan Zee United Ferries', 'Winter timetable for passengers and cars'];
    const long = [...above, ...above, ...above].map((label) => ({ label, href: '#up' }));
    await renderShell(design, {
      title: 'Ships',
      subtitle: undefined,
      breadcrumbs: [...long, { label: 'Fleet', href: '#fleet' }, { label: 'Ships' }],
    });
    await expect.poll(() => slot('breadcrumbs').hasAttribute('data-collapsed')).toBe(true);
    const [back, ...rest] = visible(slots('breadcrumbs-link'));
    expect(rest).toEqual([]);
    expect(back?.textContent).toBe('Fleet');
    expect(showsAllWords(back!)).toBe(true);
    expect(misplaced()).toEqual([]);
  });

  test('the open view stays in sight, and the others go into the menu', async () => {
    const names = ['Plan', 'Timeline', 'Map', 'Berths', 'Crew', 'Cargo', 'Weather', 'Log'];
    const at = (open: string): React.ReactElement => (
      <DesignProvider design={design} root>
        <AppShell
          {...everything}
          views={
            <Toolbar label="Views">
              {names.map((name) => (
                <ToolbarButton key={name} pressed={name === open}>
                  {name}
                </ToolbarButton>
              ))}
            </Toolbar>
          }
        />
      </DesignProvider>
    );
    const screen = await render(at('Log'));
    const views = screen.getByRole('toolbar', { name: 'Views' });
    for (const width of [1200, 860, 390, 320]) {
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await page.viewport(width, 700);
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await settleSize();
      expect(views.getByRole('button', { name: 'Log' }).all(), `at ${width} px`).toHaveLength(1);
      expect(misplaced()).toEqual([]);
    }
    // The menu is needed here. A view that is chosen in it comes out of it.
    await expect.element(views.getByRole('button', { name: 'More actions' })).toBeVisible();
    expect(views.getByRole('button', { name: 'Weather' }).all()).toHaveLength(0);
    await screen.rerender(at('Weather'));
    await expect.element(views.getByRole('button', { name: 'Weather' })).toBeVisible();
    expect(views.getByRole('button', { name: 'Log' }).all()).toHaveLength(0);
  });

  test('the panes stay inside the window when the page is mirrored', async () => {
    await renderIn(design, <AppShell {...everything} defaultInspectorOpen />, { root: true, direction: 'rtl' });
    for (const name of ['sidebar', 'inspector'] as const) {
      const { left, right } = pane(name)!.getBoundingClientRect();
      expect(left, name).toBeGreaterThanOrEqual(0);
      expect(right, name).toBeLessThanOrEqual(innerWidth);
    }
    expect(pane('inspector')!.getBoundingClientRect().right).toBeLessThanOrEqual(
      pane('sidebar')!.getBoundingClientRect().left,
    );
  });

  test('actions beside a title in the middle go into the menu, and never over the title', async () => {
    await page.viewport(390, 700);
    const middle = withShell(design, {
      narrow: {
        contentBar: {
          controlSize: 'md',
          toolbarDisplay: 'icon',
          rows: [
            { start: ['sidebarToggle'], center: ['title'], end: ['actions', 'inspectorToggle'] },
            { start: ['views'], end: ['viewActions', 'search', 'account'] },
          ],
        },
        omit: ['brand', 'breadcrumbs', 'history'],
      },
    });
    const actions = ['Print', 'Copy to tomorrow', 'Assign a berth', 'Cancel crossing', 'Add crossing'].map((name) => (
      <ToolbarButton key={name} icon={icon}>
        {name}
      </ToolbarButton>
    ));
    const screen = await renderIn(
      middle,
      <AppShell {...everything} title="17:40 Sundholm" subtitle={undefined} actions={actions} />,
      { root: true },
    );
    await expect.element(screen.getByRole('main')).toBeVisible();
    await settleSize();
    expect(misplaced()).toEqual([]);
  });

  test('finds a place for everything at any width, and the same one from both sides', async () => {
    const otherActions = ['Print', 'Cancel crossing', 'Copy to tomorrow', 'Assign a berth'];
    const screen = await renderShell(design, {
      title: '17:40 Sundholm',
      breadcrumbs: [
        { label: 'Veldhaven Ferries', href: '#home' },
        { label: 'Saturday 26 December', href: '#today' },
        { label: '17:40 Sundholm' },
      ],
      actions: (
        <>
          {otherActions.map((name) => (
            <ToolbarButton key={name} icon={icon}>
              {name}
            </ToolbarButton>
          ))}
          <ToolbarButton icon={icon} primary>
            Add crossing
          </ToolbarButton>
        </>
      ),
    });
    await expect.element(screen.getByRole('main')).toBeVisible();
    const seen = async (width: number): Promise<string[]> => {
      await page.viewport(width, 700);
      await expect.poll(() => slot('app-shell').hasAttribute('data-narrow')).toBe(width < 700);
      await expect.poll(() => innerWidth).toBe(width);
      await settleSize();
      expect(misplaced(), `at ${width} px`).toEqual([]);
      const names = visible([...document.querySelectorAll('[data-slot="app-shell-bar"] :is(button, a, input)')]).map(
        (control) => control.getAttribute('aria-label') ?? control.textContent ?? '',
      );
      // The title is the last to give way, and the main action the last of the actions.
      const others = otherActions.filter((name) => names.includes(name));
      if (others.length > 0) expect(showsAllWords(slot('app-shell-title')), `the title at ${width} px`).toBe(true);
      return names;
    };
    const widths = [1600, 1200, 1000, 860, 760, 730, 700, 600, 390, 320];
    const down: string[][] = [];
    const up: string[][] = [];
    // oxlint-disable-next-line no-await-in-loop -- There is one window.
    for (const width of widths) down.push(await seen(width));
    // oxlint-disable-next-line no-await-in-loop -- There is one window.
    for (const width of widths.toReversed()) up.unshift(await seen(width));
    expect(up).toEqual(down);
    // On a phone the way back can be read.
    await seen(390);
    const back = visible(slots('breadcrumbs-link')).at(-1);
    if (back) {
      expect(back.textContent).toBe('Saturday 26 December');
      expect(showsAllWords(back)).toBe(true);
    }
    // Also on the smallest phone the main action needs no menu. The bare design of the tests puts too much in one row.
    if (packagedDesigns.includes(design)) expect(down.at(-1)).toContain('Add crossing');
    expect(down[0]).toEqual(expect.arrayContaining(['Cancel crossing', 'Add crossing', 'Plan', 'Log', 'Filter']));
  });

  test.each(['full', 'parents'] as const)('says once which page is open, with the path "%s"', async (breadcrumbs) => {
    const one = withShell(design, { breadcrumbs, regular: { ...design.options.appShell.regular } });
    const outsideSidebar = (): Element[] =>
      [...document.querySelectorAll('[aria-current="page"]')].filter(
        (element) => !element.closest('nav[aria-label="Main"]'),
      );
    const screen = await renderShell(one);
    expect(outsideSidebar().map((element) => element.textContent)).toEqual(['Departures']);
    expect(slots('breadcrumbs-item').map((item) => item.textContent)).toEqual(
      breadcrumbs === 'full' ? ['Harbour', 'Departures'] : ['Harbour'],
    );
    await screen.rerender(
      <DesignProvider design={one} root>
        <AppShell {...everything} breadcrumbs={[{ label: 'Departures' }]} />
      </DesignProvider>,
    );
    expect(outsideSidebar().map((element) => element.textContent)).toEqual(['Departures']);
    expect(slots('breadcrumbs')).toHaveLength(breadcrumbs === 'full' ? 1 : 0);
  });

  test('cuts a long name of the product, and keeps its mark', async () => {
    const branded = withShell(design, {
      regular: {
        contentBar: {
          controlSize: 'md',
          toolbarDisplay: 'icon',
          rows: [
            { start: ['brand'], end: ['sidebarToggle', 'actions', 'inspectorToggle', 'account'] },
            { start: ['title'], end: ['search'] },
            { start: ['views'], end: ['viewActions'] },
          ],
        },
        omit: ['breadcrumbs', 'history'],
      },
    });
    await renderShell(branded, { product: { name: 'Veldhaven and Lisse aan Zee United Ferries '.repeat(5), icon } });
    const name = slot('app-shell-brand-name');
    expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    expect(getComputedStyle(name).textOverflow).toBe('ellipsis');
    expect(slot('app-shell-brand-icon').getBoundingClientRect().width).toBeGreaterThan(10);
    expect(misplaced()).toEqual([]);
  });

  test.each([
    { width: 600, narrow: true },
    { width: 900, narrow: false },
  ])('a drawer says whether its frame is narrow, at $width px', async ({ width, narrow }) => {
    await page.viewport(width, 700);
    const screen = await renderShell(design);
    await screen.getByRole('button', { name: 'Show details' }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Crossing' })).toBeVisible();
    for (const name of ['app-shell', 'app-shell-drawer', 'app-shell-drawer-backdrop'])
      expect(slot(name).hasAttribute('data-narrow'), name).toBe(narrow);
  });

  test('names that hide what does not fit keep the tails of their letters', async () => {
    await page.viewport(900, 700);
    const screen = await renderShell(design, { title: 'Ships of Oosterbaai', inspectorTitle: 'Crossing by ferry' });
    await screen.getByRole('button', { name: 'Show details' }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Crossing by ferry' })).toBeVisible();
    for (const name of slots('app-shell-title').concat(slots('app-shell-drawer-title')))
      expect(name.scrollHeight, name.dataset['slot']).toBeLessThanOrEqual(name.clientHeight);
  });

  test('a strip of icons still says what is late and what is cancelled', async () => {
    const rail = withShell(design, { collapsedSidebar: 'rail' });
    const screen = await renderShell(rail, {
      defaultSidebarOpen: false,
      sidebar: (
        <Sidebar label="Main">
          <SidebarSection>
            <SidebarItem href="#sundholm" icon={icon} tone="warning" badge="+35">
              17:40 Sundholm
            </SidebarItem>
            <SidebarItem href="#krakvik" icon={icon} tone="danger" struck="Cancelled">
              19:05 Kråkvik
            </SidebarItem>
          </SidebarSection>
        </Sidebar>
      ),
    });
    await expect.element(screen.getByRole('link', { name: '17:40 Sundholm +35', exact: true })).toBeVisible();
    await screen.getByRole('link', { name: /^17:40/ }).hover();
    // A Mac waits longer than the tests do.
    const tooltips = (): string[] => slots('tooltip').map((tooltip) => tooltip.textContent);
    await expect.poll(tooltips, { timeout: 3000 }).toContain('17:40 Sundholm, +35');
    const cancelled = screen.getByRole('link', { name: '19:05 Kråkvik Cancelled', exact: true });
    await cancelled.hover();
    await expect.poll(tooltips, { timeout: 3000 }).toContain('19:05 Kråkvik, Cancelled');
  });

  test('leaves out what the page does not give', async () => {
    await renderIn(
      design,
      <AppShell product={everything.product} title="Departures">
        Timetable
      </AppShell>,
    );
    expect(shownParts().filter((part) => part !== 'brand' && part !== 'title')).toEqual([]);
    expect(slots('app-shell-pane')).toHaveLength(0);
  });

  test('jumps over the navigation to the content', async () => {
    const screen = await renderShell(design);
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(isInSight(skip.element())).toBe(false);
    await pressTab();
    await expect.element(skip).toHaveFocus();
    await expect.poll(() => isInSight(skip.element())).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('main')).toHaveFocus();
  });

  test('closes the sidebar as the design wants it, and keeps the focus on the button', async () => {
    const onSidebarOpenChange = vi.fn();
    const screen = await renderShell(design, { onSidebarOpenChange });
    screen.getByRole('button', { name: 'Hide sidebar' }).element().focus();
    await userEvent.keyboard('{Enter}');
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(false);
    const show = screen.getByRole('button', { name: 'Show sidebar' });
    await expect.element(show).toHaveFocus();
    await expect.element(show).toHaveAttribute('aria-expanded', 'false');
    const ships = document.querySelector('a[href="#ships"]');
    if (design.options.appShell.collapsedSidebar === 'rail') {
      expect(pane('sidebar')?.dataset['state']).toBe('rail');
      // Only the icon shows, so the name comes in a tooltip and stays there for screen readers.
      await screen.getByRole('link', { name: 'Ships' }).hover();
      await expect.poll(() => slots('tooltip').map((tooltip) => tooltip.textContent)).toContain('Ships');
    } else {
      expect(pane('sidebar')?.dataset['state']).toBe('closed');
      expect(ships?.closest('[inert]')).not.toBeNull();
    }
    await userEvent.keyboard('{Enter}');
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(true);
    await expect.element(screen.getByRole('button', { name: 'Hide sidebar' })).toHaveFocus();
  });

  test('follows the parent when the panes are controlled', async () => {
    const onSidebarOpenChange = vi.fn();
    const screen = await renderShell(design, { sidebarOpen: true, onSidebarOpenChange });
    await screen.getByRole('button', { name: 'Hide sidebar' }).click();
    expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(pane('sidebar')?.dataset['state']).toBe('open');
  });

  test('opens the inspector beside the content', async () => {
    const onInspectorOpenChange = vi.fn();
    const screen = await renderShell(design, { onInspectorOpenChange });
    expect(pane('inspector')?.inert).toBe(true);
    const before = slot('app-shell-main').getBoundingClientRect().width;
    await screen.getByRole('button', { name: 'Show details' }).click();
    expect(onInspectorOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    await expect.element(screen.getByRole('complementary', { name: 'Crossing' })).toBeVisible();
    await expect.poll(() => slot('app-shell-main').getBoundingClientRect().width).toBeLessThan(before);
    await expect.element(screen.getByRole('button', { name: 'Hide details' })).toHaveAttribute('aria-expanded', 'true');
  });

  test.each(['ltr', 'rtl'] as const)('resizes the sidebar with keys and pointer, %s', async (direction) => {
    const screen = await renderIn(design, <AppShell {...everything} />, { root: true, direction });
    const [min, max] = design.options.appShell.sidebarRange;
    const width = (): number => Math.round(pane('sidebar')?.getBoundingClientRect().width ?? 0);
    const resizer = screen.getByRole('separator', { name: 'Resize sidebar' });
    const start = width();
    await expect.element(resizer).toHaveAttribute('aria-valuenow', String(start));
    resizer.element().focus();
    // The arrow points to where the edge goes.
    await userEvent.keyboard(direction === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}');
    await expect.poll(width).toBe(start + 16);
    await userEvent.keyboard('{End}');
    await expect.poll(width).toBe(max);
    await userEvent.keyboard('{Home}');
    await expect.poll(width).toBe(min);
    // The line itself has no width, only an area around it for the pointer, so aim at a place in the frame.
    const target = slot('app-shell');
    const edge = (move = 0): { x: number; y: number } => ({
      x: resizer.element().getBoundingClientRect().left - target.getBoundingClientRect().left + move,
      y: 400,
    });
    await userEvent.dblClick(target, { position: edge() });
    await expect.poll(width).toBe(start);
    const wider = edge(direction === 'ltr' ? 40 : -40);
    await userEvent.pointer([
      { target, coords: edge(), keys: '[MouseLeft>]' },
      { target, coords: wider },
      { keys: '[/MouseLeft]' },
    ]);
    await expect.poll(width).toBe(start + 40);
  });

  test('is a drawer on a narrow screen, and closes when a page is chosen', async () => {
    await page.viewport(390, 700);
    const screen = await renderShell(design);
    await expect
      .poll(() => shownParts().toSorted())
      .toEqual(
        partsOf(design.options.appShell.narrow)
          // What the design puts at the foot of the sidebar waits in the drawer.
          .filter((part) => !footerParts(design.options.appShell.narrow).includes(part))
          .toSorted(),
      );
    const open = screen.getByRole('button', { name: 'Show sidebar' });
    await open.click();
    await expect.element(screen.getByRole('dialog', { name: 'Veldhaven Ferries' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('app-shell-drawer').length).toBe(0);
    await expect.element(open).toHaveFocus();
    await open.click();
    await screen.getByRole('link', { name: 'Ships' }).click();
    await expect.poll(() => slots('app-shell-drawer').length).toBe(0);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
  });

  test('closes an open inspector when the window gets too small for it', async () => {
    const screen = await renderShell(design, { defaultInspectorOpen: true });
    expect(pane('inspector')?.dataset['state']).toBe('open');
    await page.viewport(860, 700);
    await expect.poll(() => pane('inspector')).toBeNull();
    await expect.poll(() => slots('app-shell-drawer').length).toBe(0);
    await screen.getByRole('button', { name: 'Show details' }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Crossing' })).toBeVisible();
  });

  test('makes the content a tab stop only when the keyboard cannot scroll it otherwise', async () => {
    const lines = Array.from({ length: 80 }, (_, index) => <p key={index}>Berth {index}</p>);
    const screen = await renderShell(design, { children: lines });
    const main = screen.getByRole('main');
    // In a page header the actions are part of what scrolls.
    const expected = design.options.appShell.regular.pageHeader ? '-1' : '0';
    await expect.element(main).toHaveAttribute('tabindex', expected);
    await screen.rerender(
      <DesignProvider design={design} root>
        <AppShell {...everything}>
          <button type="button">Print</button>
          {lines}
        </AppShell>
      </DesignProvider>,
    );
    await expect.element(main).toHaveAttribute('tabindex', '-1');
  });

  test('says when its window is not the active one', async () => {
    const screen = await renderShell(design, { windowState: 'inactive' });
    expect(slot('app-shell').dataset['window']).toBe('inactive');
    // Popups are part of the window.
    screen.getByRole('button', { name: 'Hide sidebar' }).element().focus();
    expect(slot('portal-scope').dataset['window']).toBe('inactive');
  });

  test('on a small screen an inspector that is open from the start waits, and tells nobody that it closed', async () => {
    await page.viewport(860, 700);
    const onInspectorOpenChange = vi.fn();
    const at = (inspectorTitle: string): React.ReactElement => (
      <DesignProvider design={design} root>
        <AppShell
          {...everything}
          inspectorOpen
          inspectorTitle={inspectorTitle}
          onInspectorOpenChange={onInspectorOpenChange}
        />
      </DesignProvider>
    );
    const screen = await render(at('Tij'));
    await expect.element(screen.getByRole('button', { name: 'Show details' })).toBeVisible();
    await settle();
    expect(slots('app-shell-drawer')).toHaveLength(0);
    expect(onInspectorOpenChange).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Show details' }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Tij' })).toBeVisible();
    // Another thing to see details of opens it as well.
    await screen.rerender(at('Noorderlicht'));
    await expect.element(screen.getByRole('dialog', { name: 'Noorderlicht' })).toBeVisible();
  });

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

  test('the search gets smaller before a name is cut', async () => {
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

  test('makes controls small in the inspector', async () => {
    await renderShell(design, { inspector: <Button>Edit</Button>, defaultInspectorOpen: true });
    expect(pane('inspector')?.querySelector<HTMLElement>('[data-slot="button"]')?.dataset['size']).toBe('sm');
  });

  test('follows the focus of the browser window', async () => {
    await renderShell(design);
    const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    try {
      dispatchEvent(new Event('blur'));
      await expect.poll(() => slot('app-shell').dataset['window']).toBe('inactive');
      hasFocus.mockReturnValue(true);
      dispatchEvent(new Event('focus'));
      await expect.poll(() => slot('app-shell').dataset['window']).toBe('active');
    } finally {
      hasFocus.mockRestore();
    }
  });
});

describe('A frame that would lose a part is refused', () => {
  const [design] = designs;
  const { regular, narrow } = design!.options.appShell;
  const bar: ShellLayout['contentBar'] = { controlSize: 'md', toolbarDisplay: 'icon', rows: [{ start: ['search'] }] };

  test('in a region that is not on the screen', () => {
    expect(() => withShell(design!, { narrow: { ...narrow, sidebarBar: bar } })).toThrow(
      /appShell\.narrow: "sidebarBar" is not on the screen here/,
    );
    expect(() => withShell(design!, { closed: { ...regular, sidebarFooter: bar } })).toThrow(
      /appShell\.closed: "sidebarFooter" is not on the screen here/,
    );
  });

  test('left out, when it is a function of the app', () => {
    const omit = ['brand', 'search'] as unknown as ShellLayout['omit'];
    expect(() => withShell(design!, { regular: { ...regular, omit } })).toThrow(/"search" cannot be left out/);
    expect(() => withShell(design!, { regular: { omit: ['brand'] } })).toThrow(
      /"views" has no place: put it in a region\n[^]*"breadcrumbs" has no place: put it in a region or in omit|"breadcrumbs"[^]*"views" has no place: put it in a region$/m,
    );
  });
});

function footerParts(layout: ShellLayout): ShellPart[] {
  return partsOf({
    ...layout,
    topBar: undefined,
    contentBar: undefined,
    pageHeader: undefined,
    contentFooter: undefined,
    sidebarBar: undefined,
  });
}
