import {
  Button,
  ConfirmDialog,
  ContextMenu,
  type DesignDefinition,
  Dialog,
  DialogClose,
  InlineEdit,
  MenuItem,
  only,
} from '@helico-tech/ui';
import { CollectionGrid, List, Listbox } from '@helico-tech/ui/list';
import { DataTable } from '@helico-tech/ui/table';
import { Tree } from '@helico-tech/ui/tree';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle } from '../support/render';

/** What `useLineFocus` does for each list with the keys. */
interface Ship {
  id: string;
  name: string;
}
const ships: Ship[] = Array.from({ length: 2000 }, (_, index) => ({ id: `s${index}`, name: `Ship ${index}` }));
const few = ships.slice(0, 3);
const getKey = ({ id }: Ship): string => id;
const getName = ({ name }: Ship): string => name;
const [design] = designs as [DesignDefinition];

const withChoice = {
  List: (
    <List
      label="Ships"
      fill
      items={ships}
      getKey={getKey}
      renderItem={({ name }) => ({ title: name })}
      selectionMode="multiple"
      defaultSelection={only('s1500', 's1600')}
    />
  ),
  Tree: (
    <Tree
      label="Ships"
      fill
      items={ships}
      getKey={getKey}
      getName={getName}
      getChildren={() => null}
      renderItem={({ name }) => ({ title: name })}
      selectionMode="multiple"
      defaultSelection={only('s1500', 's1600')}
    />
  ),
  DataTable: (
    <DataTable
      label="Ships"
      fill
      rows={ships}
      getRowId={getKey}
      columns={[{ id: 'name', header: 'Name', cell: getName }]}
      selectable
      defaultSelection={only('s1500', 's1600')}
    />
  ),
};
test.each(Object.entries(withChoice))('the keys start at the first chosen one of a %s', async (_, list) => {
  await renderIn(design, <div style={{ height: 300 }}>{list}</div>);
  const inRow = (): boolean => document.activeElement?.matches('[data-index]') ?? false;
  // The box of a table that chooses all comes first.
  await pressTab();
  if (!inRow()) await pressTab();
  expect(inRow()).toBe(true);
  expect(document.activeElement?.textContent).toContain('Ship 1500');
  await userEvent.keyboard('{ArrowDown}');
  expect(document.activeElement?.textContent).toContain('Ship 1501');
});

const onCommit = vi.fn();
const edit = ({ name }: Ship): React.ReactElement => (
  <InlineEdit label={`Name of ${name}`} value={name} onCommit={onCommit} defaultEditing={name === 'Ship 0'} />
);
const withField = {
  List: <List label="Ships" items={few} getKey={getKey} renderItem={(ship) => ({ title: edit(ship) })} />,
  Tree: (
    <Tree
      label="Ships"
      items={few}
      getKey={getKey}
      getName={getName}
      getChildren={() => null}
      renderItem={(ship) => ({ title: edit(ship) })}
    />
  ),
  DataTable: (
    <DataTable label="Ships" rows={few} getRowId={getKey} columns={[{ id: 'name', header: 'Name', cell: edit }]} />
  ),
};
test.each(Object.entries(withField))('an input method keeps its Escape in a field of a %s', async (_, list) => {
  onCommit.mockClear();
  await renderIn(design, list);
  const field = document.querySelector('input')!;
  await userEvent.click(field);
  await userEvent.keyboard('x');
  // Safari sends the last key after the sign is there, and only the old number tells.
  for (const how of [{ isComposing: true }, { keyCode: 229 }])
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...how }));
  await settle();
  expect(document.activeElement).toBe(field);
  expect(onCommit).not.toHaveBeenCalled();
});

