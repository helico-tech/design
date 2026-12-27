import { MenuItem, Sidebar, SidebarItem, SidebarSection } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

describe.each(designs)('Sidebar in $id', (design) => {
  test('marks the open page and moves with the arrow keys past what cannot be used', async () => {
    const screen = await renderIn(
      design,
      <Sidebar label="Main">
        <SidebarSection>
          <SidebarItem href="#departures" selected>
            Departures
          </SidebarItem>
          <SidebarItem href="#drills" disabled>
            Drills
          </SidebarItem>
        </SidebarSection>
        <SidebarSection title="Harbours" collapsible>
          <SidebarItem href="#veldhaven">Veldhaven</SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    await expect.element(screen.getByRole('navigation', { name: 'Main' })).toBeVisible();
    const current = screen.getByRole('link', { name: 'Departures' });
    await expect.element(current).toHaveAttribute('aria-current', 'page');
    current.element().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(screen.getByRole('button', { name: 'Harbours' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(screen.getByRole('link', { name: 'Veldhaven' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await expect.element(current).toHaveFocus();
  });

  test('cuts a long name with dots or puts it on more lines, and keeps every row and number inside the sidebar', async () => {
    const screen = await renderIn(
      design,
      <div style={{ inlineSize: 220 }}>
        <Sidebar label="Main">
          <SidebarSection title="Today">
            <SidebarItem selected badge="+35">
              17:40 Sundholm by way of Lisse aan Zee and Kråkvik
            </SidebarItem>
            <SidebarItem badge="+5">19:05 Kråkvik</SidebarItem>
          </SidebarSection>
        </Sidebar>
      </div>,
    );
    const end = screen.getByRole('navigation').element().getBoundingClientRect().right;
    const parts = slots('sidebar-item').concat(slots('sidebar-item-badge'));
    expect(parts).toHaveLength(4);
    for (const part of parts) expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(end);
    const [name] = slots('sidebar-item-label');
    const { whiteSpace, textOverflow, overflowX } = getComputedStyle(name!);
    if (whiteSpace === 'nowrap') {
      expect(name!.scrollWidth).toBeGreaterThan(name!.clientWidth);
      expect([textOverflow, overflowX]).toEqual(['ellipsis', 'hidden']);
    } else {
      // Whole, so nothing sticks out of its row.
      expect(name!.scrollWidth).toBeLessThanOrEqual(name!.clientWidth);
      const row = slots('sidebar-item')[0]!.getBoundingClientRect();
      expect(name!.getBoundingClientRect().height).toBeGreaterThan(30);
      expect(name!.getBoundingClientRect().bottom).toBeLessThanOrEqual(row.bottom);
    }
  });

  test('an item has a menu, and stays a button in a list', async () => {
    const [onRename, onClick] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <Sidebar label="Lists">
        <SidebarSection title="Lists">
          <SidebarItem onClick={onClick} menu={<MenuItem onClick={onRename}>Rename Crew</MenuItem>}>
            Crew
          </SidebarItem>
          <SidebarItem>Winter</SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    expect(screen.getByRole('listitem').elements()).toHaveLength(2);
    await screen.getByRole('button', { name: 'Crew' }).click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Rename Crew' }).click();
    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Crew' }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('says in words what is late and what is cancelled', async () => {
    const screen = await renderIn(
      design,
      <Sidebar label="Main">
        <SidebarSection>
          <SidebarItem href="#sundholm" tone="warning" badge="+35">
            17:40 Sundholm
          </SidebarItem>
          <SidebarItem href="#krakvik" tone="danger" struck="Cancelled">
            19:05 Kråkvik
          </SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    await expect
      .element(screen.getByRole('link', { name: /^17:40 Sundholm \+35$/ }))
      .toHaveAttribute('data-tone', 'warning');
    const cancelled = screen.getByRole('link', { name: '19:05 Kråkvik Cancelled', exact: true });
    await expect.element(cancelled).toHaveAttribute('data-struck');
    // Only the name has a line through it, and people do not see the reason twice.
    const [name, reason] = cancelled.element().querySelector('[data-slot="sidebar-item-label"]')!.children;
    expect(name?.localName).toBe('s');
    expect(getComputedStyle(name!).textDecorationLine).toBe('line-through');
    expect(reason?.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  test('folds a section', async () => {
    const screen = await renderIn(
      design,
      <Sidebar label="Main">
        <SidebarSection title="Harbours" collapsible defaultOpen={false}>
          <SidebarItem href="#veldhaven">Veldhaven</SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    const toggle = screen.getByRole('button', { name: 'Harbours' });
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect.element(screen.getByText('Veldhaven')).not.toBeInTheDocument();
    toggle.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('list', { name: 'Harbours' })).toBeVisible();
    await expect.element(screen.getByRole('link', { name: 'Veldhaven' })).toBeVisible();
  });

  test('is a button without an address, and the element of a router with render', async () => {
    const onClick = vi.fn();
    // oxlint-disable-next-line jsx-a11y/anchor-has-content -- The text comes from the component.
    const RouterLink = (props: React.ComponentProps<'a'>): React.ReactElement => <a {...props} data-router="" />;
    const screen = await renderIn(
      design,
      <Sidebar label="Main">
        <SidebarSection>
          <SidebarItem onClick={onClick}>Ships</SidebarItem>
          <SidebarItem disabled onClick={onClick}>
            Drills
          </SidebarItem>
          <SidebarItem render={<RouterLink href="#crew" />}>Crew</SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    await screen.getByRole('button', { name: 'Ships' }).click();
    await screen.getByRole('button', { name: 'Drills' }).click({ force: true });
    expect(onClick).toHaveBeenCalledTimes(1);
    const link = screen.getByRole('link', { name: 'Crew' });
    await expect.element(link).toHaveAttribute('data-router');
    await expect.element(link).toHaveAttribute('data-slot', 'sidebar-item');
  });
});
