import { Checkbox, DesignProvider, Field, RadioGroup, Select, Slider, Switch, TextField } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { openPopups, renderIn, settle, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

describe.each(designs)('Field in $id', (design) => {
  test('names and describes the control', async () => {
    const screen = await renderIn(
      design,
      <Field label="Ship" description="As painted on the bow." required>
        <TextField />
      </Field>,
    );
    const input = screen.getByRole('textbox', { name: 'Ship' });
    await expect.element(input).toHaveAccessibleDescription('As painted on the bow.');
    await expect.element(input).toBeRequired();
    await screen.getByText('Ship', { exact: false }).click();
    await expect.element(input).toHaveFocus();
  });

  test('says what is wrong, and marks the control', async () => {
    const screen = await renderIn(
      design,
      <Field label="Ship" error="There is already a ship with this name.">
        <TextField defaultValue="Tij" />
      </Field>,
    );
    const input = screen.getByRole('textbox', { name: 'Ship' });
    await expect.element(input).toBeInvalid();
    await expect.element(input).toHaveAccessibleDescription('There is already a ship with this name.');
    await expect.element(screen.getByText('There is already a ship with this name.')).toBeVisible();
  });

  test('a press on the label focuses a select and does not open it', async () => {
    const screen = await renderIn(
      design,
      <Field label="Home port">
        <Select items={ports} defaultValue="sundholm" />
      </Field>,
    );
    await screen.getByText('Home port').click();
    await expect.element(screen.getByRole('combobox', { name: 'Home port' })).toHaveFocus();
    await settle();
    expect(openPopups()).toBe(0);
  });

  test('disables the control inside it', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Ship" disabled>
        <TextField onValueChange={onValueChange} />
      </Field>,
    );
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toBeDisabled();
    expect(slot('field').dataset['disabled']).toBe('');
  });

  test('hides the label in a cell and keeps it for screen readers', async () => {
    const screen = await renderIn(
      design,
      <Field label="Ship" appearance="cell">
        <TextField />
      </Field>,
    );
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toBeVisible();
    expect(slot('field-label').getBoundingClientRect().width).toBeLessThanOrEqual(1);
    expect(slot('field-frame').dataset['appearance']).toBe('cell');
  });

  test('shows the message of its own check after the user leaves', async () => {
    const screen = await renderIn(
      design,
      <Field
        label="Call sign"
        validationMode="onBlur"
        validate={(value) => (String(value).length < 4 ? 'At least four letters.' : null)}
      >
        <TextField />
      </Field>,
    );
    const input = screen.getByRole('textbox', { name: 'Call sign' });
    await userEvent.type(input, 'PH');
    await userEvent.tab();
    await expect.element(screen.getByText('At least four letters.')).toBeVisible();
    await expect.element(input).toBeInvalid();
  });

  test('knows what its control is, so that a click on the label does what people expect', async () => {
    const screen = await renderIn(
      design,
      <>
        <Field label="Ship">
          <TextField />
        </Field>
        <Field label="Port">
          <Select items={ports} />
        </Field>
        <Field label="Terms">
          <Checkbox />
        </Field>
        <Field label="Night">
          <Switch />
        </Field>
        <Field label="Quay">
          <RadioGroup items={ports} />
        </Field>
      </>,
    );
    const kinds = slots('field').map((field) => field.dataset['control']);
    expect(kinds).toEqual(['text', 'button', 'checkbox', 'switch', 'group']);
    await screen.getByText('Terms').click();
    await expect.element(screen.getByRole('checkbox', { name: 'Terms' })).toBeChecked();
    await screen.getByText('Night').click();
    await expect.element(screen.getByRole('switch', { name: 'Night' })).toBeChecked();
    await screen.getByText('Quay').click();
    await settle();
    for (const option of screen.getByRole('radio').elements()) expect(option.ariaChecked).toBe('false');
  });

  test('still knows its control when one of two goes away', async () => {
    const both = (two: boolean): React.ReactElement => (
      <Field label="Port">
        <Select items={ports} />
        {two ? <Select items={ports} /> : null}
      </Field>
    );
    const screen = await renderIn(design, both(true));
    await screen.rerender(<DesignProvider design={design}>{both(false)}</DesignProvider>);
    expect(slot('field').dataset['control']).toBe('button');
  });

  test('puts a box before its label and a switch behind it, on one line', async () => {
    await renderIn(
      design,
      <>
        <Field label="Terms" description="Read them first.">
          <Checkbox />
        </Field>
        <Field label="Night">
          <Switch />
        </Field>
      </>,
    );
    const [terms, night] = slots('field-label').map((label) => label.getBoundingClientRect());
    expect(slot('checkbox-box').getBoundingClientRect().right).toBeLessThanOrEqual(terms!.left);
    expect(slot('field-description').getBoundingClientRect().left).toBeCloseTo(terms!.left, 0);
    // Close to its words, and not in a column as wide as the field.
    expect(terms!.left - slot('checkbox-box').getBoundingClientRect().right).toBeLessThan(12);
    const track = slot('switch-track').getBoundingClientRect();
    expect(track.left).toBeGreaterThanOrEqual(night!.right);
    expect(track.right).toBeCloseTo(slots('field')[1]!.getBoundingClientRect().right, 0);
  });

  test('hides the label of plain words too, also in a row, with the message below them', async () => {
    const screen = await renderIn(
      design,
      <Field label="Ship" appearance="plain" orientation="horizontal" error="Too short.">
        <TextField defaultValue="Tij" />
      </Field>,
    );
    const input = screen.getByRole('textbox', { name: 'Ship' });
    await expect.element(input).toHaveAccessibleDescription('Too short.');
    expect(slot('field-label').getBoundingClientRect().width).toBeLessThanOrEqual(1);
    const [field, error] = [slot('field').getBoundingClientRect(), slot('field-error').getBoundingClientRect()];
    expect(error.left).toBeCloseTo(field.left, 0);
    expect(error.top).toBeGreaterThanOrEqual(slot('field-frame').getBoundingClientRect().bottom);
  });
});

// Only a real design has a place for the name beside its control.
describe.each(packagedDesigns)('Field in a row in $id', (design) => {
  test('stands on one line with its control in a row', async () => {
    const middle = (element: Element): number => {
      const { top, height } = element.getBoundingClientRect();
      return top + height / 2;
    };
    await renderIn(
      design,
      <div style={{ width: 480 }}>
        <Field label="Ship" orientation="horizontal">
          <TextField defaultValue="Tij" />
        </Field>
        <Field label="Port" orientation="horizontal">
          <Select items={ports} defaultValue="veldhaven" />
        </Field>
        <Field label="Terms" orientation="horizontal">
          <Checkbox />
        </Field>
        <Field label="Night" orientation="horizontal">
          <Switch />
        </Field>
        <Field label="Load" orientation="horizontal">
          <Slider />
        </Field>
      </div>,
    );
    const controls = ['text-field-input', 'select-trigger', 'checkbox-box', 'switch-track', 'slider-track'];
    for (const [index, name] of controls.entries()) {
      expect(Math.abs(middle(slots('field-label')[index]!) - middle(slot(name))), name).toBeLessThan(2);
    }
  });
});
