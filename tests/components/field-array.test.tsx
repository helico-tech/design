import { Field, FieldArray, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

const initial = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
];

function Example(): React.ReactElement {
  const [items, setItems] = React.useState(initial);
  return (
    <form>
      <FieldArray
        label="Travelers"
        min={1}
        max={3}
        items={items}
        getName={(item) => item.name}
        onAdd={() => setItems([...items, { id: 'c', name: 'C' }])}
        onRemove={(id) => setItems(items.filter((item) => item.id !== id))}
        onMove={setItems}
        renderItem={({ id, name }) => (
          <Field label={`Traveler ${name}`}>
            <TextField name={id} defaultValue={name} />
          </Field>
        )}
      />
    </form>
  );
}

describe.each(designs)('FieldArray in $id', (design) => {
  test('focuses an added row, keeps its input by ID on move, and moves focus on removal', async () => {
    await page.viewport(320, 660);
    const screen = await renderIn(design, <Example />, { direction: 'rtl' });
    await screen.getByRole('button', { name: 'Add' }).click();
    const field = screen.getByRole('textbox', { name: 'Traveler C' });
    await userEvent.keyboard('at');
    await expect.element(field).toHaveFocus();
    await expect.element(field).toHaveValue('Cat');
    expect(screen.getByRole('button', { name: 'Add' }).element().getAttribute('aria-disabled')).toBe('true');
    const move = screen.getByRole('button', { name: /Move C/ });
    (move.element() as HTMLElement).focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    const form = screen.container.querySelector('form')!;
    expect([...new FormData(form).entries()]).toEqual([
      ['a', 'A'],
      ['c', 'Cat'],
      ['b', 'B'],
    ]);
    await expect.element(move).toHaveFocus();
    await userEvent.dragAndDrop(move, screen.getByRole('textbox', { name: 'Traveler B' }));
    expect([...new FormData(form).entries()]).toEqual([
      ['a', 'A'],
      ['b', 'B'],
      ['c', 'Cat'],
    ]);
    expect(screen.getByRole('menu').query()).toBeNull();
    const remove = screen.getByRole('button', { name: 'Remove C' });
    (remove.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect([...new FormData(form).keys()]).toEqual(['a', 'b']);
    await expect.poll(() => slot('field-array').contains(document.activeElement)).toBe(true);
    expect(slot('field-array').scrollWidth).toBeLessThanOrEqual(320);
  });
});
