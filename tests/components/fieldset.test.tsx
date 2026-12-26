import {
  Button,
  Checkbox,
  CheckboxGroup,
  type ChoiceOption,
  DesignProvider,
  Dialog,
  Field,
  Fieldset,
  NumberField,
  RadioGroup,
  Select,
  Slider,
  Switch,
  TextArea,
  TextField,
  Toggle,
  ToggleGroup,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const ways = [
  {
    value: 'mail',
    label: 'Mail',
    description: (
      <>
        At once. <a href="#more">More</a>
      </>
    ),
  },
  { value: 'text', label: 'Text message' },
  { value: 'post', label: 'Post', disabled: true },
] as const satisfies readonly ChoiceOption[];

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

describe.each(designs)('Fieldset in $id', (design) => {
  test('switches off everything in it when it is disabled, and names its groups', async () => {
    const screen = await renderIn(
      design,
      <Fieldset legend="All" description="Help" error="Wrong" disabled>
        <Checkbox label="A" />
        <Switch label="B" />
        <CheckboxGroup items={ways} />
        <RadioGroup items={ways} />
        <NumberField aria-label="C" />
        <Slider aria-label="D" />
        <TextArea aria-label="E" />
        <TextField aria-label="F" />
        <Select aria-label="G" items={ways.map(({ value, label }) => ({ value, label }))} />
        <Toggle label="H" />
        <ToggleGroup label="I" items={ways} />
        <Button>J</Button>
        <Toolbar label="K">
          <ToolbarButton>L</ToolbarButton>
        </Toolbar>
      </Fieldset>,
    );
    const roles = ['checkbox', 'switch', 'radio', 'textbox', 'slider', 'combobox', 'button'] as const;
    const left = roles.flatMap((role) =>
      screen
        .getByRole(role)
        .elements()
        .filter((element) => !element.matches(':disabled, [aria-disabled="true"], [data-disabled]'))
        .map((element) => `${role} ${element.getAttribute('aria-label') ?? element.textContent}`),
    );
    expect(left).toEqual([]);
    await expect.element(screen.getByRole('radiogroup', { name: 'All' })).toBeVisible();
    // The fieldset itself and the group of boxes.
    expect(screen.getByRole('group', { name: 'All' }).elements()).toHaveLength(2);
    // A screen reader only takes a legend that comes first.
    expect(slot('fieldset').firstElementChild).toBe(slot('fieldset-legend'));
  });

  test('has the legend as its name, and help and error as its description', async () => {
    const screen = await renderIn(
      design,
      <Fieldset legend="Address" description="For the papers." error="Not in the harbour." aria-describedby="more">
        <TextField aria-label="Quay" />
        <p id="more">Ask the agent.</p>
      </Fieldset>,
    );
    const group = screen.getByRole('group', { name: 'Address' });
    await expect.element(group).toHaveAccessibleDescription('Ask the agent. For the papers. Not in the harbour.');
    await expect.element(screen.getByRole('alert')).toHaveTextContent('Not in the harbour.');
    // The mistake is about the group, not about each field in it.
    await expect.element(screen.getByRole('textbox')).not.toBeInvalid();
  });

  test('keeps its fields out of the form when it is disabled', async () => {
    const form = (disabled: boolean): React.ReactElement => (
      <DesignProvider design={design}>
        <form>
          <Fieldset legend="Address" disabled={disabled}>
            <TextField aria-label="Quay" name="quay" defaultValue="Kade 14" />
            <Checkbox label="Night" name="night" defaultChecked />
            <Select aria-label="Port" name="port" items={ports} defaultValue="veldhaven" />
            <RadioGroup name="way" items={ways} defaultValue="mail" />
            <Slider aria-label="Load" name="load" defaultValue={4} />
          </Fieldset>
        </form>
      </DesignProvider>
    );
    const names = (): string[] => [...new FormData(document.querySelector('form')!).keys()].toSorted();
    const screen = await renderIn(design, form(false));
    await expect.poll(names).toEqual(['load', 'night', 'port', 'quay', 'way']);
    await screen.rerender(form(true));
    await expect.poll(names).toEqual([]);
  });

  test('leaves the fields of a dialog alone that opens from it', async () => {
    const screen = await renderIn(
      design,
      <Fieldset legend="Address" disabled>
        <TextField aria-label="Quay" />
        <Dialog title="Why" defaultOpen>
          <TextField aria-label="Reason" />
          <Checkbox label="Tell me" />
        </Dialog>
      </Fieldset>,
    );
    const reason = screen.getByRole('textbox', { name: 'Reason' });
    await expect.element(reason).toBeEnabled();
    await reason.fill('Closed');
    await expect.element(reason).toHaveValue('Closed');
    await screen.getByText('Tell me').click();
    await expect.element(screen.getByRole('checkbox', { name: 'Tell me' })).toBeChecked();
  });

  test('joins its fields into one box without gaps, and still names each of them', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Fieldset legend="Address" layout="joined">
          <Field label="Quay">
            <TextField placeholder="Quay" />
          </Field>
          <Field label="Port">
            <Select items={ports} defaultValue="veldhaven" />
          </Field>
        </Fieldset>
      </div>,
    );
    await expect.element(screen.getByRole('textbox', { name: 'Quay' })).toBeVisible();
    await expect.element(screen.getByRole('combobox', { name: 'Port' })).toBeVisible();
    const [quay, port] = slots('field').map((field) => field.getBoundingClientRect());
    expect(port!.top - quay!.bottom).toBeLessThanOrEqual(1);
    expect(quay!.width).toBe(port!.width);
    expect(slots('field').map((field) => field.dataset['appearance'])).toEqual(['cell', 'cell']);
  });
});
