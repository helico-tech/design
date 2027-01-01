import { Button, MenuItem } from '@helico-tech/ui';
import { Panel, PanelGrid, type PanelGridProps, type PanelPlace, PanelSection } from '@helico-tech/ui/board';
import { BarChart } from '@helico-tech/ui/chart';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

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

/** What a pointer does to a handle. The browser of a test has no pointer with this number to catch. */
function dragFrom(handle: HTMLElement): (type: string, x: number, y?: number, pointerId?: number) => void {
  vi.spyOn(handle, 'setPointerCapture').mockReturnValue();
  const { left, top } = handle.getBoundingClientRect();
  return (type, x, y = 0, pointerId = 1) => {
    const place = { pointerId, button: 0, clientX: left + 5 + x, clientY: top + 5 + y, bubbles: true };
    (handle.isConnected ? handle : document.body).dispatchEvent(new PointerEvent(`pointer${type}`, place));
  };
}
const dragged = (): number => slots('panel').filter(({ dataset }) => dataset['dragging'] === '').length;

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
    const closed = vi.fn();
    await renderIn(
      design,
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Such as a dialog, which Escape closes.
      <div onKeyDown={closed}>
        <Board />
      </div>,
    );
    const handle = slots('panel-handle')[0]!;
    const drag = dragFrom(handle);
    handle.focus();
    drag('down', 0);
    drag('move', 450);
    await vi.waitFor(() => expect(dragged()).toBe(1));
    await userEvent.keyboard('{Escape}');
    drag('up', 450);
    expect(tell).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(dragged()).toBe(0);
    drag('down', 0);
    // Another finger is not in this drag.
    drag('move', 450, 0, 2);
    drag('up', 450, 0, 2);
    drag('up', 0);
    expect(tell).not.toHaveBeenCalled();
    drag('down', 0);
    drag('move', 450);
    drag('up', 450);
    expect(tell).toHaveBeenCalledOnce();
    expect(last()).toEqual(['a 6,0 6x2', 'b 6,2 6x2']);
    // The phone rings.
    drag('down', 0);
    drag('move', -450);
    drag('cancel', -450);
    expect(tell).toHaveBeenCalledOnce();
  });

  test('a drop changes only the panel that people drag, also when the app changed the others', async () => {
    tell.mockClear();
    const third: PanelPlace = { id: 'c', column: 0, row: 8, width: 4, height: 2 };
    const gone: PanelPlace = { id: 'gone', column: 0, row: 20, width: 3, height: 3 };
    const board = (layout: readonly PanelPlace[]): React.ReactElement => (
      <div style={{ width: 900 }}>
        <PanelGrid editable label="Numbers" layout={layout} onLayoutChange={tell}>
          <Panel id="a" title="First" />
          <Panel id="b" title="Second" />
          {layout.some(({ id }) => id === 'c') ? <Panel id="c" title="Third" /> : null}
        </PanelGrid>
      </div>
    );
    const screen = await renderAgainIn(design, board(start));
    const drag = dragFrom(slots('panel-handle')[0]!);
    drag('down', 0);
    drag('move', 75);
    await vi.waitFor(() => expect(dragged()).toBe(1));
    await screen.rerender(board([start[0]!, { ...start[1]!, row: 2, width: 5, height: 5 }, third, gone]));
    expect(slots('panel')).toHaveLength(3);
    drag('move', 150);
    drag('up', 150);
    expect(tell).toHaveBeenCalledOnce();
    expect(last().toSorted()).toEqual(['a 2,0 6x2', 'b 6,2 5x5', 'c 0,2 4x2', 'gone 0,20 3x3']);
  });

  test('a real mouse moves and sizes a panel by whole columns and rows', async () => {
    tell.mockClear();
    await renderIn(design, <Board />);
    const [first, second] = slots('panel').map((panel) => panel.getBoundingClientRect());
    await userEvent.dragAndDrop(slots('panel-handle')[1]!, slots('panel-handle')[0]!);
    expect(last()).toEqual(['a 0,2 6x2', 'b 0,0 6x2']);
    await userEvent.dragAndDrop(slots('panel-resize')[0]!, slots('panel')[1]!, {
      targetPosition: { x: first!.width / 2, y: first!.height - 10 },
    });
    const { width, height } = tell.mock.lastCall![0].find(({ id }) => id === 'b')!;
    expect([width, height]).toEqual([3, 4]);
    expect(slots('panel')[0]!.getBoundingClientRect().width).toBeLessThan(second!.width * 0.6);
  });

  test('from right to left the first column is at the right, for the keys and for the pointer', async () => {
    tell.mockClear();
    const screen = await renderIn(design, <Board />, { direction: 'rtl' });
    const [first, second] = slots('panel').map((panel) => panel.getBoundingClientRect());
    expect(first!.left).toBeGreaterThanOrEqual(second!.right);
    screen.getByRole('button', { name: 'Move First' }).element().focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(last()[0]).toBe('a 1,0 6x2');
    screen.getByRole('button', { name: 'Resize First' }).element().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(last()[0]).toBe('a 1,0 5x2');
    const drag = dragFrom(slots('panel-handle')[0]!);
    drag('down', 0);
    drag('move', -160);
    drag('up', -160);
    expect(last()[0]).toBe('a 3,0 5x2');
  });

  test('keeps its own layout without one of the app, and a panel without a place comes at the end', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 900 }}>
        <PanelGrid editable label="Numbers" variant="flush" defaultLayout={start} onLayoutChange={tell}>
          <Panel id="new" title="New" />
          <Panel id="a" title="First" />
          <Panel id="b" title="Second" />
        </PanelGrid>
      </div>,
    );
    expect(slot('panel-grid').dataset['variant']).toBe('flush');
    expect(titles()).toEqual(['First', 'Second', 'New']);
    screen.getByRole('button', { name: 'Move New' }).element().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(last()).toEqual(['a 0,0 6x2', 'b 6,0 6x2', 'new 1,2 6x4']);
    expect(slots('panel')[2]!.style.getPropertyValue('--ui-panel-column')).toBe('2');
  });

  test('a layout that the app does not take over changes nothing', async () => {
    const screen = await renderIn(design, <Board onLayoutChange={() => undefined} />);
    screen.getByRole('button', { name: 'Move First' }).element().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(slots('panel')[0]!.style.getPropertyValue('--ui-panel-column')).toBe('1');
  });

  test('panels that do not show now keep their place in the list', async () => {
    tell.mockClear();
    const hidden = { id: 'secret', column: 3, row: 9, width: 3, height: 3 };
    const screen = await renderIn(design, <Board layout={[hidden, ...start]} />);
    screen.getByRole('button', { name: 'Resize First' }).element().focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(last()).toEqual(['a 0,0 5x2', 'b 6,0 6x2', 'secret 3,9 3x3']);
  });

  test('new data during a drag does not stop it, and the app of that moment gets the layout', async () => {
    const [old, current] = [vi.fn(), vi.fn()];
    const screen = await renderAgainIn(design, <Board onLayoutChange={old} />);
    const drag = dragFrom(slots('panel-handle')[0]!);
    drag('down', 0);
    drag('move', 300);
    await screen.rerender(<Board onLayoutChange={current} />);
    expect(dragged()).toBe(1);
    drag('up', 300);
    expect(old).not.toHaveBeenCalled();
    expect(current).toHaveBeenCalledOnce();
  });

  test('a drag ends when its panel goes away', async () => {
    const board = (hasFirst: boolean): React.ReactElement => (
      <div style={{ width: 900 }}>
        <PanelGrid editable label="Numbers" defaultLayout={start}>
          {hasFirst ? <Panel id="a" title="First" /> : null}
          <Panel id="b" title="Second" />
        </PanelGrid>
      </div>
    );
    const screen = await renderAgainIn(design, board(true));
    const drag = dragFrom(slots('panel-handle')[0]!);
    drag('down', 0);
    drag('move', 0, 300);
    await screen.rerender(board(false));
    drag('up', 0, 300);
    await screen.rerender(board(true));
    expect(dragged()).toBe(0);
    expect(titles()).toHaveLength(2);
  });

  test('the menu gives the focus back, and the page follows a panel that the keys move away', async () => {
    const layout = Array.from({ length: 12 }, (_, index) => ({
      id: `${index}`,
      column: 0,
      row: index * 3,
      width: 12,
      height: 3,
    }));
    const screen = await renderIn(
      design,
      <div style={{ width: 900 }}>
        <PanelGrid editable label="Numbers" defaultLayout={layout}>
          {layout.map(({ id }) => (
            <Panel key={id} id={id} title={`Panel ${id}`} />
          ))}
        </PanelGrid>
      </div>,
    );
    const isInView = (): boolean => {
      const { top, bottom } = document.activeElement!.closest('[data-slot="panel"]')!.getBoundingClientRect();
      return top >= -1 && bottom <= innerHeight + 1;
    };
    screen.getByRole('button', { name: 'Move Panel 0' }).element().focus();
    await userEvent.keyboard('{ArrowDown>11/}');
    expect(titles().at(-1)).toBe('Panel 0');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Move Panel 0');
    expect(isInView()).toBe(true);
    await userEvent.keyboard('{ArrowUp>11/}');
    expect(titles()[0]).toBe('Panel 0');
    expect(isInView()).toBe(true);

    const options = screen.getByRole('button', { name: 'Options of Panel 0' });
    options.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('menuitem', { name: 'Move down' })).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(() => titles()[1]).toBe('Panel 0');
    await expect.poll(() => document.activeElement).toBe(options.element());
    scrollTo(0, 0);
  });

  test('an ordinary board has no handles, and only the menu that the app gives', async () => {
    await renderIn(design, <Board editable={false} />);
    expect([...slots('panel-handle'), ...slots('panel-resize')]).toEqual([]);
    expect(document.querySelectorAll('button')).toHaveLength(1);
    expect(slot('panel-grid').hasAttribute('data-editable')).toBe(false);
    expect(slot('panel-grid').getAttribute('aria-label')).toBe('Numbers');
  });

  test('a long text in a panel can be scrolled with the keys', async () => {
    await renderIn(
      design,
      <div style={{ width: 900 }}>
        <input aria-label="Before" />
        <PanelGrid label="Numbers" defaultLayout={start}>
          <Panel id="a" title="First">
            <p>{'The 07:10 to Skarholm does not go on Sunday. '.repeat(90)}</p>
          </Panel>
          <Panel id="b" title="Second">
            Short
          </Panel>
        </PanelGrid>
      </div>,
    );
    document.querySelector('input')!.focus();
    await pressTab();
    expect(document.activeElement).toBe(slots('panel-body')[0]);
    // Chromium stops at everything that scrolls. The others need to be told, and only when there is something to scroll.
    expect(slots('panel-body').map((body) => body.getAttribute('tabindex'))).toEqual(['0', null]);
    await userEvent.keyboard('{End}');
    await expect.poll(() => slots('panel-body')[0]!.scrollTop).toBeGreaterThan(300);
  });

  test('titles are never cut, on a phone and in a narrow panel', async () => {
    const board = (width: number): React.ReactElement => (
      <div style={{ width }}>
        <PanelGrid editable label="Zahlen" defaultLayout={[{ id: 'a', column: 0, row: 0, width: 3, height: 5 }]}>
          <Panel
            id="a"
            title="Fahrplanübertragungsfehlerquote je Verbindung"
            description="Vorjahresvergleichszeitraum"
            actions={<Button size="sm">Aktualisieren</Button>}
          />
        </PanelGrid>
      </div>
    );
    const screen = await renderAgainIn(design, board(320));
    expect(cutWords(slot('panel'))).toEqual([]);
    expect(slot('panel').getBoundingClientRect().width).toBeLessThanOrEqual(320);
    await screen.rerender(board(900));
    await expect.poll(() => slots('panel-handle')).toHaveLength(1);
    expect(cutWords(slot('panel'))).toEqual([]);
    expect(slot('panel-title').getBoundingClientRect().width).toBeGreaterThan(50);
  });

  test('a chart without a legend has its button beside the title, and one with a legend keeps it', async () => {
    const chart = (legend: 'none' | 'top'): React.ReactElement => (
      <div style={{ width: 700 }}>
        <PanelGrid label="Zahlen" defaultLayout={[{ id: 'a', column: 0, row: 0, width: 6, height: 4 }]}>
          <Panel id="a" title="Per route">
            <BarChart
              label="Per route"
              title="Route"
              height="fill"
              legend={legend}
              names={['Norvik', 'Skarholm']}
              series={[{ id: 'a', label: 'Tickets', values: [3, 2] }]}
            />
          </Panel>
        </PanelGrid>
      </div>
    );
    const screen = await renderAgainIn(design, chart('none'));
    const button = screen.getByRole('button', { name: 'View as table' });
    await expect.element(button).toBeVisible();
    expect(button.element().closest('[data-slot="panel-header"]')).not.toBeNull();
    await button.click();
    await expect.element(screen.getByRole('table')).toBeVisible();
    await screen.getByRole('button', { name: 'View as chart' }).click();
    await screen.rerender(chart('top'));
    await expect.poll(() => button.element().closest('[data-slot="panel-body"]')).not.toBeNull();
    expect(button.elements()).toHaveLength(1);
  });

  test('every prop of the parts arrives, also outside a board', async () => {
    const [ref, gridRef] = [vi.fn(), vi.fn()];
    await renderIn(
      design,
      <PanelSection title="Sales" level={4} id="sales">
        <PanelGrid ref={gridRef} label="Numbers" id="board" aria-describedby="help">
          <Panel
            ref={ref}
            id="a"
            title="First"
            description="This week"
            actions={<button type="button">Unit</button>}
            level={5}
            loading
            data-testid="first"
            style={{ color: 'red' }}
          >
            Words
          </Panel>
        </PanelGrid>
        <Panel id="alone" title="Alone" />
      </PanelSection>,
    );
    const [panel, alone] = slots('panel');
    expect(ref).toHaveBeenCalledWith(panel);
    expect(gridRef).toHaveBeenCalledWith(slot('panel-grid'));
    expect([slot('panel-grid').id, slot('panel-grid').getAttribute('aria-describedby')]).toEqual(['board', 'help']);
    expect(slot('panel-section').id).toBe('sales');
    await expect.element(page.getByRole('region', { name: 'Sales' })).toBeInTheDocument();
    expect(slot('panel-section-title').tagName).toBe('H4');
    await expect.element(page.getByRole('heading', { name: 'First', level: 5 })).toBeVisible();
    expect(panel!.getAttribute('aria-busy')).toBe('true');
    expect(panel!.dataset['testid']).toBe('first');
    expect(panel!.style.color).toBe('red');
    expect(panel!.style.getPropertyValue('--ui-panel-width')).toBe('6');
    expect(slot('panel-description').textContent).toBe('This week');
    expect(slot('panel-actions').textContent).toBe('Unit');
    expect(slots('panel-body')[0]!.textContent).toBe('Words');
    expect(alone!.querySelectorAll('button')).toHaveLength(0);
  });

  test('is one column on a phone, and nobody arranges it there', async () => {
    await renderIn(design, <Board width={360} />);
    const [first, second] = slots('panel').map((panel) => panel.getBoundingClientRect());
    expect(first!.width).toBe(second!.width);
    expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
    expect(slots('panel-handle')).toHaveLength(0);
    expect(slot('panel-grid').dataset['narrow']).toBe('');
    slot('panel-grid').parentElement!.style.width = '900px';
    await expect.poll(() => slots('panel-handle')).toHaveLength(2);
  });
});
