import { DesignProvider, Field } from '@helico-tech/ui';
import { SortableList, type SortableListProps } from '@helico-tech/ui/tree';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

function Stops(props: Partial<SortableListProps<string>>): React.ReactElement {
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
      {...props}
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

  test('has the name of its field, and goes off with it', async () => {
    const screen = await renderIn(
      design,
      <Field label="Order of the stops" disabled>
        <Stops aria-label={undefined} />
      </Field>,
    );
    await expect.element(screen.getByRole('list', { name: 'Order of the stops' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Move Veldhaven' })).toBeDisabled();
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

  test('has room for the handle and for long German words in 320 pixels', async () => {
    const words = [
      'Geschwindigkeitsbegrenzungsaufhebungsschilder',
      'Rechtsschutzversicherungsgesellschaften und Anlegestellen',
    ];
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Stops items={words} />
        <Stops items={words} orientation="horizontal" />
      </div>,
    );
    for (const item of slots('sortable-list-item')) {
      expect(item.getBoundingClientRect().right).toBeLessThanOrEqual(321);
      const content = item.querySelector<HTMLElement>('[data-slot="sortable-list-content"]')!;
      expect(content.scrollWidth).toBeLessThanOrEqual(content.clientWidth + 1);
      // What a press reaches. Cupertino draws a smaller button.
      const handle = item.querySelector('button')!;
      const { left, top, width, height } = handle.getBoundingClientRect();
      const [x, y] = [left + width / 2, top + height / 2];
      for (const step of [-11, 11]) {
        expect(handle.contains(document.elementFromPoint(x, y + step))).toBe(true);
        expect(handle.contains(document.elementFromPoint(Math.max(1, x + step), y))).toBe(true);
      }
    }
  });
});

describe('SortableList', () => {
  const plain = designs.at(-1)!;
  const handleOf = (stop: string): HTMLElement =>
    document.querySelector<HTMLElement>(`button[aria-label="Move ${stop}"]`)!;

  test('opens its menu with the first press after a drag, for which Safari sends no pointerdown', async () => {
    const screen = await renderIn(plain, <Stops canMove={() => true} />);
    await screen
      .getByRole('button', { name: 'Move Veldhaven' })
      .dropTo(screen.getByText('Marsk', { exact: true }), { targetPosition: { x: 120, y: 2 } });
    // As long as a person presses.
    await screen.getByRole('button', { name: 'Move Marsk' }).click({ delay: 150 });
    await settle();
    expect(handleOf('Marsk').getAttribute('aria-expanded')).toBe('true');
  });

  test('opens its menu when the button goes up, also without a pointerdown', async () => {
    await renderIn(plain, <Stops />);
    const handle = handleOf('Veldhaven');
    const send = (type: string): boolean =>
      handle.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, detail: 1 }));
    send('mousedown');
    await settle();
    expect(handle.getAttribute('aria-expanded')).toBe('false');
    send('mouseup');
    send('click');
    await settle();
    expect(handle.getAttribute('aria-expanded')).toBe('true');
  });

  test('opens its menu with an arrow after a drag', async () => {
    const screen = await renderIn(plain, <Stops />);
    await screen
      .getByRole('button', { name: 'Move Veldhaven' })
      .dropTo(screen.getByText('Marsk', { exact: true }), { targetPosition: { x: 120, y: 2 } });
    expect(order()).toEqual(['Sundholm', 'Veldhaven', 'Marsk']);
    handleOf('Veldhaven').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(screen.getByRole('menuitem', { name: 'Move to the end' })).toBeVisible();
  });

  test('moves nothing until the app does, and tells it the whole new order', async () => {
    const onReorder = vi.fn();
    await renderIn(plain, <Stops items={['A', 'B', 'C']} onReorder={onReorder} />);
    await pressTab();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(onReorder).not.toHaveBeenCalled();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(onReorder).toHaveBeenCalledWith(['B', 'A', 'C']);
    expect(order()).toEqual(['A', 'B', 'C']);
  });

  test('says up and down, or to the start and to the end, and what cannot be done now', async () => {
    const screen = await renderIn(plain, <Stops orientation="horizontal" />);
    await screen.getByRole('button', { name: 'Move Veldhaven' }).click();
    const items = screen.getByRole('menuitem');
    await expect.poll(() => items.elements().map((item) => item.textContent)).toHaveLength(4);
    expect(items.elements().map((item) => item.textContent)).toEqual([
      'Move back',
      'Move forward',
      'Move to the start',
      'Move to the end',
    ]);
    expect(items.elements().map((item) => item.getAttribute('aria-disabled'))).toEqual(['true', null, 'true', null]);
    expect(slot('sortable-list').dataset['orientation']).toBe('horizontal');
    await screen.getByRole('menuitem', { name: 'Move forward' }).click();
    expect(order()).toEqual(['Sundholm', 'Veldhaven', 'Marsk']);
    // The menu gives the focus back to the handle, in its new place.
    await expect
      .poll(() => document.activeElement)
      .toBe(screen.getByRole('button', { name: 'Move Veldhaven' }).element());
  });

  test('is off as a whole', async () => {
    const onReorder = vi.fn();
    const screen = await renderIn(plain, <Stops disabled onReorder={onReorder} canMove={() => true} />);
    expect(slots('sortable-list-item').map((item) => item.dataset['disabled'])).toEqual(['', '', '']);
    const handle = screen.getByRole('button', { name: 'Move Veldhaven' });
    await expect.element(handle).toHaveAttribute('aria-disabled', 'true');
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}{Enter}');
    await handle.click({ force: true });
    expect(screen.getByRole('menuitem').elements()).toHaveLength(0);
    await handle.dropTo(screen.getByText('Marsk'), { force: true });
    expect(onReorder).not.toHaveBeenCalled();
  });

  test('goes on at the next item when a button in an item takes it away', async () => {
    function Route(): React.ReactElement {
      const [stops, setStops] = React.useState(['A', 'B', 'C']);
      return (
        <SortableList
          aria-label="Stops"
          items={stops}
          getKey={(stop) => stop}
          getName={(stop) => stop}
          onReorder={setStops}
          renderItem={(stop, index) => (
            <button type="button" onClick={() => setStops(stops.filter((one) => one !== stop))}>
              {`Remove ${index + 1} ${stop}`}
            </button>
          )}
        />
      );
    }
    const screen = await renderIn(plain, <Route />);
    await screen.getByRole('button', { name: 'Remove 2 B' }).click();
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Move C');
  });

  test('passes on what the app gives, and is a list with a name, also from a server', async () => {
    const ref = vi.fn();
    const screen = await renderIn(plain, <Stops ref={ref} id="stops" className="mine" />);
    const list = screen.getByRole('list', { name: 'Stops' }).element();
    expect(ref).toHaveBeenCalledWith(list);
    expect(list).toMatchObject({ id: 'stops', className: 'mine' });
    const html = renderToString(
      <DesignProvider design={plain}>
        <Stops />
      </DesignProvider>,
    );
    expect(html).toContain('Sundholm');
    expect(html).not.toMatch(/data-slot="sortable[^>]*style=/);
  });
});
