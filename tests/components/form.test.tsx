import { Button, Field, Form, Select, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { openPopups, renderIn, settle, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const messages = (): (string | null)[] => slots('field-error-text').map((text) => text.textContent);

describe.each(designs)('Form in $id', (design) => {
  test('stops until every field is right, says why, and then gives the values', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Ship" name="ship" required>
          <TextField />
        </Field>
        <Field
          label="Call sign"
          name="sign"
          validate={(value) => (String(value).length < 4 ? 'At least four letters.' : null)}
        >
          <TextField defaultValue="PH" />
        </Field>
        <Field label="Port" name="port">
          <Select items={ports} defaultValue="sundholm" />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    const send = screen.getByRole('button', { name: 'Send' });
    await send.click();
    await expect.poll(messages).toHaveLength(2);
    // The first message is the one of the browser, in its own words. It may not be empty.
    expect(messages()[0]).not.toBe('');
    expect(messages()[1]).toBe('At least four letters.');
    const ship = screen.getByRole('textbox', { name: 'Ship' });
    await expect.element(ship).toHaveFocus();
    await expect.element(ship).toBeInvalid();
    expect(onFormSubmit).not.toHaveBeenCalled();

    await userEvent.type(ship, 'Tij');
    await send.click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.fill(screen.getByRole('textbox', { name: 'Call sign' }), 'PHAB');
    await send.click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ ship: 'Tij', sign: 'PHAB', port: 'sundholm' }]]);
    expect(messages()).toEqual([]);
  });

  test('shows what the server says at the right field', async () => {
    const screen = await renderIn(
      design,
      <Form errors={{ ship: 'There is already a ship with this name.' }}>
        <Field label="Ship" name="ship">
          <TextField defaultValue="Tij" />
        </Field>
      </Form>,
    );
    await expect
      .element(screen.getByRole('textbox', { name: 'Ship' }))
      .toHaveAccessibleDescription('There is already a ship with this name.');
  });

  test('a reset gives every field its first value again', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Form>
        <Field label="Ship" name="ship">
          <TextField type="search" defaultValue="Tij" />
        </Field>
        <Field label="Notice" name="notice">
          <TextField type="search" />
        </Field>
        <Field label="Port" name="port">
          <Select items={ports} defaultValue="sundholm" onValueChange={onValueChange} />
        </Field>
        <Button type="reset">Reset</Button>
      </Form>,
    );
    const ship = screen.getByRole('searchbox', { name: 'Ship' });
    const notice = screen.getByRole('searchbox', { name: 'Notice' });
    const port = screen.getByRole('combobox', { name: 'Port' });
    await userEvent.fill(ship, 'Noorderlicht');
    await userEvent.fill(notice, 'Late');
    await port.click();
    await screen.getByRole('option', { name: 'Veldhaven' }).click();
    await expect.poll(openPopups).toBe(0);
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.element(ship).toHaveValue('Tij');
    await expect.element(notice).toHaveValue('');
    await expect.element(port).toHaveTextContent('Sundholm');
    // Only the field that still has text can be cleared.
    expect(slots('text-field-clear')).toHaveLength(1);
  });
});
