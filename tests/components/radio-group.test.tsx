import { Button, type ChoiceOption, Field, Fieldset, Form, RadioGroup } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, pressTabBack, renderIn, settle, slots } from '../support/render';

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

const quays = [
  { value: 'north', label: 'North' },
  { value: 'east', label: 'East', disabled: true },
  { value: 'south', label: 'South' },
  { value: 'west', label: 'West' },
] as const satisfies readonly ChoiceOption[];

describe.each(designs)('RadioGroup in $id', (design) => {
  test('gives its own element to the app', async () => {
    const ref = vi.fn();
    const screen = await renderIn(design, <RadioGroup aria-label="Quay" items={quays} ref={ref} />);
    expect(ref.mock.calls).toEqual([[slots('radio-group')[0]]]);
    await screen.unmount();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  test('moves and chooses with the arrow keys, around the ends and over a disabled option', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <RadioGroup aria-label="Quay" items={quays} defaultValue="north" onValueChange={onValueChange} />
        <Button>Next</Button>
      </>,
    );
    await pressTab();
    await expect.element(screen.getByRole('radio', { name: 'North' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange.mock.calls).toEqual([['south'], ['west'], ['north'], ['west']]);
    await expect.element(screen.getByRole('radio', { name: 'West' })).toBeChecked();
    // One stop for all of them, at the one that is chosen.
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await pressTabBack();
    await expect.element(screen.getByRole('radio', { name: 'West' })).toHaveFocus();
  });

  test('turns left and right around with the reading direction', async () => {
    const screen = await renderIn(
      design,
      <RadioGroup aria-label="Quay" orientation="horizontal" items={quays} defaultValue="north" />,
      { direction: 'rtl' },
    );
    const [north, , south] = slots('radio-option').map((option) => option.getBoundingClientRect());
    expect(south!.right).toBeLessThan(north!.left);
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(screen.getByRole('radio', { name: 'South' })).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('radio', { name: 'North' })).toBeChecked();
  });

  test('starts without a choice, and Space makes one', async () => {
    const screen = await renderIn(design, <RadioGroup aria-label="Quay" items={quays} />);
    await pressTab();
    const north = screen.getByRole('radio', { name: 'North' });
    await expect.element(north).toHaveFocus();
    await expect.element(north).not.toBeChecked();
    await userEvent.keyboard(' ');
    await expect.element(north).toBeChecked();
  });

  test('takes a click anywhere on a card, but not on a link in it', async () => {
    const screen = await renderIn(design, <RadioGroup aria-label="Way" appearance="card" items={ways} />);
    // The label lies over the description.
    await screen.getByText(/^At once/).click({ force: true });
    await expect.element(screen.getByRole('radio', { name: 'Mail' })).toBeChecked();
    await screen.getByText('Text message').click();
    await screen.getByRole('link', { name: 'More' }).click();
    await expect.element(screen.getByRole('radio', { name: 'Text message' })).toBeChecked();
    await screen.getByText('Post').click({ force: true });
    await expect.element(screen.getByRole('radio', { name: 'Text message' })).toBeChecked();
  });

  test('that is read-only lets the focus move and keeps its value', async () => {
    const screen = await renderIn(design, <RadioGroup aria-label="Way" readOnly items={ways} defaultValue="mail" />);
    screen.getByRole('radio', { name: 'Mail' }).element().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(screen.getByRole('radio', { name: 'Text message' })).toHaveFocus();
    await expect.element(screen.getByRole('radio', { name: 'Mail' })).toBeChecked();
  });

  test('keeps the value of a parent that says no', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <RadioGroup aria-label="Quay" items={quays} value="north" onValueChange={onValueChange} />,
    );
    await screen.getByText('South').click();
    expect(onValueChange.mock.calls).toEqual([['south']]);
    await expect.element(screen.getByRole('radio', { name: 'North' })).toBeChecked();
    await expect.element(screen.getByRole('radio', { name: 'South' })).not.toBeChecked();
  });

  test('that is required stops the form, then sends its value, and goes back to nothing on reset', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Quay" name="quay" description="Of three" required>
          <RadioGroup items={quays} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Undo</Button>
      </Form>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Quay' });
    await expect.element(group).toHaveAccessibleDescription('Of three');
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(slots('field-error-text')).toHaveLength(1);
    await screen.getByText('South').click();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ quay: 'south' }]]);
    await screen.getByRole('button', { name: 'Undo' }).click();
    for (const name of ['North', 'East', 'South', 'West']) {
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      await expect.element(screen.getByRole('radio', { name })).not.toBeChecked();
    }
  });

  test('goes back to its first value on reset', async () => {
    const screen = await renderIn(
      design,
      <Form>
        <RadioGroup aria-label="Quay" items={quays} defaultValue="west" />
        <Button type="reset">Undo</Button>
      </Form>,
    );
    await screen.getByText('South').click();
    await screen.getByRole('button', { name: 'Undo' }).click();
    await expect.element(screen.getByRole('radio', { name: 'West' })).toBeChecked();
  });

  test('takes its name from the fieldset around it, and is off with it', async () => {
    const screen = await renderIn(
      design,
      <Fieldset legend="Quay" disabled>
        <RadioGroup items={quays} />
      </Fieldset>,
    );
    await expect.element(screen.getByRole('radiogroup', { name: 'Quay' })).toBeInTheDocument();
    await expect.element(screen.getByRole('radio', { name: 'North' })).toBeDisabled();
  });
});
