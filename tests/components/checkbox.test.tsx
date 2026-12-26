import { Button, Checkbox, Field, Fieldset, Form } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

describe.each(designs)('Checkbox in $id', (design) => {
  test('has its words as name and description', async () => {
    const screen = await renderIn(design, <Checkbox label="Mail" description="At once" />);
    const box = screen.getByRole('checkbox', { name: 'Mail' });
    await expect.element(box).toHaveAccessibleDescription('At once');
  });

  test('takes a click on the box, the label and the description, once each', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(
      design,
      <Checkbox label="Mail" description="At once" onCheckedChange={onCheckedChange} />,
    );
    await screen.getByRole('checkbox').click();
    await screen.getByText('Mail').click();
    // The label lies over the description.
    await screen.getByText('At once').click({ force: true });
    expect(onCheckedChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  test('does not change when people follow a link in its description', async () => {
    const screen = await renderIn(
      design,
      <Checkbox
        label="Rules"
        description={
          <>
            Read the <a href="#rules">rules</a>
          </>
        }
      />,
    );
    await screen.getByRole('link', { name: 'rules' }).click();
    expect(location.hash).toBe('#rules');
    await expect.element(screen.getByRole('checkbox')).not.toBeChecked();
  });

  test('changes with Space, and not when it is read-only', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Checkbox label="Mail" onCheckedChange={onCheckedChange} />
        <Checkbox label="Letter" readOnly onCheckedChange={onCheckedChange} />
      </>,
    );
    await pressTab();
    await userEvent.keyboard(' ');
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await pressTab();
    await expect.element(screen.getByRole('checkbox', { name: 'Letter' })).toHaveFocus();
    await userEvent.keyboard(' ');
    await screen.getByText('Letter').click();
    expect(onCheckedChange).toHaveBeenCalledOnce();
  });

  test('keeps the value of a parent that says no', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(design, <Checkbox label="Mail" checked={false} onCheckedChange={onCheckedChange} />);
    await screen.getByText('Mail').click();
    await screen.getByText('Mail').click();
    expect(onCheckedChange.mock.calls).toEqual([[true], [true]]);
    await expect.element(screen.getByRole('checkbox')).not.toBeChecked();
  });

  test('that is mixed becomes checked with one click, and has a drawing of its own', async () => {
    function Some(): React.ReactElement {
      const [checked, setChecked] = React.useState<boolean | 'mixed'>('mixed');
      return (
        <Checkbox
          label="All"
          checked={checked === true}
          indeterminate={checked === 'mixed'}
          onCheckedChange={setChecked}
          invalid
        />
      );
    }
    const screen = await renderIn(design, <Some />);
    const box = screen.getByRole('checkbox', { name: 'All' });
    await expect.element(box).toHaveAttribute('aria-checked', 'mixed');
    await expect.element(box).toBeInvalid();
    expect(slot('checkbox-mark').querySelector('[data-icon="checkMixed"]')).not.toBeNull();
    await screen.getByText('All').click();
    await expect.element(box).toHaveAttribute('aria-checked', 'true');
    expect(slot('checkbox-mark').querySelector('[data-icon="check"]')).not.toBeNull();
  });

  test('sends its value with a form and goes back on reset', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Return" name="return">
          <Checkbox defaultChecked />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Undo</Button>
      </Form>,
    );
    const box = screen.getByRole('checkbox', { name: 'Return' });
    // The label belongs to the field, and the box has none.
    await screen.getByText('Return').click();
    await expect.element(box).not.toBeChecked();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ return: false }]]);
    await screen.getByRole('button', { name: 'Undo' }).click();
    await expect.element(box).toBeChecked();
  });

  test('that is required stops the form until it is on', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Rules" name="rules" description="Two pages" required>
          <Checkbox />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    const box = screen.getByRole('checkbox', { name: 'Rules' });
    await expect.element(box).toHaveAccessibleDescription('Two pages');
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await expect.element(box).toHaveFocus();
    await expect.element(box).toBeInvalid();
    expect(slots('field-error-text')).toHaveLength(1);
    await box.click();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ rules: true }]]);
  });

  test('with words of its own in a field keeps its own name', async () => {
    const screen = await renderIn(
      design,
      <Field label="Lanes">
        <Checkbox label="Keep one free" />
      </Field>,
    );
    await expect.element(screen.getByRole('checkbox', { name: 'Keep one free' })).toBeInTheDocument();
    await screen.getByText('Lanes').click();
    await expect.element(screen.getByRole('checkbox')).not.toBeChecked();
  });

  test('is off in a disabled fieldset, and only then', async () => {
    const onCheckedChange = vi.fn();
    const screen = await renderIn(
      design,
      <Fieldset legend="Signals" disabled>
        <Checkbox label="Mail" onCheckedChange={onCheckedChange} />
      </Fieldset>,
    );
    await expect.element(screen.getByRole('checkbox', { name: 'Mail' })).toBeDisabled();
    await screen.getByText('Mail').click({ force: true });
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  test('stands beside the first line of its words, in both directions', async () => {
    for (const direction of ['ltr', 'rtl'] as const) {
      // oxlint-disable-next-line no-await-in-loop -- One page after the other.
      const screen = await renderIn(
        design,
        <div style={{ inlineSize: 160 }}>
          <Checkbox label="Hold this place until all vehicles of a booking are on board" />
        </div>,
        { direction },
      );
      const box = slot('checkbox-box').getBoundingClientRect();
      const words = slot('checkbox-label').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(slot('checkbox-label'));
      const [line = words, ...others] = range.getClientRects();
      expect(others.length).toBeGreaterThan(0);
      expect(Math.abs(box.top + box.height / 2 - (line.top + line.height / 2))).toBeLessThanOrEqual(1);
      expect(direction === 'ltr' ? box.right <= words.left : box.left >= words.right).toBe(true);
      // oxlint-disable-next-line no-await-in-loop -- One page after the other.
      await screen.unmount();
    }
  });
});
