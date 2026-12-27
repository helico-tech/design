import { TabLinks, Tabs } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const items = [
  { value: 'facts', label: 'Facts', panel: 'Leaves at 07:10' },
  { value: 'cargo', label: 'Cargo', count: 1048, panel: 'Cars' },
  { value: 'log', label: 'Log', disabled: true, panel: 'Nothing' },
  { value: 'crew', label: 'Crew', panel: 'Seven people' },
];

describe.each(designs)('Tabs in $id', (design) => {
  test('opens with the arrow keys, and says which one is open', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <Tabs label="SK 112" items={items} onValueChange={onValueChange} />);
    await expect.element(screen.getByRole('tab', { name: 'Facts' })).toHaveAttribute('aria-selected', 'true');
    await pressTab();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('tabpanel', { name: 'Cargo 1,048' })).toHaveTextContent('Cars');
    expect(onValueChange).toHaveBeenCalledWith('cargo');
    expect(slots('tab').map((tab) => tab.hasAttribute('data-selected'))).toEqual([false, true, false, false]);
  });

  test('keeps the open tab in view when they do not all fit', async () => {
    const many = Array.from({ length: 20 }, (_, index) => ({ value: `${index}`, label: `Berth ${index}`, panel: '' }));
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <Tabs label="Berths" items={many} defaultValue="15" />
      </div>,
    );
    const list = slot('tabs-list');
    const box = list.getBoundingClientRect();
    const tab = list.querySelector('[data-selected]')!.getBoundingClientRect();
    expect(tab.left).toBeGreaterThanOrEqual(box.left - 1);
    expect(tab.right).toBeLessThanOrEqual(box.right + 1);
    await expect
      .poll(() => list.hasAttribute('data-overflow-start') && list.hasAttribute('data-overflow-end'))
      .toBe(true);
  });

  test('are links when each one is a page', async () => {
    const screen = await renderIn(
      design,
      <TabLinks
        label="Meridiaan"
        items={[
          { label: 'Overview', href: '#overview' },
          { label: 'Repairs', href: '#repairs', current: true },
        ]}
      />,
    );
    await expect.element(screen.getByRole('navigation', { name: 'Meridiaan' })).toBeVisible();
    await expect.element(screen.getByRole('link', { name: 'Repairs' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('tab').elements()).toHaveLength(0);
  });
});
