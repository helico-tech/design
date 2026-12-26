import { Field, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('TextField in $id', (design) => {
  test('keeps its own value, and reports each change', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <TextField aria-label="Ship" defaultValue="Tij" onValueChange={(value) => onValueChange(value)} />,
    );
    const input = screen.getByRole('textbox', { name: 'Ship' });
    await expect.element(input).toHaveValue('Tij');
    await userEvent.type(input, '1');
    await expect.element(input).toHaveValue('Tij1');
    expect(onValueChange).toHaveBeenLastCalledWith('Tij1');
  });

  test.each(['ltr', 'rtl'] as const)(
    'starts words of another direction where the field starts, %s',
    async (direction) => {
      const screen = await renderIn(
        design,
        <>
          <TextField aria-label="Arabic" dir="auto" defaultValue="شهادة" />
          <TextField aria-label="English" dir="auto" defaultValue="Papers" />
        </>,
        { direction },
      );
      for (const name of ['Arabic', 'English']) {
        const input = screen.getByRole('textbox', { name }).element();
        expect(getComputedStyle(input).textAlign).toBe(direction === 'rtl' ? 'right' : 'left');
      }
    },
  );

  test('shows only what the parent gives it when it is controlled', async () => {
    function Upper(): React.ReactElement {
      const [value, setValue] = React.useState('A');
      return <TextField aria-label="Code" value={value} onValueChange={(next) => setValue(next.toUpperCase())} />;
    }
    const screen = await renderIn(design, <Upper />);
    await userEvent.type(screen.getByRole('textbox'), 'bc');
    await expect.element(screen.getByRole('textbox')).toHaveValue('ABC');
  });

  test('empties a search with the button and with Escape', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <TextField
        type="search"
        aria-label="Search"
        defaultValue="Sund"
        onValueChange={(value) => onValueChange(value)}
      />,
    );
    const input = screen.getByRole('searchbox', { name: 'Search' });
    await screen.getByRole('button', { name: 'Clear' }).click();
    await expect.element(input).toHaveValue('');
    await expect.element(input).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith('');
    expect(document.querySelector('[data-slot="text-field-clear"]')).toBeNull();
    await userEvent.keyboard('Tij');
    await userEvent.keyboard('{Escape}');
    await expect.element(input).toHaveValue('');
  });

  test('focuses the input when somebody presses beside the text', async () => {
    const screen = await renderIn(design, <TextField aria-label="Speed" suffix="knots" defaultValue="18" />);
    await screen.getByText('knots').click();
    await expect.element(screen.getByRole('textbox')).toHaveFocus();
    // A second press must not take the focus away again.
    await screen.getByText('knots').click();
    await expect.element(screen.getByRole('textbox')).toHaveFocus();
  });

  test('cannot be changed while read-only or disabled', async () => {
    const screen = await renderIn(
      design,
      <>
        <TextField type="search" aria-label="Read" readOnly defaultValue="Fixed" />
        <TextField type="search" aria-label="Off" disabled defaultValue="Fixed" />
      </>,
    );
    await screen.getByRole('searchbox', { name: 'Read' }).click();
    await userEvent.keyboard('x');
    await expect.element(screen.getByRole('searchbox', { name: 'Read' })).toHaveValue('Fixed');
    await expect.element(screen.getByRole('searchbox', { name: 'Off' })).toBeDisabled();
    // Nothing to clear when nothing can change.
    expect(document.querySelector('[data-slot="text-field-clear"]')).toBeNull();
  });

  test('gives the ref the input and the class the frame', async () => {
    const ref = React.createRef<HTMLInputElement>();
    await renderIn(design, <TextField ref={ref} aria-label="Ship" className="mine" />);
    expect(ref.current).toBe(slot('text-field-input'));
    expect(slot('field-frame').className).toBe('mine');
  });

  test('has nothing to clear while its field is disabled', async () => {
    await renderIn(
      design,
      <Field label="Search" disabled>
        <TextField type="search" defaultValue="Tij" />
      </Field>,
    );
    expect(slots('text-field-clear')).toHaveLength(0);
    expect(slot('field-frame').dataset['disabled']).toBe('');
  });
});
