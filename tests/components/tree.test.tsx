import { DesignProvider, EmptyState, everything, IconButton, type IdSet, nothing, only } from '@helico-tech/ui';
import { Tree, type TreeMove, type TreeProps } from '@helico-tech/ui/tree';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { movePlace, type Place, places } from '../../apps/showcase/src/data/places';
import { designs } from '../support/designs';
import { isInSight, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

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
const icon = <svg viewBox="0 0 24 24" />;
const names = (): (string | null)[] => slots('tree-title').map((title) => title.textContent);
const focused = (): string | null | undefined =>
  document.activeElement?.closest('[role="row"]')?.querySelector('[data-slot="tree-title"]')?.textContent;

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
    // The button is gone, and the keys go on in its row.
    expect(focused()).toBe('Far');
    await expect.element(screen.getByText('Late quay')).toBeVisible();
    expect(loadChildren).toHaveBeenCalledTimes(2);
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('Late quay');
  });

  test('opens a closed branch when people hold something over it, and lets them drop it further in', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(design, <Places onMove={onMove} />);
    const dragged = screen.getByText('Sundholm').element().closest<HTMLElement>('[role="row"]')!;
    const data = new DataTransfer();
    const send = (element: Element, type: string): boolean => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const at = { clientX: left + width / 2, clientY: top + height / 2, button: 0 };
      return element.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer: data, ...at }),
      );
    };
    send(dragged, 'dragstart');
    await settle(50);
    const branch = screen.getByText('Veldhaven').element();
    // A browser says again and again where it is, also when the hand is still.
    const hold = (element: Element, index: number): string | undefined => {
      send(element, 'dragover');
      return slots('tree-item')[index]!.dataset['edge'];
    };
    send(branch, 'dragenter');
    await expect.poll(() => hold(branch, 0)).toBe('inside');
    // Not at once: people also go over it on their way.
    expect(names()).toHaveLength(3);
    await expect.poll(names).toContain('Terminal 1');
    const inner = screen.getByText('Terminal 1').element();
    send(inner, 'dragenter');
    await expect.poll(() => hold(inner, 1)).toBe('inside');
    send(inner, 'drop');
    send(dragged, 'dragend');
    expect(onMove.mock.lastCall![0]).toMatchObject({ item: { id: 'sundholm' }, parent: { id: 'terminal-1' } });
  });

  test('keeps names, toggles and handles in 320 pixels, five levels deep and in German', async () => {
    const name = 'Containerverladebrückenbetriebsgesellschaft';
    const nested = (depth: number): Place => ({
      id: `level-${depth}`,
      name: `${depth} ${name}`,
      ...(depth < 5 ? { children: [nested(depth + 1)] } : {}),
    });
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Tree
          label="Orte"
          items={[nested(1)]}
          getKey={({ id }) => id}
          getName={(item) => item.name}
          getChildren={({ children }) => children ?? null}
          renderItem={(item) => ({ title: item.name, meta: 'vorübergehend geschlossen', icon })}
          defaultOpen={everything}
          onMove={() => undefined}
        />
      </div>,
    );
    const box = slot('tree').getBoundingClientRect();
    expect(slots('tree-item')).toHaveLength(5);
    for (const title of slots('tree-title')) expect(title.getBoundingClientRect().width).toBeGreaterThan(30);
    for (const part of [...slots('tree-handle'), ...slots('tree-toggle')]) {
      expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(box.right + 1);
      expect(part.getBoundingClientRect().width).toBeGreaterThanOrEqual(12);
    }
    const starts = slots('tree-toggle').map((toggle) => toggle.getBoundingClientRect().left);
    expect(starts).toEqual(starts.toSorted((a, b) => a - b));
    expect(new Set(starts).size).toBe(4);
  });
});

/** What no design decides, in the bare one. */
const plain = designs.at(-1)!;

