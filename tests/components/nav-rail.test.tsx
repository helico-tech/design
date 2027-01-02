import { NavRail } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settleSize, slot } from '../support/render';

const items = ['Ships', 'Ports', 'Routes', 'Staff', 'Tickets', 'Settings'].map((label, index) => ({
  value: label,
  label,
  count: index === 1 ? 4 : undefined,
}));

describe.each(designs)('NavRail in $id', (design) => {
  test('shows four items and More at the bottom of a 320px phone', async () => {
    await page.viewport(320, 620);
    const screen = await renderIn(design, <NavRail items={items} label="Workspace" defaultValue="Ships" />, {
      direction: 'rtl',
    });
    await settleSize();
    const region = screen.getByRole('navigation', { name: 'Workspace' });
    expect(region.getByRole('button').elements()).toHaveLength(5);
    expect(slot('nav-rail').getBoundingClientRect().bottom).toBeCloseTo(620);
    const ships = screen.getByRole('button', { name: 'Ships' });
    const ports = screen.getByRole('button', { name: 'Ports, 4' });
    expect(ports.element().getBoundingClientRect().right).toBeLessThanOrEqual(
      ships.element().getBoundingClientRect().left + 1,
    );
    const more = screen.getByRole('button', { name: 'More' });
    (more.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    const settings = screen.getByRole('menuitem', { name: 'Settings' });
    await settings.click();
    await expect.element(more).toHaveAttribute('data-selected', '');
    await expect.element(more).toHaveFocus();
    await expect.element(more).toHaveAccessibleDescription('Current page: Settings');
    await userEvent.keyboard('{Enter}');
    await expect.element(settings).toHaveAttribute('aria-current', 'page');
    await userEvent.keyboard('{Escape}');
    await page.viewport(1000, 620);
    await settleSize();
    await expect.element(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
  });

  test('keeps room for itself at the end of the page on a phone only', async () => {
    await page.viewport(320, 620);
    const roomAfter = (): string => {
      const { content, blockSize } = getComputedStyle(slot('design-root'), '::after');
      return content === 'none' ? 'none' : blockSize;
    };
    await renderIn(design, <NavRail items={items} label="Workspace" defaultValue="Ships" />);
    await settleSize();
    expect(Number.parseFloat(roomAfter())).toBeCloseTo(slot('nav-rail').getBoundingClientRect().height, 0);
    await page.viewport(1000, 620);
    await settleSize();
    expect(roomAfter()).toBe('none');
    expect(slot('design-root')).not.toHaveAttribute('data-rail');
  });

  test('requests controlled navigation without changing the current item', async () => {
    await page.viewport(1000, 620);
    const change = vi.fn();
    const example = (value: string): React.ReactElement => (
      <NavRail items={items} label="Workspace" value={value} onValueChange={change} />
    );
    const screen = await renderAgainIn(design, example('Ships'));
    await screen.getByRole('button', { name: 'Ports, 4' }).click();
    expect(change).toHaveBeenLastCalledWith('Ports');
    await expect.element(screen.getByRole('button', { name: 'Ships' })).toHaveAttribute('aria-current', 'page');
    await screen.rerender(example('Ports'));
    await expect.element(screen.getByRole('button', { name: 'Ports, 4' })).toHaveAttribute('aria-current', 'page');
  });
});
