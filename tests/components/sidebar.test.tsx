import { Sidebar, SidebarItem, SidebarSection } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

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
