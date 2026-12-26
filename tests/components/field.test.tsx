import { Field, Select, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { openPopups, renderIn, settle, slot } from '../support/render';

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
    expect(slot('text-field').dataset['appearance']).toBe('cell');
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
});
