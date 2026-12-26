import { Button, Field, Fieldset, Form, FormSection, Label, Switch } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

describe.each(designs)('Switch in $id', (design) => {
  test('has its words as name and description, and a click on them counts once', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(
      design,
      <Switch label="Night" description="From ten" onCheckedChange={onCheckedChange} />,
    );
    const control = screen.getByRole('switch', { name: 'Night' });
    await expect.element(control).toHaveAccessibleDescription('From ten');
    await control.click();
    await screen.getByText('Night').click();
    // The label lies over the description.
    await screen.getByText('From ten').click({ force: true });
    expect(onCheckedChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  test('changes with the label of an app, Enter and Space', async () => {
    const screen = await renderIn(
      design,
      <>
        <Label htmlFor="night">Night</Label>
        <Switch id="night" />
      </>,
    );
    await screen.getByText('Night').click();
    const control = screen.getByRole('switch', { name: 'Night' });
    await expect.element(control).toBeChecked();
    control.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(control).not.toBeChecked();
    await userEvent.keyboard(' ');
    await expect.element(control).toBeChecked();
  });

  test('keeps the value of a parent that says no', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(design, <Switch label="Night" checked onCheckedChange={onCheckedChange} />);
    await screen.getByText('Night').click();
    expect(onCheckedChange.mock.calls).toEqual([[false]]);
    await expect.element(screen.getByRole('switch')).toBeChecked();
  });

  test('keeps the focus and its value when it is read-only', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(design, <Switch label="Night" readOnly onCheckedChange={onCheckedChange} />);
    await pressTab();
    await expect.element(screen.getByRole('switch')).toHaveFocus();
    await userEvent.keyboard(' ');
    await screen.getByText('Night').click();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  test('sends its value with a form and goes back on reset', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Night" name="night">
          <Switch />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Undo</Button>
      </Form>,
    );
    // The label belongs to the field, and the switch has none.
    await screen.getByText('Night').click();
    const control = screen.getByRole('switch', { name: 'Night' });
    await expect.element(control).toBeChecked();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ night: true }]]);
    await screen.getByRole('button', { name: 'Undo' }).click();
    await expect.element(control).not.toBeChecked();
  });

  test('is wrong with the prop, and off in a disabled fieldset', async () => {
    const screen = await renderIn(
      design,
      <>
        <Switch label="Night" invalid />
        <Fieldset legend="Harbour" disabled>
          <Switch label="Ramp" />
        </Fieldset>
      </>,
    );
    await expect.element(screen.getByRole('switch', { name: 'Night' })).toBeInvalid();
    await expect.element(screen.getByRole('switch', { name: 'Ramp' })).toBeDisabled();
  });
});

describe.each(packagedDesigns)('Switch in $id', (design) => {
  test('has its thumb at the end when it is on, in both directions', async () => {
    for (const direction of ['ltr', 'rtl'] as const) {
      for (const on of [false, true]) {
        // oxlint-disable-next-line no-await-in-loop -- One page after the other.
        const screen = await renderIn(design, <Switch aria-label="Night" defaultChecked={on} />, { direction });
        const track = slot('switch-track').getBoundingClientRect();
        const thumb = slot('switch-thumb').getBoundingClientRect();
        const [left, right] = [thumb.left - track.left, track.right - thumb.right];
        expect(on === (direction === 'ltr') ? left > right : left < right, `${direction} ${on ? 'on' : 'off'}`).toBe(
          true,
        );
        // The same space at both ends, and a round thumb.
        expect(Math.min(left, right)).toBeCloseTo(thumb.top - track.top, 0);
        expect(thumb.width).toBeCloseTo(thumb.height, 1);
        // oxlint-disable-next-line no-await-in-loop -- One page after the other.
        await screen.unmount();
      }
    }
  });

  test('ends on the line where the row of the settings ends', async () => {
    await renderIn(
      design,
      <FormSection title="Harbour">
        <Field label="Night">
          <Switch />
        </Field>
      </FormSection>,
    );
    const row = slot('field');
    // A design may give each row a ground of its own, and then the row has the space around its content.
    const end = row.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(row).paddingRight);
    expect(Math.abs(end - slot('switch-track').getBoundingClientRect().right)).toBeLessThanOrEqual(1);
  });
});
