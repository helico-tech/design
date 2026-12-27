import { DisplayOptions, type DisplayValue } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

const choices = (...names: string[]): { value: string; label: string }[] =>
  names.map((label) => ({ value: label.toLowerCase(), label }));

function Options({ onChange }: { onChange: (value: DisplayValue) => void }): React.ReactElement {
  const [value, setValue] = React.useState<DisplayValue>({});
  return (
    <DisplayOptions
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      layouts={choices('List', 'Board')}
      groupings={choices('City')}
      orders={choices('Name', 'Balance')}
      properties={choices('Plan', 'City')}
      defaultOpen
    />
  );
}

describe.each(designs)('DisplayOptions in $id', (design) => {
  test('changes the layout, the groups, the order and what shows', async () => {
    const onChange = vi.fn();
    const screen = await renderIn(design, <Options onChange={onChange} />);
    await screen.getByRole('radio', { name: 'Board' }).click();
    expect(onChange).toHaveBeenLastCalledWith({ layout: 'board' });
    await screen.getByRole('combobox', { name: 'Group by' }).click();
    await screen.getByRole('option', { name: 'City' }).click();
    expect(onChange).toHaveBeenLastCalledWith({ layout: 'board', group: 'city' });
    await screen.getByRole('button', { name: 'Ascending' }).click();
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ order: { by: 'name', direction: 'descending' } }),
    );
    await screen.getByRole('button', { name: 'Plan' }).click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ properties: ['city'] }));
  });
});
