import { Dialog, Field, FieldArray, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';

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
  test('focuses its own new row rather than a nested row', async () => {
    function Nested(): React.ReactElement {
      const [items, setItems] = React.useState(initial);
      return (
        <FieldArray
          label="Outer"
          items={items}
          getName={(item) => item.name}
          onAdd={() => setItems([...items, { id: 'c', name: 'C' }])}
          onRemove={() => undefined}
          renderItem={({ name }) => (
            <>
              <TextField aria-label={name} />
              <FieldArray
                label={`Inner ${name}`}
                items={initial}
                getName={(item) => item.name}
                onAdd={() => undefined}
                onRemove={() => undefined}
                renderItem={({ id }) => <TextField aria-label={name + id} />}
              />
            </>
          )}
        />
      );
    }
    const screen = await renderIn(design, <Nested />);
    await screen.getByRole('button', { name: 'Add', exact: true }).last().click();
    await expect.element(screen.getByRole('textbox', { name: 'C', exact: true })).toHaveFocus();
  });

  test('a declined add does not move focus when a later row arrives', async () => {
    const view = (late: boolean) => (
      <FieldArray
        label="Travelers"
        items={late ? [...initial, { id: 'c', name: 'C' }] : initial}
        getName={(item) => item.name}
        onAdd={() => undefined}
        onRemove={() => undefined}
        renderItem={({ name }) => <TextField aria-label={name} />}
      />
    );
    const screen = await renderAgainIn(design, view(false));
    await screen.getByRole('button', { name: 'Add', exact: true }).click();
    const field = screen.getByRole('textbox', { name: 'A', exact: true });
    await field.click();
    await screen.rerender(view(true));
    await expect.element(field).toHaveFocus();
  });

  test('Escape ends a real pointer drag without dismissing the dialog', async () => {
    await page.viewport(900, 760);
    const screen = await renderIn(
      design,
      <Dialog defaultOpen title="Travelers">
        <Example />
      </Dialog>,
    );
    const handle = screen
      .getByRole('button', { name: /Move A/ })
      .element()
      .getBoundingClientRect();
    const x = handle.left + handle.width / 2;
    const y = handle.top + handle.height / 2;
    await commands.pointer('move', x, y);
    await commands.pointer('down');
    try {
      await commands.pointer('move', x, y + 20);
      await userEvent.keyboard('{Escape}');
      await expect.element(screen.getByRole('dialog')).toBeVisible();
    } finally {
      await commands.pointer('up');
    }
  });

  test('scrolls a long list while dragging at its lower edge', async () => {
    await page.viewport(900, 760);
    const entries = Array.from({ length: 12 }, (_, id) => ({ id: String(id) }));
    const screen = await renderIn(
      design,
      <div data-testid="port" style={{ height: 230, overflow: 'auto' }}>
        <FieldArray
          items={entries}
          label="Travelers"
          getName={({ id }) => id}
          onMove={() => undefined}
          onAdd={() => undefined}
          onRemove={() => undefined}
          renderItem={({ id }) => <TextField aria-label={id} />}
        />
      </div>,
    );
    const port = screen.getByTestId('port').element();
    const drag = screen.getByRole('button', { name: 'Move 0' });
    await expect.element(drag).toBeVisible();
    const handle = drag.element().getBoundingClientRect();
    const x = handle.left + handle.width / 2;
    const y = handle.top + handle.height / 2;
    await commands.pointer('move', x, y);
    await commands.pointer('down');
    try {
      await commands.pointer('move', x, port.getBoundingClientRect().bottom - 4);
      await expect.poll(() => port.scrollTop).toBeGreaterThan(30);
    } finally {
      await commands.pointer('up');
    }
  });

  test('a drop a few pixels after the last row moves there', async () => {
    await page.viewport(900, 760);
    const screen = await renderIn(design, <Example />);
    const handle = screen
      .getByRole('button', { name: /Move A/ })
      .element()
      .getBoundingClientRect();
    const last = screen.container.querySelector('[data-slot="sortable-list"]')!.getBoundingClientRect();
    const x = handle.left + handle.width / 2;
    const y = handle.top + handle.height / 2;
    await commands.pointer('move', x, y);
    await commands.pointer('down');
    try {
      await commands.pointer('move', x, last.bottom + 4);
    } finally {
      await commands.pointer('up');
    }
    expect([...new FormData(screen.container.querySelector('form')!).keys()]).toEqual(['b', 'a']);
  });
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
