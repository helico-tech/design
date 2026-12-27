import { EmptyState, MenuItem, only, Select, Text } from '@helico-tech/ui';
import { type CellFieldProps, DataTable, type DataTableColumn } from '@helico-tech/ui/table';
import * as React from 'react';
import { type Customer, makeCustomers } from '../../data/customers';
import { ForceLook, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';
import { customerColumns } from '../parts/customer-columns';

const idOf = ({ id }: Customer): string => id;
const nothing = (): void => undefined;
const few = makeCustomers(6);
const pick = (...ids: readonly string[]): readonly DataTableColumn<Customer>[] =>
  ids.flatMap((id) => customerColumns.find((column) => column.id === id) ?? []);
const facts = pick('name', 'status', 'currency', 'balance', 'contact');
const short = pick('name', 'status', 'contact');
const menuOf = (): React.ReactElement => <MenuItem>Send invoice</MenuItem>;
const withFoot: typeof facts = [{ ...facts[0]!, footer: (rows) => `${rows.length} customers` }, ...facts.slice(1)];
const shared = { label: 'Customers', columns: facts, rows: few, getRowId: idOf };

/** What the pointer and the keys do to a part, and what people do for only a moment. */
const parts = [
  ['hover', 'table-row'],
  ['active', 'table-row'],
  ['focus', 'table-row'],
  ['focus', 'table-cell'],
  ['hover', 'data-table-menu'],
  ['active', 'data-table-menu'],
  ['focus', 'data-table-menu'],
  ['hover', 'data-table-resizer'],
  ['focus', 'data-table-resizer'],
  ['dragging', 'data-table-resizer'],
  ['before', 'table-head-cell'],
  ['after', 'table-head-cell'],
  ['dragging', 'table-head-cell'],
] as const;

export default function DataTableKit(): React.ReactElement {
  const [customers] = React.useState(() => makeCustomers(5000));
  return (
    <>
      <Panel title="Many rows" note="5,000 rows and 24 columns. The name stays in view when you scroll sideways.">
        <Specimen width={720} height={420}>
          <DataTable
            label="Customers"
            columns={customerColumns}
            rows={customers}
            getRowId={idOf}
            selectable
            onRowPress={nothing}
            fill
          />
        </Specimen>
      </Panel>
      {(['rows', 'grid', 'none'] as const).map((lines) => (
        <Panel key={lines} title={`Lines: ${lines}`}>
          <Specimen width={720}>
            <DataTable
              {...shared}
              lines={lines}
              selectable
              defaultSelection={{ mode: 'include', ids: new Set([few[1]!.id, few[2]!.id]) }}
              current={few[3]!.id}
              onRowPress={nothing}
              rowStatus={({ status }) => ({
                tone: status === 'blocked' ? 'danger' : status === 'late' ? 'warning' : 'neutral',
                ...(status === 'trial' ? { struck: 'Has ended' } : {}),
              })}
            />
          </Specimen>
        </Panel>
      ))}
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((rowHeight) => (
        <Panel key={rowHeight} title={`Rows: ${rowHeight}`}>
          <Specimen width={720}>
            <DataTable {...shared} rows={few.slice(0, 3)} rowHeight={rowHeight} />
          </Specimen>
        </Panel>
      ))}
      <Panel title="A foot, and a menu for a row">
        <Specimen width={720}>
          <DataTable {...shared} columns={withFoot} rowMenu={menuOf} />
        </Specimen>
      </Panel>
      <Panel title="Changed columns" note="In another order, one is hidden, and two stay in view.">
        <Specimen width={480}>
          <DataTable
            {...shared}
            defaultColumnState={{
              order: ['name', 'contact', 'status', 'currency', 'balance'],
              hidden: ['currency'],
              frozen: 'contact',
              sizes: { contact: 140 },
            }}
          />
        </Specimen>
      </Panel>
      <Panel title="On a phone">
        <Specimen width={320}>
          <DataTable {...shared} rows={few.slice(0, 2)} selectable defaultSelection={only(few[1]!.id)} />
        </Specimen>
      </Panel>
      <Panel title="On a phone, with columns">
        <Specimen width={320}>
          <DataTable {...shared} rows={few.slice(0, 3)} narrow="table" />
        </Specimen>
      </Panel>
      <Panel title="Groups">
        <Specimen width={720}>
          <DataTable {...shared} columns={short} groups={{ of: ({ country }) => country }} />
        </Specimen>
      </Panel>
      <Panel title="Rows in rows">
        <Specimen width={720}>
          <DataTable
            {...shared}
            columns={short}
            rows={few.slice(0, 2)}
            getChildren={(row) => (row === few[0] ? few.slice(2, 4) : row === few[2] ? few.slice(4) : null)}
            defaultOpen={{ mode: 'include', ids: new Set([few[0]!.id, few[2]!.id]) }}
          />
        </Specimen>
      </Panel>
      <Panel title="Details of a row">
        <Specimen width={720}>
          <DataTable
            {...shared}
            columns={short}
            rows={few.slice(0, 3)}
            renderDetail={({ route, terminal }) => (
              <Text>
                {route}, from the {terminal}
              </Text>
            )}
            defaultOpen={{ mode: 'include', ids: new Set([few[1]!.id]) }}
          />
        </Specimen>
      </Panel>
      {parts.map(([look, slot]) => (
        <Panel key={`${look} ${slot}`} title={`${slot}: ${look}`}>
          <Specimen width={480}>
            <ForceLook look={look} slot={slot} only={1}>
              <DataTable {...shared} columns={short} rows={few.slice(0, 2)} onRowPress={nothing} />
            </ForceLook>
          </Specimen>
        </Panel>
      ))}
      <Panel title="First time">
        <Specimen width={480}>
          <DataTable {...shared} columns={short} rows={[]} loading />
        </Specimen>
      </Panel>
      <Panel title="New rows on their way">
        <Specimen width={480}>
          <DataTable {...shared} columns={short} rows={few.slice(0, 2)} loading />
        </Specimen>
      </Panel>
      <Panel title="No rows">
        <Specimen width={480}>
          <DataTable {...shared} columns={short} rows={[]} empty={<EmptyState title="Nobody has these filters" />} />
        </Specimen>
      </Panel>
      <Panel title="It went wrong">
        <Specimen width={480}>
          <DataTable
            {...shared}
            columns={short}
            rows={[]}
            empty={<EmptyState kind="error" title="The customers did not come" onRetry={nothing} />}
          />
        </Specimen>
      </Panel>
      {(['loading', 'failed'] as const).map((more) => (
        <Panel key={more} title={`More rows: ${more}`}>
          <Specimen width={480}>
            <DataTable {...shared} columns={short} rows={few.slice(0, 2)} more={more} onMore={nothing} total={5000} />
          </Specimen>
        </Panel>
      ))}
      <Panel title="A cell in change">
        <Scene id="data-table/edit" height={320} />
      </Panel>
      <Panel title="A value that was not saved">
        <Scene id="data-table/problem" height={320} />
      </Panel>
      <Panel title="Menu of a column">
        <Scene id="data-table/menu" height={480} />
      </Panel>
    </>
  );
}

