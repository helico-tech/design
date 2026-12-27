import { type ColumnState, ColumnPicker } from '@helico-tech/ui/table';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

const columns = ['Customer', 'City', 'Plan'].map((header) => ({ id: header.toLowerCase(), header, cell: () => null }));

function Picker({ onChange }: { onChange: (value: ColumnState) => void }): React.ReactElement {
  const [value, setValue] = React.useState<ColumnState>({});
  return (
    <ColumnPicker
      columns={columns}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      defaultOpen
    />
  );
}

describe.each(designs)('ColumnPicker in $id', (design) => {
  test('hides and orders columns, and gives everything back', async () => {
    const onChange = vi.fn();
    const screen = await renderIn(design, <Picker onChange={onChange} />);
    await expect.element(screen.getByRole('checkbox', { name: 'Customer' })).toBeDisabled();
    await screen.getByRole('checkbox', { name: 'City' }).click();
    expect(onChange).toHaveBeenLastCalledWith({ hidden: ['city'] });
    (screen.getByRole('button', { name: 'Move Plan' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(onChange).toHaveBeenLastCalledWith({ hidden: ['city'], order: ['customer', 'plan', 'city'] });
    expect(slots('column-picker-item').map((item) => item.textContent)).toEqual(['Customer', 'Plan', 'City']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Plan' }).element());
    await screen.getByRole('button', { name: 'Reset' }).click();
    expect(onChange).toHaveBeenLastCalledWith({});
  });
});
