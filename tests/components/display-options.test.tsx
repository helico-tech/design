import { Button, DisplayOptions, type DisplayOptionsProps, type DisplayValue } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settleSize, slot, slots } from '../support/render';

const choices = (...names: string[]): { value: string; label: string }[] =>
  names.map((label) => ({ value: label.toLowerCase(), label }));
const withIcons = (...names: string[]): { value: string; label: string; icon: React.ReactNode }[] =>
  names.map((label) => ({ value: label.toLowerCase(), label, icon: <svg /> }));

interface OptionsProps extends Partial<DisplayOptionsProps> {
  onChange?: (value: DisplayValue) => void;
}

function Options({ onChange, ...props }: OptionsProps): React.ReactElement {
  const [value, setValue] = React.useState<DisplayValue>({});
  return (
    <DisplayOptions
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      layouts={choices('List', 'Board')}
      groupings={choices('City')}
      orders={choices('Name', 'Balance')}
      properties={choices('Plan', 'City')}
      defaultOpen
      {...props}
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
    // In the order of the app, whatever people press first.
    await screen.getByRole('button', { name: 'Plan' }).click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ properties: ['plan', 'city'] }));
    await screen.getByRole('combobox', { name: 'Group by' }).click();
    await screen.getByRole('option', { name: 'Nothing' }).click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ layout: 'board', group: null }));
    await screen.getByRole('combobox', { name: 'Order by' }).click();
    await screen.getByRole('option', { name: 'Balance' }).click();
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ order: { by: 'balance', direction: 'descending' } }),
    );
  });

  test.each(['ltr', 'rtl'] as const)('has room for German words on a phone, %s', async (direction) => {
    await page.viewport(320, 640);
    const strings = {
      displayOptions: 'Anzeigeeinstellungen',
      displayLayout: 'Darstellungsform',
      displayGroup: 'Gruppierung nach',
      displayOrder: 'Sortierreihenfolge',
      displayProperties: 'Angezeigte Eigenschaften',
      displayNone: 'Keine Gruppierung',
    };
    await renderIn(
      design,
      <Options
        layouts={choices('Liste', 'Tafel', 'Zeitleiste')}
        orders={choices('Rechnungsempfänger', 'Betrag')}
        properties={choices('Umsatzsteueridentifikationsnummer', 'Ansprechpartner', 'Ort', 'Fälligkeitsdatum')}
        onReset={vi.fn()}
      />,
      { strings, direction },
    );
    await settleSize();
    const box = slot('popover').getBoundingClientRect();
    const parts = slot('display-options').querySelectorAll(
      'button, [role="radio"], [data-slot="display-options-label"]',
    );
    expect(parts.length).toBeGreaterThan(9);
    for (const part of parts) {
      if (!part.checkVisibility()) continue;
      const { left, right, width } = part.getBoundingClientRect();
      expect(left, part.textContent).toBeGreaterThanOrEqual(box.left);
      expect(right, part.textContent).toBeLessThanOrEqual(box.right);
      expect(width, part.textContent).toBeGreaterThan(15);
    }
    for (const label of slots('display-options-label')) {
      expect(label.scrollWidth, label.textContent).toBeLessThanOrEqual(label.clientWidth + 1);
    }
  });
});

test('shows only what the app gives, from its value', async () => {
  const own = (props: Partial<DisplayOptionsProps>): React.ReactElement => (
    <DisplayOptions value={{}} onValueChange={vi.fn()} defaultOpen {...props} />
  );
  const orders = choices('Name', 'Balance');
  const value: DisplayValue = {
    layout: 'board',
    group: 'city',
    order: { by: 'balance', direction: 'descending' },
    properties: ['plan'],
  };
  const screen = await renderAgainIn(designs[0]!, own({ orders }));
  expect(slots('display-options-row')).toHaveLength(1);
  await expect.element(screen.getByRole('combobox', { name: 'Order by' })).toHaveTextContent('Name');
  expect(screen.getByRole('button', { name: 'Reset' }).elements()).toHaveLength(0);
  const onReset = vi.fn();
  await screen.rerender(
    own({
      value,
      orders,
      onReset,
      layouts: withIcons('List', 'Board'),
      groupings: choices('City'),
      properties: withIcons('Plan', 'City'),
    }),
  );
  expect(slots('display-options-row')).toHaveLength(4);
  await expect.element(screen.getByRole('radio', { name: 'Board' })).toBeChecked();
  await expect.element(screen.getByRole('combobox', { name: 'Group by' })).toHaveTextContent('City');
  await expect.element(screen.getByRole('combobox', { name: 'Order by' })).toHaveTextContent('Balance');
  await expect.element(screen.getByRole('button', { name: 'Descending' })).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-pressed', 'true');
  await expect.element(screen.getByRole('button', { name: 'City' })).toHaveAttribute('aria-pressed', 'false');
  expect(slot('display-options-properties').querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
  await screen.getByRole('button', { name: 'Reset' }).click();
  expect(onReset).toHaveBeenCalledTimes(1);
});

test('hides one fact, and leaves alone what was hidden', async () => {
  const onValueChange = vi.fn();
  const properties = choices('Plan', 'City', 'Balance');
  const screen = await renderIn(
    designs[0]!,
    <DisplayOptions
      defaultOpen
      value={{ properties: ['city', 'balance'] }}
      onValueChange={onValueChange}
      properties={properties}
    />,
  );
  await screen.getByRole('button', { name: 'City' }).click();
  expect(onValueChange).toHaveBeenCalledWith({ properties: ['balance'] });
});

test('opens with the keys, and closes when the app says so', async () => {
  const onOpenChange = vi.fn();
  const trigger = <Button>Display</Button>;
  const own = { trigger, onOpenChange };
  const screen = await renderAgainIn(designs[0]!, <Options {...own} defaultOpen={false} />);
  await pressTab();
  await userEvent.keyboard('{Enter}');
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
  await expect.element(screen.getByRole('dialog', { name: 'Display' })).toBeVisible();
  await userEvent.keyboard('{Escape}');
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  await expect.element(screen.getByRole('button', { name: 'Display' })).toHaveFocus();
  await screen.unmount();
  const other = await renderAgainIn(designs[0]!, <Options {...own} open />);
  await expect.element(other.getByRole('dialog')).toBeVisible();
  await other.rerender(<Options {...own} open={false} />);
  await expect.element(other.getByRole('dialog')).not.toBeInTheDocument();
});
