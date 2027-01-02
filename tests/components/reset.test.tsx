import {
  Autocomplete,
  Checkbox,
  CheckboxGroup,
  Combobox,
  NumberField,
  OtpField,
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
import { renderIn, settle } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

interface Case {
  name: string;
  /** The control with a value that the app holds. `start` is only there when the app gives a default as well. */
  // oxlint-disable-next-line typescript/no-explicit-any -- One table for values of every type.
  draw: (props: { value: any; tell: (next: unknown) => void; start?: any }) => React.ReactElement;
  value: unknown;
  start: unknown;
  /** What the form sends for `value` and for `start`. */
  sends: [string[], string[]];
}

// oxlint-disable typescript/no-unsafe-assignment -- As above.
const controls: Case[] = [
  {
    name: 'Checkbox',
    draw: ({ value, tell, start }) => (
      <Checkbox label="A" name="a" checked={value} onCheckedChange={tell} defaultChecked={start} />
    ),
    value: true,
    start: false,
    sends: [['on'], []],
  },
  {
    name: 'Switch',
    draw: ({ value, tell, start }) => (
      <Switch label="A" name="a" checked={value} onCheckedChange={tell} defaultChecked={start} />
    ),
    value: true,
    start: false,
    sends: [['on'], []],
  },
  {
    name: 'CheckboxGroup',
    draw: ({ value, tell, start }) => (
      <CheckboxGroup aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: ['sundholm'],
    start: ['veldhaven'],
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'RadioGroup',
    draw: ({ value, tell, start }) => (
      <RadioGroup aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 'sundholm',
    start: 'veldhaven',
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'SegmentedControl',
    draw: ({ value, tell, start }) => (
      <SegmentedControl aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 'sundholm',
    start: 'veldhaven',
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'Select',
    draw: ({ value, tell, start }) => (
      <Select aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 'sundholm',
    start: 'veldhaven',
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'Combobox',
    draw: ({ value, tell, start }) => (
      <Combobox aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 'sundholm',
    start: 'veldhaven',
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'Combobox with several values',
    draw: ({ value, tell, start }) => (
      <Combobox
        aria-label="A"
        name="a"
        multiple
        items={ports}
        value={value}
        onValueChange={tell}
        defaultValue={start}
      />
    ),
    value: ['sundholm'],
    start: ['veldhaven'],
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'NumberField',
    draw: ({ value, tell, start }) => (
      <NumberField aria-label="A" name="a" value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 12,
    start: 8,
    sends: [['12'], ['8']],
  },
  {
    name: 'Slider',
    draw: ({ value, tell, start }) => (
      <Slider aria-label="A" name="a" value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: [20, 40],
    start: [10, 90],
    sends: [
      ['20', '40'],
      ['10', '90'],
    ],
  },
  {
    name: 'Autocomplete',
    draw: ({ value, tell, start }) => (
      <Autocomplete aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 'two',
    start: 'one',
    sends: [['two'], ['one']],
  },
  {
    name: 'TagInput',
    draw: ({ value, tell, start }) => (
      <TagInput aria-label="A" name="a" value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: ['two', 'three'],
    start: ['one'],
    sends: [['two', 'three'], ['one']],
  },
  {
    name: 'OtpField',
    draw: ({ value, tell, start }) => (
      <OtpField aria-label="A" name="a" value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: '123456',
    start: '654321',
    sends: [['123456'], ['654321']],
  },
  {
    name: 'Listbox',
    draw: ({ value, tell, start }) => (
      <Listbox aria-label="A" name="a" items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: 'sundholm',
    start: 'veldhaven',
    sends: [['sundholm'], ['veldhaven']],
  },
  {
    name: 'Listbox with several values',
    draw: ({ value, tell, start }) => (
      <Listbox aria-label="A" name="a" multiple items={ports} value={value} onValueChange={tell} defaultValue={start} />
    ),
    value: ['sundholm'],
    start: ['veldhaven'],
    sends: [['sundholm'], ['veldhaven']],
  },
];
// oxlint-enable typescript/no-unsafe-assignment

const sent = (): FormDataEntryValue[] => new FormData(document.querySelector('form')!).getAll('a');

describe.each(designs)('The reset of a form in $id', (design) => {
  test.each(controls)('leaves a $name that the app holds as it is, and sends what people see', async (one) => {
    const tell = vi.fn();
    function Page(): React.ReactElement {
      const [value, setValue] = React.useState(one.value);
      return (
        <form>
          {one.draw({
            value,
            tell: (next) => {
              tell(next);
              setValue(next);
            },
          })}
          <button type="reset">Undo</button>
        </form>
      );
    }
    const screen = await renderIn(design, <Page />);
    await screen.getByText('Undo').click();
    await settle();
    expect(tell).not.toHaveBeenCalled();
    expect(sent()).toEqual(one.sends[0]);
  });

  test.each(controls)('asks the app for the default of a $name, and sends it', async (one) => {
    const tell = vi.fn();
    function Page(): React.ReactElement {
      const [value, setValue] = React.useState(one.value);
      return (
        <form>
          {one.draw({
            value,
            start: one.start,
            tell: (next) => {
              tell(next);
              setValue(next);
            },
          })}
          <button type="reset">Undo</button>
        </form>
      );
    }
    const screen = await renderIn(design, <Page />);
    await screen.getByText('Undo').click();
    await expect.poll(sent).toEqual(one.sends[1]);
    expect(tell.mock.calls).toEqual([[one.start]]);
    // Nothing left to change.
    await screen.getByText('Undo').click();
    await settle();
    expect(sent()).toEqual(one.sends[1]);
  });

  test('takes one click to change a box or a switch after it', async () => {
    function Page(): React.ReactElement {
      const [mail, setMail] = React.useState(true);
      const [night, setNight] = React.useState(true);
      return (
        <form onReset={() => [setMail, setNight].forEach((set) => set(false))}>
          <Checkbox label="Mail" name="a" checked={mail} onCheckedChange={setMail} />
          <Switch label="Night" name="a" checked={night} onCheckedChange={setNight} />
          <button type="reset">Undo</button>
        </form>
      );
    }
    const screen = await renderIn(design, <Page />);
    await screen.getByText('Undo').click();
    await expect.element(screen.getByRole('checkbox')).not.toBeChecked();
    await expect.poll(sent).toEqual([]);
    await screen.getByText('Mail').click();
    await screen.getByText('Night').click();
    await expect.element(screen.getByRole('checkbox')).toBeChecked();
    await expect.element(screen.getByRole('switch')).toBeChecked();
    expect(sent()).toEqual(['on', 'on']);
  });

  test('changes nothing when the app stops it, or when it was another form', async () => {
    const screen = await renderIn(
      design,
      <>
        <form onReset={(event) => event.preventDefault()}>
          <Checkbox label="Mail" name="a" />
          <TextField aria-label="Ship" type="search" />
          <button type="reset">Undo</button>
        </form>
        <form>
          <button type="reset">Undo the other</button>
        </form>
      </>,
    );
    await screen.getByText('Mail').click();
    await userEvent.fill(screen.getByRole('searchbox'), 'Tij');
    await screen.getByText('Undo', { exact: true }).click();
    await screen.getByText('Undo the other').click();
    await settle();
    await expect.element(screen.getByRole('checkbox')).toBeChecked();
    await expect.element(screen.getByRole('searchbox')).toHaveValue('Tij');
    expect(sent()).toEqual(['on']);
  });

  test('leaves text that the app holds alone', async () => {
    const screen = await renderIn(
      design,
      <form>
        <TextField aria-label="Ship" name="a" value="Tij" />
        <TextArea aria-label="Note" name="a" value="Late" showCount />
        <button type="reset">Undo</button>
      </form>,
    );
    await screen.getByText('Undo').click();
    await settle();
    expect(sent()).toEqual(['Tij', 'Late']);
  });

  test('shows the default in a number field that people are typing in', async () => {
    const onValueChange = vi.fn();
    function Page(): React.ReactElement {
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.currentTarget.reset();
          }}
        >
          <NumberField aria-label="Load" name="a" defaultValue={8} onValueChange={onValueChange} />
          <NumberField aria-label="Empty" name="b" onValueChange={onValueChange} />
          <button type="submit">Send</button>
        </form>
      );
    }
    const screen = await renderIn(design, <Page />);
    const load = screen.getByRole('textbox', { name: 'Load' });
    await load.click();
    (load.element() as HTMLInputElement).setSelectionRange(1, 1);
    await userEvent.keyboard('5{Enter}');
    await expect.element(load).toHaveValue('8');
    await expect.element(load).toHaveFocus();
    const empty = screen.getByRole('textbox', { name: 'Empty' });
    await empty.click();
    await userEvent.keyboard('5{Enter}');
    await expect.element(empty).toHaveValue('');
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(sent()).toEqual(['8']);
    expect(onValueChange.mock.calls).toEqual([[85], [8], [5], [null]]);
  });

  test('does not tell the app of a RadioGroup that nothing is chosen, because its types do not have that', async () => {
    const tell = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <RadioGroup aria-label="A" name="a" items={ports} value="sundholm" defaultValue={null} onValueChange={tell} />
        <button type="reset">Reset</button>
      </form>,
    );
    await screen.getByText('Reset').click();
    await settle();
    expect(tell).not.toHaveBeenCalled();
    expect(new FormData(document.querySelector('form')!).getAll('a')).toEqual(['sundholm']);
  });
});
