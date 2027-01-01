import { Button } from '@helico-tech/ui';
import { type ColumnState, ColumnPicker, type ColumnPickerProps, DataTable } from '@helico-tech/ui/table';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

const columns = ['Customer', 'City', 'Plan'].map((header) => ({ id: header.toLowerCase(), header, cell: () => null }));

interface PickerProps extends Partial<ColumnPickerProps<unknown>> {
  onChange?: (value: ColumnState) => void;
  start?: ColumnState;
}

function Picker({ onChange, start, ...props }: PickerProps): React.ReactElement {
  const [value, setValue] = React.useState<ColumnState>(start ?? {});
  return (
    <ColumnPicker
      columns={columns}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      defaultOpen
      {...props}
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

  test('moves with the menu and by dragging, says where, and keeps what else is in the value', async () => {
    const onChange = vi.fn();
    const start = { hidden: ['city'], sizes: { city: 200 }, frozen: null };
    const screen = await renderIn(design, <Picker onChange={onChange} start={start} />);
    await screen.getByRole('button', { name: 'Move Customer' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'Move up' })).toHaveAttribute('aria-disabled', 'true');
    await screen.getByRole('menuitem', { name: 'Move to the end' }).click();
    expect(onChange).toHaveBeenLastCalledWith({ ...start, order: ['city', 'plan', 'customer'] });
    await expect.element(screen.getByText('Customer: place 3 of 3')).toBeInTheDocument();
    await screen.getByRole('button', { name: 'Move Customer' }).dropTo(screen.getByText('City', { exact: true }), {
      targetPosition: { x: 4, y: 1 },
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...start, order: ['customer', 'city', 'plan'] });
    expect(slots('column-picker-item').some((item) => item.matches('[data-dragging], [data-target]'))).toBe(false);
    await screen.getByRole('checkbox', { name: 'City' }).click();
    expect(onChange).toHaveBeenLastCalledWith({ ...start, order: ['customer', 'city', 'plan'], hidden: [] });
  });

  test('has room for long words on a phone', async () => {
    await page.viewport(320, 640);
    const own = [
      ...columns,
      { id: 'tax', header: 'Umsatzsteueridentifikationsnummer der Donaudampfschifffahrt', cell: () => null },
    ];
    await renderIn(design, <Picker columns={own} />);
    const items = slots('column-picker-item');
    expect(items).toHaveLength(4);
    for (const item of items) {
      const button = item.querySelector('button')!.getBoundingClientRect();
      const words = item.querySelector('label')!;
      expect(button.right).toBeLessThanOrEqual(320);
      expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth + 1);
    }
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});

test('says the same as the table, and closes and opens as the app wants', async () => {
  const onOpenChange = vi.fn();
  function Both(): React.ReactElement {
    const [state, setState] = React.useState<ColumnState>({});
    return (
      <>
        <ColumnPicker
          columns={columns}
          value={state}
          onValueChange={setState}
          onOpenChange={onOpenChange}
          trigger={<Button>Choose columns</Button>}
        />
        <DataTable
          label="Customers"
          columns={columns}
          columnState={state}
          onColumnStateChange={setState}
          rows={['a']}
          getRowId={(row) => row}
        />
      </>
    );
  }
  const screen = await renderIn(designs[0]!, <Both />);
  await screen.getByRole('button', { name: 'Options for City' }).click();
  await screen.getByRole('menuitem', { name: 'Hide' }).click();
  const button = screen.getByRole('button', { name: 'Choose columns' });
  await button.click();
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
  const city = screen.getByRole('checkbox', { name: 'City' });
  await expect.element(city).not.toBeChecked();
  await city.click();
  expect(slots('table-head-cell').map((cell) => cell.textContent)).toEqual(['Customer', 'City', 'Plan']);
  await userEvent.keyboard('{Escape}');
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  await expect.element(button).toHaveFocus();
});

test('stays closed when the app says so', async () => {
  const onOpenChange = vi.fn();
  const screen = await renderIn(designs[0]!, <Picker open={false} onOpenChange={onOpenChange} />);
  await screen.getByRole('button', { name: 'Columns' }).click();
  expect(onOpenChange).toHaveBeenCalledWith(true);
  expect(slots('column-picker')).toHaveLength(0);
});