describe('Tree', () => {
  test('goes out of a branch with Alt and the arrows at its first and its last place', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(plain, <Places onMove={onMove} defaultOpen={only('veldhaven')} />);
    await pressTab();
    await userEvent.keyboard('w');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(names()).toEqual(['Veldhaven', 'Terminal 1', 'Terminal 2', 'Workshop', 'Sundholm', 'Archive']);
    expect(onMove.mock.lastCall![0]).toMatchObject({ parent: null, index: 1 });
    await expect.element(screen.getByText('Workshop: place 2 of 4')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(focused()).toBe('Terminal 1');
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(onMove.mock.lastCall![0]).toMatchObject({ item: { id: 'terminal-1' }, parent: null, index: 0 });
    expect(focused()).toBe('Terminal 1');
    onMove.mockClear();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(onMove).not.toHaveBeenCalled();
  });

  test('moves into a closed branch with the menu, opens it, says the right place, and keeps the focus', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(plain, <Places onMove={onMove} />);
    await screen.getByRole('button', { name: 'Move Sundholm' }).click();
    await screen.getByRole('menuitem', { name: 'Move into' }).click();
    // Not into itself. An empty branch takes things too.
    await expect.element(screen.getByRole('menuitem', { name: 'Archive' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Sundholm' }).elements()).toHaveLength(0);
    await screen.getByRole('menuitem', { name: 'Veldhaven' }).click();
    expect(onMove.mock.lastCall![0]).toMatchObject({ parent: { id: 'veldhaven' }, index: 3 });
    expect(names()).toEqual(['Veldhaven', 'Terminal 1', 'Terminal 2', 'Workshop', 'Sundholm', 'Archive']);
    await expect.element(screen.getByText('Sundholm: place 4 of 4')).toBeInTheDocument();
    await expect.poll(() => document.activeElement?.closest('[role="row"]')?.textContent).toContain('Sundholm');
  });

  test('offers only places where the app lets it go, and no handle for what cannot move', async () => {
    const onMove = vi.fn<(move: TreeMove<Place>) => void>();
    const screen = await renderIn(
      plain,
      <Places
        onMove={onMove}
        canMove={({ parent }) => parent === null}
        isDisabled={({ id }) => id === 'archive'}
        defaultOpen={only('veldhaven')}
      />,
    );
    expect(screen.getByRole('button', { name: 'Move Archive' }).elements()).toHaveLength(0);
    await screen.getByRole('button', { name: 'Move Workshop' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'Move up' })).toHaveAttribute('aria-disabled', 'true');
    await expect.element(screen.getByRole('menuitem', { name: 'Move out one level' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Move into' }).elements()).toHaveLength(0);
    const menu = slot('menu');
    // A visible menu can still be taking focus. Close it once it can receive the key.
    await expect.poll(() => menu.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    const sundholm = screen.getByText('Sundholm');
    await expect.poll(() => isInSight(sundholm.element())).toBe(true);
    await sundholm.dropTo(screen.getByText('Workshop'));
    expect(onMove).not.toHaveBeenCalled();
  });

  test('chooses, opens and closes with a press, and opens the item when the app wants that', async () => {
    const onItemPress = vi.fn<(item: Place) => void>();
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const onOpenChange = vi.fn<(open: IdSet) => void>();
    const props = { onSelectionChange, onOpenChange, selectionMode: 'multiple' } as const;
    const screen = await renderAgainIn(plain, <Places {...props} />);
    await screen.getByText('Veldhaven').click();
    expect(onSelectionChange).toHaveBeenLastCalledWith(only('veldhaven'));
    expect(names()).toContain('Workshop');
    await screen.rerender(<Places {...props} onItemPress={onItemPress} />);
    await screen.getByText('Veldhaven').click();
    expect(onItemPress).toHaveBeenLastCalledWith(places[0]);
    expect(names()).toContain('Workshop');
    await screen.getByRole('button', { name: 'Show more Veldhaven' }).click();
    expect(names()).toHaveLength(3);
    expect(onOpenChange).toHaveBeenLastCalledWith(nothing);
    await screen.getByText('Archive').click({ modifiers: ['Shift'] });
    expect([...onSelectionChange.mock.lastCall![0].ids]).toEqual(['veldhaven', 'sundholm', 'archive']);
    await expect.element(screen.getByText('Selected: all 3')).toBeInTheDocument();
    expect(onItemPress).toHaveBeenCalledOnce();
  });

  test('chooses what the keys go to, with Shift from the row where they were', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    await renderIn(
      plain,
      <Places
        selectionMode="multiple"
        onSelectionChange={onSelectionChange}
        isDisabled={({ id }) => id === 'sundholm'}
      />,
    );
    await pressTab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect([...onSelectionChange.mock.lastCall![0].ids]).toEqual(['veldhaven', 'archive']);
    await userEvent.keyboard(' ');
    expect([...onSelectionChange.mock.lastCall![0].ids]).toEqual(['veldhaven']);
    expect(slots('tree-item').map((row) => row.getAttribute('aria-selected'))).toEqual(['true', null, 'false']);
  });

  test('begins a range again after the app gave up the choice', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const show = (selection: IdSet): React.ReactElement => (
      <Places selectionMode="multiple" selection={selection} onSelectionChange={onSelectionChange} />
    );
    const press = (index: number, ...modifiers: 'Shift'[]): Promise<void> =>
      userEvent.click(slots('tree-title')[index]!, { modifiers });
    const last = (): IdSet => onSelectionChange.mock.lastCall![0];
    const screen = await renderAgainIn(plain, show(nothing));
    await press(0);
    await screen.rerender(show(last()));
    await press(2, 'Shift');
    await screen.rerender(show(last()));
    const [first, second, third] = [...last().ids];
    expect(third).toBeDefined();
    await screen.rerender(show(only(third!)));
    await press(1, 'Shift');
    expect(new Set(last().ids)).toEqual(new Set([first, second, third]));
    await screen.rerender(show(nothing));
    await press(1, 'Shift');
    expect([...last().ids]).toEqual([first, second]);
  });

  test('keeps its rows when a branch brings it above 50', async () => {
    const many = {
      id: 'many',
      name: 'Many',
      children: Array.from({ length: 80 }, (_, i) => ({ id: `m${i}`, name: `M${i}` })),
    };
    const few = Array.from({ length: 20 }, (_, index) => ({ id: `f${index}`, name: `F${index}` }));
    await renderIn(
      plain,
      <div style={{ height: 300 }}>
        <Places
          fill
          items={[...few, many]}
          renderItem={({ name }) => ({ title: name, actions: <input aria-label={name} /> })}
        />
      </div>,
    );
    const input = slots('tree-item')[15]!.querySelector('input')!;
    input.focus();
    await userEvent.keyboard('Hello');
    (slots('tree-toggle')[0] as HTMLButtonElement).click();
    await settle();
    await settle();
    expect(slots('tree-item').length).toBeGreaterThan(21);
    expect(slots('tree-item').length).toBeLessThan(90);
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe('Hello');
  });

  test('leaves a row that nobody can choose out of "all", and has all rows on paper', async () => {
    const isDisabled = ({ id }: Place): boolean => id === 'sundholm';
    const screen = await renderAgainIn(
      plain,
      <Places selectionMode="multiple" selection={everything} isDisabled={isDisabled} />,
    );
    expect(slots('tree-item').map((row) => row.dataset['selected'])).toEqual(['', undefined, '']);
    const berths = Array.from({ length: 200 }, (_, index) => ({ id: `berth-${index}`, name: `Berth ${index + 1}` }));
    await screen.rerender(
      <div style={{ height: 300 }}>
        <Places items={berths} fill />
      </div>,
    );
    expect(slots('tree-item').length).toBeLessThan(60);
    window.dispatchEvent(new Event('beforeprint'));
    expect(slots('tree-item')).toHaveLength(200);
    window.dispatchEvent(new Event('afterprint'));
    await expect.poll(() => slots('tree-item').length).toBeLessThan(60);
  });

  test('shows and does what the app says when the app has the open branches and the choice', async () => {
    const screen = await renderAgainIn(
      plain,
      <Places open={nothing} selectionMode="single" selection={only('archive')} current="sundholm" variant="nav" />,
    );
    await pressTab();
    await userEvent.keyboard('{ArrowRight}');
    expect(names()).toHaveLength(3);
    await screen.rerender(
      <Places open={only('veldhaven')} selectionMode="single" selection={only('workshop')} current="sundholm" />,
    );
    expect(names()).toHaveLength(6);
    const selected = slots('tree-item').filter((row) => row.dataset['selected'] === '');
    expect(selected.map((row) => row.getAttribute('data-index'))).toEqual(['3']);
    const current = document.querySelector('[data-slot="tree-item"][data-current]')!;
    expect(current.textContent).toContain('Sundholm');
    expect(current.getAttribute('aria-current')).toBe('true');
    expect(slot('tree').dataset['variant']).toBe('plain');
  });

  test('has levels, places and numbers for people who hear it, and only the rows on the screen', async () => {
    const berths = Array.from({ length: 3000 }, (_, index) => ({ id: `berth-${index}`, name: `Berth ${index + 1}` }));
    await renderIn(
      plain,
      <div style={{ height: 300 }}>
        <Places items={[{ id: 'quay', name: 'Quay', children: berths }]} defaultOpen={only('quay')} fill />
      </div>,
    );
    expect(slots('tree-item').length).toBeLessThan(60);
    expect(slot('tree').getAttribute('aria-rowcount')).toBe('3001');
    expect(slot('tree').getBoundingClientRect().height).toBe(300);
    const row = slots('tree-item')[2]!;
    expect(['level', 'posinset', 'setsize', 'rowindex'].map((name) => row.getAttribute(`aria-${name}`))).toEqual([
      '2',
      '2',
      '3000',
      '3',
    ]);
    await pressTab();
    await userEvent.keyboard('{End}');
    expect(focused()).toBe('Berth 3000');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('Quay');
  });

  test('says which branch is on its way, and forgets the answer when the tree goes', async () => {
    let answer: (children: readonly Place[]) => void = () => undefined;
    let signal: AbortSignal | undefined;
    const screen = await renderIn(
      plain,
      <Places
        items={[{ id: 'far', name: 'Far' }]}
        canOpen={() => true}
        defaultOpen={only('far')}
        loadChildren={(_, given) => {
          signal = given;
          return new Promise((resolve) => {
            answer = resolve;
          });
        }}
      />,
    );
    expect(slot('tree-item').dataset['loading']).toBe('');
    expect(slot('tree-item').getAttribute('aria-busy')).toBe('true');
    await screen.unmount();
    expect(signal?.aborted).toBe(true);
    answer([{ id: 'late', name: 'Late quay' }]);
    await settle(20);
  });

  test('waits for the second answer when the first question was stopped', async () => {
    // In development React does each effect twice, and a request that is stopped fails.
    const answers: ((children: readonly Place[]) => void)[] = [];
    const screen = await render(
      // Around everything, or React does it once.
      <React.StrictMode>
        <DesignProvider design={plain}>
          <Places
            items={[{ id: 'far', name: 'Far' }]}
            canOpen={({ id }) => id === 'far'}
            defaultOpen={only('far')}
            loadChildren={(_, signal) =>
              new Promise((resolve, reject) => {
                answers.push(resolve);
                signal.addEventListener('abort', () => reject(new Error('Stopped')));
              })
            }
          />
        </DesignProvider>
      </React.StrictMode>,
    );
    await settle(20);
    expect(answers).toHaveLength(2);
    expect(slots('tree-problem')).toHaveLength(0);
    expect(slot('tree-item').dataset['loading']).toBe('');
    answers.at(-1)!([{ id: 'late', name: 'Late quay' }]);
    await expect.element(screen.getByText('Late quay')).toBeVisible();
  });

  test('passes on what the app gives, and leaves the buttons in a row alone', async () => {
    const heard = { onFocus: vi.fn(), onKeyDown: vi.fn() };
    const [ref, onCopy, onItemPress] = [vi.fn(), vi.fn(), vi.fn()];
    const screen = await renderAgainIn(
      plain,
      <Places
        {...heard}
        ref={ref}
        id="places"
        onItemPress={onItemPress}
        renderItem={({ name, id }) => ({
          title: name,
          icon,
          meta: 3,
          actions: <IconButton label={`Copy ${id}`} icon={icon} onClick={onCopy} />,
        })}
      />,
    );
    expect(ref).toHaveBeenCalledWith(slot('tree'));
    expect(slot('tree').id).toBe('places');
    await screen.getByRole('button', { name: 'Copy sundholm' }).click();
    expect(onCopy).toHaveBeenCalledOnce();
    expect(onItemPress).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('Archive');
    expect(heard.onFocus).toHaveBeenCalled();
    expect(heard.onKeyDown).toHaveBeenCalled();
    expect(slots('tree-meta')[0]!.textContent).toBe('3');
    await screen.rerender(<Places items={[]} empty={<EmptyState title="No places" />} />);
    await expect.element(screen.getByText('No places')).toBeVisible();
    expect(slot('tree').dataset['empty']).toBe('');
    expect(document.activeElement).toBe(slot('tree'));
  });

  test('has no style in the HTML of a server', () => {
    const html = renderToString(
      <DesignProvider design={plain}>
        <Places defaultOpen={everything} onMove={() => undefined} />
      </DesignProvider>,
    );
    expect(html).toContain('Workshop');
    expect(html).not.toMatch(/data-slot="tree[^>]*style=/);
  });
});