/** With a field of the app, that stays open when the frame beside it takes the focus. */
const withField = short.map((column) =>
  column.edit
    ? {
        ...column,
        edit: {
          ...column.edit,
          field: ({ label, value, save }: CellFieldProps<Customer>) => (
            <Select aria-label={label} size="xs" items={[{ value, label: value }]} value={value} onValueChange={save} />
          ),
        },
      }
    : column,
);
const inFrame = { ...shared, columns: short, onCellEdit: () => 'the harbour does not know this person' };

/** Does what people do: press twice on a cell, and type another name. It looks what is there before each step. */
function Edited({ value, children }: { value?: string; children: React.ReactNode }): React.ReactNode {
  React.useEffect(() => {
    const step = (): void => {
      const field = document.querySelector<HTMLInputElement>('[data-slot="data-table-editor"] :is(input, button)');
      if (document.querySelector('[data-slot="data-table-problem"]') || (field && value === undefined))
        clearInterval(timer);
      else if (!field)
        document.querySelector('[data-editable]')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      else if (value !== undefined && field.value !== value) {
        // React hears a new value only when it does not come from React.
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, value);
        field.dispatchEvent(new Event('input', { bubbles: true }));
      } else field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    };
    const timer = setInterval(step, 100);
    return () => clearInterval(timer);
  }, [value]);
  return children;
}

export const scenes = {
  edit: () => (
    <Edited>
      <DataTable {...inFrame} columns={withField} />
    </Edited>
  ),
  problem: () => (
    <Edited value="Nobody">
      <DataTable {...inFrame} />
    </Edited>
  ),
  menu: () => (
    <PressOnce name="Options for Status">
      <DataTable {...inFrame} />
    </PressOnce>
  ),
};
