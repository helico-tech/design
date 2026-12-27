import { FilterBar, type FilterBarProps } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const fields: FilterBarProps['fields'] = [
  {
    id: 'status',
    label: 'Status',
    kind: 'choice',
    items: [
      { value: 'late', label: 'Pays late' },
      { value: 'blocked', label: 'Blocked' },
    ],
  },
  { id: 'name', label: 'Name', kind: 'text' },
];

describe.each(designs)('FilterBar in $id', (design) => {
  test('adds a filter, and tells the app only when it is whole', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <FilterBar fields={fields} onValueChange={onValueChange} />);
    await screen.getByRole('button', { name: 'Filter', exact: true }).click();
    await screen.getByRole('menuitem', { name: 'Name' }).click();
    const field = screen.getByRole('textbox', { name: 'Name' });
    await expect.element(field).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    await field.fill('Duin');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'name', test: 'contains', values: ['Duin'] }]);
    expect(slot('filter-bar-value').textContent).toBe('Duin');
  });

  test('changes how a filter compares, and takes it away', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <FilterBar
        fields={fields}
        defaultValue={[{ field: 'status', test: 'is', values: ['late', 'blocked'] }]}
        onValueChange={onValueChange}
      />,
    );
    expect(slot('filter-bar-value').textContent).toBe('Pays late, Blocked');
    await screen.getByRole('button', { name: 'is any of' }).click();
    await screen.getByRole('menuitemradio', { name: 'is none of' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'status', test: 'isNot', values: ['late', 'blocked'] }]);
    await screen.getByRole('button', { name: 'Remove Status' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(slots('filter-bar-chip')).toHaveLength(0);
    await expect.poll(() => document.activeElement?.tagName).not.toBe('BODY');
  });
});
