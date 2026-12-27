import { SortableList } from '@helico-tech/ui/tree';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

function Stops({ orientation }: { orientation?: 'horizontal' | 'vertical' }): React.ReactElement {
  const [stops, setStops] = React.useState(['Veldhaven', 'Sundholm', 'Marsk']);
  return (
    <SortableList
      aria-label="Stops"
      items={stops}
      getKey={(stop) => stop}
      getName={(stop) => stop}
      renderItem={(stop) => stop}
      onReorder={setStops}
      canMove={(stop) => stop !== 'Marsk'}
      {...(orientation ? { orientation } : {})}
    />
  );
}
const order = (): (string | null)[] => slots('sortable-list-content').map((item) => item.textContent);

describe.each(designs)('SortableList in $id', (design) => {
  test('moves with Alt and an arrow, says where, and keeps the focus', async () => {
    const screen = await renderIn(design, <Stops />);
    const handle = screen.getByRole('button', { name: 'Move Veldhaven' });
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{ArrowDown}{/Alt}');
    expect(order()).toEqual(['Sundholm', 'Marsk', 'Veldhaven']);
    await expect.element(screen.getByText('Veldhaven: place 3 of 3')).toBeInTheDocument();
    expect(document.activeElement).toBe(handle.element());
  });

  test('goes the other way from right to left', async () => {
    const screen = await renderIn(design, <Stops orientation="horizontal" />, { direction: 'rtl' });
    (screen.getByRole('button', { name: 'Move Veldhaven' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(order()).toEqual(['Sundholm', 'Veldhaven', 'Marsk']);
  });

  test('moves with the menu, and by dragging the handle', async () => {
    const screen = await renderIn(design, <Stops />);
    await expect.element(screen.getByRole('button', { name: 'Move Marsk' })).not.toBeInTheDocument();
    await screen.getByRole('button', { name: 'Move Veldhaven' }).click();
    await screen.getByRole('menuitem', { name: 'Move to the end' }).click();
    expect(order()).toEqual(['Sundholm', 'Marsk', 'Veldhaven']);
    await screen.getByRole('button', { name: 'Move Veldhaven' }).dropTo(screen.getByText('Sundholm', { exact: true }), {
      targetPosition: { x: 120, y: 2 },
    });
    expect(order()).toEqual(['Veldhaven', 'Sundholm', 'Marsk']);
  });
});
