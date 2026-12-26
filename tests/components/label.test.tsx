import { Checkbox, Label, Select, Slider, TextField } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('Label in $id', (design) => {
  test('names its control, and a click on it presses a box', async () => {
    const screen = await renderIn(
      design,
      <>
        <Label htmlFor="mail">Mail</Label>
        <Checkbox id="mail" />
        <Label htmlFor="port">Port</Label>
        <Select id="port" items={[{ value: 'veldhaven', label: 'Veldhaven' }]} />
        <Label htmlFor="load">Load</Label>
        <Slider id="load" />
      </>,
    );
    await screen.getByText('Mail').click();
    await expect.element(screen.getByRole('checkbox', { name: 'Mail' })).toBeChecked();
    await expect.element(screen.getByRole('combobox', { name: 'Port' })).toBeVisible();
    await expect.element(screen.getByRole('slider', { name: 'Load' })).toBeVisible();
  });

  test('focuses a field with a click', async () => {
    const screen = await renderIn(
      design,
      <>
        <Label htmlFor="ship">Ship</Label>
        <TextField id="ship" />
      </>,
    );
    await screen.getByText('Ship').click();
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toHaveFocus();
  });

  test('keeps its mark out of the name, and says that a field may stay empty', async () => {
    const screen = await renderIn(
      design,
      <>
        <Label htmlFor="ship" required>
          Ship
        </Label>
        <TextField id="ship" required />
        <Label htmlFor="sign" optional disabled>
          Call sign
        </Label>
        <TextField id="sign" disabled />
      </>,
    );
    await expect.element(screen.getByRole('textbox', { name: 'Ship', exact: true })).toBeRequired();
    await expect.element(screen.getByRole('textbox', { name: 'Call sign optional', exact: true })).toBeDisabled();
    await expect.element(slot('label-required')).toBeVisible();
  });
});
