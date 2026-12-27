import { only } from '@helico-tech/ui';
import { Tree, type TreeMove, type TreeProps } from '@helico-tech/ui/tree';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { movePlace, type Place, places } from '../../apps/showcase/src/data/places';
import { designs } from '../support/designs';
import { pressTab, renderIn, slots } from '../support/render';

function Places(props: Partial<TreeProps<Place>>): React.ReactElement {
  const [items, setItems] = React.useState(places);
  return (
    <Tree
      label="Places"
      items={items}
      getKey={({ id }) => id}
      getName={({ name }) => name}
      getChildren={({ children }) => children}
      canOpen={({ children }) => children !== undefined}
      renderItem={({ name }) => ({ title: name })}
      {...props}
      onMove={
        props.onMove &&
        ((move) => {
          props.onMove?.(move);
          setItems(movePlace(items, move.item.id, move.parent?.id ?? null, move.index));
        })
      }
    />
  );
}
const names = (): (string | null)[] => slots('tree-title').map((title) => title.textContent);
const focused = (): string | null | undefined =>
  document.activeElement?.querySelector('[data-slot="tree-title"]')?.textContent;

describe.each(designs)('Tree in $id', (design) => {
  test('opens and closes with the arrows, also from right to left', async () => {
    await renderIn(design, <Places />, { direction: 'rtl' });
    expect(names()).toEqual(['Veldhaven', 'Sundholm', 'Archive']);
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(names()).toEqual(['Veldhaven', 'Terminal 1', 'Terminal 2', 'Workshop', 'Sundholm', 'Archive']);
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('Terminal 1');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('Veldhaven');
    expect(document.activeElement).toHaveAttribute('aria-level', '1');
    await userEvent.keyboard('s');
    expect(focused()).toBe('Sundholm');
  });

  test('moves with Alt and the arrows, says where, and keeps the focus', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(design, <Places onMove={onMove} defaultOpen={only('veldhaven')} />);
    await pressTab();
    await userEvent.keyboard('w');
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(names().slice(0, 4)).toEqual(['Veldhaven', 'Terminal 1', 'Workshop', 'Terminal 2']);
    await expect.element(screen.getByText('Workshop: place 2 of 3')).toBeInTheDocument();
    expect(focused()).toBe('Workshop');
  });

  test('has a menu that does the same as dragging', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(design, <Places onMove={onMove} defaultOpen={only('veldhaven')} />);
    await screen.getByRole('button', { name: 'Move Workshop' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'Move down' })).toHaveAttribute('aria-disabled', 'true');
    await screen.getByRole('menuitem', { name: 'Move out one level' }).click();
    expect(onMove.mock.lastCall![0]).toMatchObject({ item: { id: 'workshop' }, parent: null, index: 1 });
    expect(names()).toEqual(['Veldhaven', 'Terminal 1', 'Terminal 2', 'Workshop', 'Sundholm', 'Archive']);
  });

  test('drags into another branch, and never into itself', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(design, <Places onMove={onMove} defaultOpen={only('veldhaven')} />);
    await screen.getByText('Sundholm').dropTo(screen.getByText('Archive'));
    expect(onMove.mock.lastCall![0]).toMatchObject({ item: { id: 'sundholm' }, parent: { id: 'archive' }, index: 0 });
    onMove.mockClear();
    await screen.getByText('Veldhaven').dropTo(screen.getByText('Terminal 1'));
    expect(onMove).not.toHaveBeenCalled();
  });

  test('asks once for children, and again when they did not come', async () => {
    const loadChildren = vi
      .fn<(item: Place) => Promise<readonly Place[]>>()
      .mockRejectedValueOnce(new Error('no'))
      .mockResolvedValueOnce([{ id: 'late', name: 'Late quay' }]);
    const screen = await renderIn(
      design,
      <Places items={[{ id: 'far', name: 'Far' }]} canOpen={({ id }) => id === 'far'} loadChildren={loadChildren} />,
    );
    await pressTab();
    await userEvent.keyboard('{ArrowRight}');
    await screen.getByRole('button', { name: 'Try again' }).click();
    await expect.element(screen.getByText('Late quay')).toBeVisible();
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });
});
