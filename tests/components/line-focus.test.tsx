import { type DesignDefinition, InlineEdit, only } from '@helico-tech/ui';
import { List } from '@helico-tech/ui/list';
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
