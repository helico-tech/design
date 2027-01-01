import {
  Autocomplete,
  Button,
  Checkbox,
  CheckboxGroup,
  Dialog,
  Field,
  Form,
  NumberField,
  OtpField,
  PasswordField,
  RadioGroup,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  TagInput,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import { Listbox } from '@helico-tech/ui/list';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { openPopups, renderIn, settle, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
/** One of each control that has a value, with the role of what gets the focus. */
const controls: [name: string, role: string, control: React.ReactElement][] = [
  ['TextField', 'textbox', <TextField key="" />],
  ['TextArea', 'textbox', <TextArea key="" />],
  ['NumberField', 'textbox', <NumberField key="" />],
  ['Select', 'combobox', <Select key="" items={ports} />],
  ['Checkbox', 'checkbox', <Checkbox key="" />],
  ['CheckboxGroup', 'checkbox', <CheckboxGroup key="" items={ports} />],
  ['RadioGroup', 'radio', <RadioGroup key="" items={ports} />],
  ['Switch', 'switch', <Switch key="" />],
  ['SegmentedControl', 'radio', <SegmentedControl key="" items={ports} />],
  ['Slider', 'slider', <Slider key="" />],
  ['PasswordField', 'password', <PasswordField key="" />],
  ['OtpField', 'textbox', <OtpField key="" />],
  ['Autocomplete', 'combobox', <Autocomplete key="" items={ports} />],
  ['TagInput', 'combobox', <TagInput key="" />],
  ['Listbox', 'option', <Listbox key="" items={ports} />],
  ['Listbox with several values', 'option', <Listbox key="" multiple items={ports} />],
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

  test.each(controls)('moves the focus to a %s that is the first with an error', async (name, role, control) => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Right" name="right">
          <TextField defaultValue="Tij" />
        </Field>
        <Field label={name} name="wrong" validate={() => 'Not this one.'}>
          {control}
        </Field>
        <Field label="Later" name="later" validate={() => 'Nor this one.'}>
          <TextField />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(messages).toEqual(['Not this one.', 'Nor this one.']);
    const field = slots('field')[1]!;
    await expect.poll(() => field.contains(document.activeElement)).toBe(true);
    const focused = document.activeElement!;
    expect(focused.getAttribute('role') ?? (focused as HTMLInputElement).type).toBe(
      { textbox: focused.tagName === 'TEXTAREA' ? 'textarea' : 'text', slider: 'range' }[role] ?? role,
    );
    expect(field.querySelectorAll('[aria-invalid="true"]').length).toBeGreaterThan(0);
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  test('shows what the server says at every kind of control', async () => {
    const said = (name: string): string => `The harbour office says no to ${name}.`;
    await renderIn(
      design,
      <Form errors={Object.fromEntries(controls.map(([name]) => [name, said(name)]))}>
        {controls.map(([name, , control]) => (
          <Field key={name} label={name} name={name}>
            {control}
          </Field>
        ))}
      </Form>,
    );
    await expect.poll(messages).toEqual(controls.map(([name]) => said(name)));
    for (const [index, field] of slots('field').entries()) {
      const [name] = controls[index]!;
      const message = field.querySelector('[data-slot="field-error"]')!;
      const described = [...field.querySelectorAll('[aria-describedby]')].flatMap((element) =>
        element.getAttribute('aria-describedby')!.split(' '),
      );
      expect(described, name).toContain(message.id);
      expect(field.querySelectorAll('[aria-invalid="true"], [data-invalid]').length, name).toBeGreaterThan(0);
    }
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

  test('gives the value of every control, and puts all of them back', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Terms" name="terms">
          <Checkbox defaultChecked />
        </Field>
        <Field label="Calls" name="calls">
          <CheckboxGroup items={ports} selectAll defaultValue={['veldhaven']} />
        </Field>
        <Field label="Home port" name="home">
          <RadioGroup items={ports} defaultValue="veldhaven" />
        </Field>
        <Field label="Night" name="night">
          <Switch />
        </Field>
        <Field label="View" name="view">
          <SegmentedControl items={ports} />
        </Field>
        <Field label="Note" name="note">
          <TextArea defaultValue="a" />
        </Field>
        <Field label="Speed" name="speed">
          <NumberField defaultValue={18} min={0} max={40} unit="knots" />
        </Field>
        <Field label="Load" name="load">
          <Slider defaultValue={30} />
        </Field>
        <Button type="submit">Send</Button>
        <button type="reset">Undo</button>
      </Form>,
    );
    await screen.getByRole('checkbox', { name: 'Terms' }).click();
    await screen.getByRole('group', { name: 'Calls' }).getByRole('checkbox', { name: 'Sundholm' }).click();
    await screen.getByRole('radiogroup', { name: 'Home port' }).getByRole('radio', { name: 'Sundholm' }).click();
    await screen.getByRole('switch', { name: 'Night' }).click();
    await screen.getByRole('radiogroup', { name: 'View' }).getByRole('radio', { name: 'Sundholm' }).click();
    await userEvent.fill(screen.getByRole('textbox', { name: 'Note' }), 'b');
    await userEvent.fill(screen.getByRole('textbox', { name: 'Speed' }), '20');
    screen.getByRole('slider', { name: 'Load' }).element().focus();
    await userEvent.keyboard('{ArrowRight}');
    const send = screen.getByRole('button', { name: 'Send' });
    await send.click();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
    await screen.getByRole('button', { name: 'Undo' }).click();
    await settle();
    await send.click();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(2);
    expect(onFormSubmit.mock.calls).toEqual([
      [
        {
          terms: false,
          calls: ['veldhaven', 'sundholm'],
          home: 'sundholm',
          night: true,
          view: 'sundholm',
          note: 'b',
          speed: 20,
          load: 31,
        },
      ],
      [
        {
          terms: true,
          calls: ['veldhaven'],
          home: 'veldhaven',
          night: false,
          view: 'veldhaven',
          note: 'a',
          speed: 18,
          load: 30,
        },
      ],
    ]);
  });

  test('sends again after an error of the server, and shows the next answer', async () => {
    const onFormSubmit = vi.fn();
    function Page(): React.ReactElement {
      const [errors, setErrors] = React.useState<Record<string, string>>();
      return (
        <Form
          errors={errors}
          onFormSubmit={() => {
            onFormSubmit();
            setErrors({ ship: 'Not saved. Try again.' });
          }}
        >
          <Field label="Ship" name="ship">
            <TextField defaultValue="Tij" />
          </Field>
          <Button type="submit">Send</Button>
          <Button type="reset">Undo</Button>
        </Form>
      );
    }
    const screen = await renderIn(design, <Page />);
    const send = screen.getByRole('button', { name: 'Send' });
    for (const time of [1, 2, 3]) {
      // oxlint-disable no-await-in-loop -- One click after the other.
      await send.click();
      await expect.poll(() => onFormSubmit.mock.calls.length).toBe(time);
      await expect.poll(messages).toEqual(['Not saved. Try again.']);
      await expect.element(screen.getByRole('textbox')).toHaveFocus();
      // oxlint-enable no-await-in-loop
    }
    await screen.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(messages).toEqual([]);
  });

  test('is not sent with the form of a dialog in it, and does not know the fields there', async () => {
    const outer = vi.fn();
    const outerReset = vi.fn();
    const inner = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => outer(values)} onReset={outerReset}>
        <Field label="Ship" name="ship">
          <TextField defaultValue="Tij" />
        </Field>
        <Dialog defaultOpen title="Berth">
          <Field label="Loose" name="loose" required>
            <TextField />
          </Field>
          <Form onFormSubmit={(values) => inner(values)}>
            <Field label="Quay" name="quay" required>
              <TextField />
            </Field>
            <Button type="submit">Send the quay</Button>
            <button type="reset">Undo the quay</button>
          </Form>
        </Dialog>
        <Button type="submit">Send</Button>
      </Form>,
    );
    const send = screen.getByRole('button', { name: 'Send the quay' });
    await send.click();
    await expect.poll(messages).toHaveLength(1);
    await userEvent.fill(screen.getByRole('textbox', { name: 'Quay' }), '7');
    await send.click();
    await expect.poll(() => inner.mock.calls).toEqual([[{ quay: '7' }]]);
    await screen.getByText('Undo the quay').click();
    await settle();
    expect(outer).not.toHaveBeenCalled();
    expect(outerReset).not.toHaveBeenCalled();
    // The dialog lies over this button.
    document.querySelector<HTMLFormElement>('[data-slot="form"]')!.requestSubmit();
    await expect.poll(() => outer.mock.calls).toEqual([[{ ship: 'Tij' }]]);
  });
});
