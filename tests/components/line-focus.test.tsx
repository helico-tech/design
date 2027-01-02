import { type DesignDefinition, InlineEdit, only } from '@helico-tech/ui';
import { CollectionGrid, List, Listbox } from '@helico-tech/ui/list';
import { DataTable } from '@helico-tech/ui/table';
import { Tree } from '@helico-tech/ui/tree';
import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle } from '../support/render';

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
