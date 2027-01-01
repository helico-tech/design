import {
  Avatar,
  BulkActionBar,
  FacetList,
  FilterBar,
  only,
  SavedViews,
  SidePanel,
  StatusBar,
  StatusBarItem,
  ToolbarButton,
} from '@helico-tech/ui';
import { List } from '@helico-tech/ui/list';
import { SplitView } from '@helico-tech/ui/split-view';
import { DataTable } from '@helico-tech/ui/table';
import { SortableList, Tree } from '@helico-tech/ui/tree';

const nothing = (): void => undefined;
const nameOf = (name: string): string => name;
const crossings = Array.from({ length: 80 }, (_, index) => `Crossing ${index + 1}`);
const few = crossings.slice(0, 4);

/** Tables, lists and panes, as an app writes them. For the tests that look at all. */
export const work = (
  <>
    <SavedViews
      views={[
        { id: 'all', label: 'All' },
        { id: 'late', label: 'Late', count: 3 },
      ]}
      value="late"
      onValueChange={nothing}
      onSaveNew={nothing}
    />
    <FilterBar
      fields={[{ id: 'port', label: 'Port', kind: 'text' }]}
      value={[{ field: 'port', test: 'contains', values: ['Sund'] }]}
      end="80 crossings"
    />
    <DataTable
      label="Crossings"
      columns={[
        { id: 'name', header: 'Crossing', rowHeader: true, cell: nameOf, sortBy: nameOf },
        { id: 'port', header: 'Port', cell: () => 'Sundholm' },
        { id: 'cars', header: 'Cars', size: 90, align: 'end', cell: () => 48 },
      ]}
      rows={crossings}
      getRowId={nameOf}
      selectable
    />
    <BulkActionBar selection={only('Crossing 1')} total={80} placement="inline" onClear={nothing}>
      <ToolbarButton>Cancel</ToolbarButton>
    </BulkActionBar>
    <div style={{ height: 300 }}>
      <SplitView
        defaultLayout={{ sizes: { list: 180 } }}
        panes={[
          {
            id: 'list',
            label: 'List of crossings',
            size: 'sm',
            flush: true,
            children: (
              <List
                label="Messages"
                items={crossings}
                getKey={nameOf}
                renderItem={(name) => ({ media: <Avatar name={name} />, title: name, meta: '08:30' })}
                selectionMode="multiple"
                boxes
                fill
              />
            ),
            footer: <StatusBar start={<StatusBarItem onClick={nothing}>80 crossings</StatusBarItem>} />,
          },
          {
            id: 'facts',
            label: 'Facts of the crossing',
            children: (
              <SidePanel open onClose={nothing} title="Meridiaan">
                Seven people
              </SidePanel>
            ),
          },
        ]}
      />
    </div>
    <Tree
      label="Places"
      items={few}
      getKey={nameOf}
      getName={nameOf}
      getChildren={(name) => (name === few[0] ? ['Gate A', 'Gate B'] : null)}
      renderItem={(name) => ({ title: name })}
      defaultOpen={only(few[0]!)}
      onMove={nothing}
    />
    <SortableList
      aria-label="Order"
      items={few}
      getKey={nameOf}
      getName={nameOf}
      renderItem={nameOf}
      onReorder={nothing}
    />
    <FacetList
      facets={[
        {
          id: 'port',
          label: 'Port',
          values: [
            { value: 'sundholm', label: 'Sundholm', count: 40 },
            { value: 'marsk', label: 'Marsk', count: 3 },
          ],
        },
      ]}
      defaultValue={{ port: { include: ['marsk'] } }}
    />
  </>
);
