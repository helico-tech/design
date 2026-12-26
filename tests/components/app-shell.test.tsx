import {
  AppShell,
  type AppShellProps,
  Button,
  type DesignDefinition,
  DesignProvider,
  type ShellLayout,
  type ShellPart,
  Sidebar,
  SidebarItem,
  SidebarSection,
  TextField,
  ToolbarButton,
} from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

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
    await pressTab();
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    await expect.element(skip).toHaveFocus();
    await expect.element(skip).toBeInViewport({ ratio: 1 });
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