const longLists = {
  ...withChoice,
  CollectionGrid: (
    <CollectionGrid
      label="Ships"
      fill
      items={ships}
      getKey={getKey}
      getName={getName}
      renderItem={() => ({ media: '' })}
      groups={{ of: ({ id }) => id.slice(0, 3) }}
    />
  ),
  Listbox: <Listbox aria-label="Ships" fill items={ships.map(({ id, name }) => ({ value: id, label: name }))} />,
};
// Rules such as `[data-slot='a'] + [data-slot='b']` make Chromium give everything beside it its style again: each step of the
// keys through 2,000 pictures took 200 ms.
test.each(Object.entries(longLists))('what comes and goes in a long %s has no slot itself', async (_, list) => {
  await renderIn(design, <div style={{ height: 300 }}>{list}</div>);
  await settle();
  const place = document.querySelector('[data-index]')!.closest('[data-fill]')!;
  const moved: Element[] = [];
  const watcher = new MutationObserver((changes) => {
    for (const { addedNodes, removedNodes } of changes)
      moved.push(...[...addedNodes, ...removedNodes].filter((node) => node instanceof Element));
  });
  watcher.observe(place, { childList: true, subtree: true });
  const scroller = [place, ...place.querySelectorAll('*')].find((one) => one.scrollHeight > one.clientHeight + 1000)!;
  for (const top of [200, 400, 800, 4000, 0]) {
    scroller.scrollTop = top;
    // oxlint-disable-next-line no-await-in-loop -- One after the other.
    await settle(50);
  }
  watcher.disconnect();
  expect(moved.length).toBeGreaterThan(5);
  expect(moved.filter((one) => one.hasAttribute('data-slot'))).toEqual([]);
});

/** A filter that hides the ship in the row with the focus, from a dialog, with a button in front that also opens one. */
function Filtered({
  kind,
  children,
}: {
  kind: 'ConfirmDialog' | 'Dialog' | 'menu';
  children: (shown: Ship[]) => React.ReactElement;
}): React.ReactElement {
  const [shown, setShown] = React.useState(ships.slice(0, 6));
  const [open, setOpen] = React.useState(false);
  const hide = (): void => {
    setShown(shown.filter(({ id }) => id !== 's2' && id !== 's3'));
    setOpen(false);
  };
  const list = (
    <div
      onKeyDown={({ key, currentTarget, target }) => {
        if (key === 'F2' && currentTarget.contains(target as Node)) setOpen(true);
      }}
      role="presentation"
      style={{ height: 300 }}
    >
      {children(shown)}
    </div>
  );
  return (
    <main>
      <Dialog title="Filters" trigger={<Button>Filters</Button>} footer={<DialogClose>Done</DialogClose>} />
      {kind === 'menu' ? (
        <ContextMenu render={list} items={<MenuItem onClick={() => setOpen(true)}>Rename</MenuItem>} />
      ) : (
        list
      )}
      <Button>After the list</Button>
      {kind === 'ConfirmDialog' ? (
        <ConfirmDialog title="Hide it?" confirmText="Save" open={open} onOpenChange={setOpen} onConfirm={hide} />
      ) : (
        <Dialog title="Name" open={open} onOpenChange={setOpen} footer={<Button onClick={hide}>Save</Button>} />
      )}
    </main>
  );
}
const filtered = {
  List: (shown: Ship[]) => (
    <List label="Ships" fill items={shown} getKey={getKey} renderItem={({ name }) => ({ title: name })} />
  ),
  DataTable: (shown: Ship[]) => (
    <DataTable
      label="Ships"
      fill
      rows={shown}
      getRowId={getKey}
      columns={[{ id: 'name', header: 'Name', cell: getName }]}
    />
  ),
  CollectionGrid: (shown: Ship[]) => (
    <CollectionGrid
      label="Ships"
      fill
      items={shown}
      getKey={getKey}
      getName={getName}
      renderItem={() => ({ media: '' })}
    />
  ),
};
const layers = ['Dialog', 'ConfirmDialog', 'menu'] as const;
test.each(Object.entries(filtered).flatMap(([name, draw]) => layers.map((kind) => [name, kind, draw] as const)))(
  'the keys go on in a %s when a %s takes the line with the focus away',
  async (_, kind, draw) => {
    await renderIn(design, <Filtered kind={kind}>{draw}</Filtered>);
    // It had a layer before, and is no place to go back to now.
    await userEvent.click(page.getByRole('button', { name: 'Filters' }));
    await userEvent.click(page.getByRole('button', { name: 'Done' }));
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    const row = page.getByRole('row', { name: 'Ship 2' });
    await userEvent.click(row);
    expect(document.activeElement?.textContent).toBe('Ship 2');
    if (kind === 'menu') {
      await userEvent.click(row, { button: 'right' });
      await userEvent.click(page.getByRole('menuitem', { name: 'Rename' }));
    } else await userEvent.keyboard('{F2}');
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    await expect.poll(() => document.activeElement?.textContent).toBe('Ship 4');
    await userEvent.keyboard('{End}');
    expect(document.activeElement?.textContent).toBe('Ship 5');
  },
);

