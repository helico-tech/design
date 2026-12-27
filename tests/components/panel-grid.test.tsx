import { MenuItem } from '@helico-tech/ui';
import { Panel, PanelGrid, type PanelGridProps, type PanelPlace } from '@helico-tech/ui/board';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

const start: PanelPlace[] = [
  { id: 'a', column: 0, row: 0, width: 6, height: 2 },
  { id: 'b', column: 6, row: 0, width: 6, height: 2 },
];
const tell = vi.fn<(layout: PanelPlace[]) => void>();

function Board({ width = 900, ...props }: Partial<PanelGridProps> & { width?: number }): React.ReactElement {
  const [layout, setLayout] = React.useState<readonly PanelPlace[]>(start);
  return (
    <div style={{ width }}>
      <PanelGrid
        editable
        label="Numbers"
        layout={layout}
        onLayoutChange={(next) => {
          tell(next);
          setLayout(next);
        }}
        {...props}
      >
        <Panel id="b" title="Second" />
        <Panel id="a" title="First" menu={<MenuItem>Own action</MenuItem>} />
      </PanelGrid>
    </div>
  );
}
const titles = (): string[] => slots('panel-title').map((title) => title.textContent);
const last = (): string[] =>
  tell.mock.lastCall![0].map(({ id, column, row, width, height }) => `${id} ${column},${row} ${width}x${height}`);

describe.each(designs)('PanelGrid in $id', (design) => {
  test('stands as the layout says, in the order of reading', async () => {
    await renderIn(design, <Board />);
    expect(titles()).toEqual(['First', 'Second']);
    const [first, second] = slots('panel').map((panel) => panel.getBoundingClientRect());
    expect(first!.top).toBe(second!.top);
    expect(second!.left).toBeGreaterThanOrEqual(first!.right);
  });

  test('the keys move and size a panel, and the focus stays on its handle', async () => {
    tell.mockClear();
    const screen = await renderIn(design, <Board />);
    const handle = screen.getByRole('button', { name: 'Move First' });
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowDown}');
    // The second goes to the top row, so nothing is in its way there, and the first one follows below it.
    expect(tell).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    expect(last()).toEqual(['a 1,0 6x2', 'b 6,2 6x2']);
    await userEvent.keyboard('{ArrowDown}');
    expect(last()).toEqual(['a 1,2 6x2', 'b 6,0 6x2']);
    expect(titles()).toEqual(['Second', 'First']);
    expect(document.activeElement).toBe(handle.element());
    await expect.element(screen.getByText('First: column 2, row 3, 6 wide, 2 high')).toBeInTheDocument();
    (screen.getByRole('button', { name: 'Resize First' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowDown}');
    expect(last()[0]).toBe('a 1,0 5x3');
  });

  test('the menu does the same, below the actions of the app', async () => {
    tell.mockClear();
    const screen = await renderIn(design, <Board />);
    await screen.getByRole('button', { name: 'Options of First' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'Own action' })).toBeVisible();
    await screen.getByRole('menuitem', { name: 'Narrower' }).click();
    expect(last()).toEqual(['a 0,0 5x2', 'b 6,0 6x2']);
  });

  test('the pointer drags a panel to another place, and Escape brings it back', async () => {
    tell.mockClear();
    await renderIn(design, <Board />);
    const handle = slots('panel-handle')[0]!;
    const { left, top } = handle.getBoundingClientRect();
    const at = (x: number): PointerEventInit => ({
      pointerId: 1,
      button: 0,
      clientX: left + 5 + x,
      clientY: top + 5,
      bubbles: true,
    });
    vi.spyOn(handle, 'setPointerCapture').mockReturnValue();
    handle.dispatchEvent(new PointerEvent('pointerdown', at(0)));
    handle.dispatchEvent(new PointerEvent('pointermove', at(450)));
    await vi.waitFor(() => expect(slots('panel').filter(({ dataset }) => dataset['dragging'] === '')).toHaveLength(1));
    await userEvent.keyboard('{Escape}');
    handle.dispatchEvent(new PointerEvent('pointerup', at(450)));
    expect(tell).not.toHaveBeenCalled();
    handle.dispatchEvent(new PointerEvent('pointerdown', at(0)));
    handle.dispatchEvent(new PointerEvent('pointermove', at(450)));
    handle.dispatchEvent(new PointerEvent('pointerup', at(450)));
    expect(tell).toHaveBeenCalledOnce();
    expect(last()).toEqual(['a 6,0 6x2', 'b 6,2 6x2']);
  });

  test('is one column on a phone, and nobody arranges it there', async () => {
    await renderIn(design, <Board width={360} />);
    const [first, second] = slots('panel').map((panel) => panel.getBoundingClientRect());
    expect(first!.width).toBe(second!.width);
    expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
    expect(slots('panel-handle')).toHaveLength(0);
  });
});