test.each(Object.entries(filtered))('a dialog on a %s still gives the focus back to the line', async (_, draw) => {
  await renderIn(design, <Filtered kind="Dialog">{draw}</Filtered>);
  await userEvent.click(page.getByRole('row', { name: 'Ship 2' }));
  await userEvent.keyboard('{F2}');
  await expect.element(page.getByRole('dialog')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => document.activeElement?.textContent).toBe('Ship 2');
});

interface ActiveProps {
  rows: readonly Ship[];
  defaultActiveId?: string;
  onActiveIdChange?: (id: string) => void;
}
const withActiveId: Record<string, (props: ActiveProps) => React.ReactElement> = {
  DataTable: ({ rows, ...props }) => (
    <DataTable
      label="Ships"
      fill
      rows={rows}
      getRowId={getKey}
      columns={[{ id: 'name', header: 'Name', cell: getName }]}
      {...props}
    />
  ),
  CollectionGrid: ({ rows, ...props }) => (
    <CollectionGrid
      label="Ships"
      fill
      items={rows}
      getKey={getKey}
      getName={getName}
      renderItem={() => ({ media: '' })}
      {...props}
    />
  ),
};
const inBox = (list: React.ReactElement): React.ReactElement => <div style={{ width: 200, height: 300 }}>{list}</div>;
const ten = ships.slice(0, 10);
const ship = (number: number): HTMLElement =>
  page.getByRole('row', { name: `Ship ${number}`, exact: true }).element() as HTMLElement;
const focusedShip = (): string | null | undefined => document.activeElement?.textContent;

describe.each(Object.entries(withActiveId))('the remembered line of a %s', (_, draw) => {
  test('does not keep the focus away when a filter hid it until people were elsewhere', async () => {
    const screen = await renderAgainIn(design, inBox(draw({ rows: ten.slice(4), defaultActiveId: 's3' })));
    ship(4).focus();
    await screen.rerender(inBox(draw({ rows: ten, defaultActiveId: 's3' })));
    expect(focusedShip()).toBe('Ship 4');
    for (const number of [3, 2, 1]) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await userEvent.keyboard('{ArrowUp}');
      expect(focusedShip()).toBe(`Ship ${number}`);
    }
  });

  test('is there when the filter goes before people do anything, and one that never was does no harm', async () => {
    const onActiveIdChange = vi.fn();
    const screen = await renderAgainIn(design, inBox(draw({ rows: ten.slice(4), defaultActiveId: 's3' })));
    expect(ship(4)).toHaveProperty('tabIndex', 0);
    await screen.rerender(inBox(draw({ rows: ten, defaultActiveId: 's3' })));
    expect(ship(3)).toHaveProperty('tabIndex', 0);
    expect(document.activeElement).toBe(document.body);
    await screen.unmount();
    await renderIn(design, inBox(draw({ rows: ten, defaultActiveId: 'gone', onActiveIdChange })));
    expect(ship(0)).toHaveProperty('tabIndex', 0);
    ship(0).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedShip()).toBe('Ship 1');
    expect(onActiveIdChange.mock.calls).toEqual([['s0'], ['s1']]);
  });

  test('is said once, also when a sort moves it', async () => {
    const onActiveIdChange = vi.fn();
    const props = { defaultActiveId: 's3', onActiveIdChange };
    const many = ships.slice(0, 200);
    const screen = await renderAgainIn(design, inBox(draw({ rows: many, ...props })));
    await expect.poll(() => ship(3).tabIndex).toBe(0);
    ship(3).focus();
    await screen.rerender(inBox(draw({ rows: many.toReversed(), ...props })));
    await expect.poll(focusedShip).toBe('Ship 3');
    await settle();
    expect(onActiveIdChange.mock.calls).toEqual([['s3']]);
    await userEvent.keyboard('{ArrowUp}');
    expect(onActiveIdChange.mock.calls).toEqual([['s3'], ['s4']]);
  });
});
