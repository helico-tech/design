import { type Filter, FilterBar, type FilterField } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const fields: readonly FilterField[] = [
  {
    id: 'status',
    label: 'Status',
    kind: 'choice',
    items: [
      { value: 'active', label: 'Active' },
      { value: 'late', label: 'Pays late' },
      { value: 'blocked', label: 'Blocked' },
    ],
  },
  { id: 'name', label: 'Name', kind: 'text' },
  { id: 'balance', label: 'Balance', kind: 'number' },
];
const late: Filter = { field: 'status', test: 'is', values: ['late', 'blocked'] };
const parts = ['filter-bar-test', 'filter-bar-value', 'filter-bar-remove'] as const;

function Filters({ start, end }: { start: readonly Filter[]; end?: string }): React.ReactElement {
  const [value, setValue] = React.useState(start);
  return <FilterBar fields={fields} value={value} onValueChange={setValue} end={end} />;
}

export default function FilterBarKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={720}>
          <Filters
            start={[
              late,
              { field: 'balance', test: 'more', values: ['500'] },
              { field: 'name', test: 'notEmpty', values: [] },
            ]}
            end="214 customers"
          />
        </Specimen>
      </Panel>
      <Panel title="No filters">
        <Specimen width={720}>
          <Filters start={[]} end="5,000 customers" />
        </Specimen>
      </Panel>
      <Panel title="Without a value, for example from an old link">
        <Specimen width={480}>
          <Filters start={[{ field: 'name', test: 'contains', values: [] }]} />
        </Specimen>
      </Panel>
      <Panel title="Many filters on a phone">
        <Specimen width={320}>
          <Filters
            start={[late, { field: 'name', test: 'contains', values: ['Noorderkoeling en opslag Veldhaven'] }]}
            end="2 customers"
          />
        </Specimen>
      </Panel>
      <Panel title="A long name in a narrow pane">
        <Specimen width={320} lang="de">
          <FilterBar
            fields={[{ id: 'tax', label: 'Umsatzsteueridentifikationsnummer', kind: 'text' }, ...fields]}
            defaultValue={[{ field: 'tax', test: 'notContains', values: ['Donaudampfschifffahrtsgesellschaft'] }, late]}
          />
        </Specimen>
      </Panel>
      <Matrix title="States of the parts" rows={parts} columns={looks}>
        {(slot, look) => (
          <ForceLook look={look} slot={slot}>
            <Filters start={[late]} />
          </ForceLook>
        )}
      </Matrix>
      {Object.keys(scenes).map((name) => (
        <Panel key={name} title={name}>
          <Scene id={`filter-bar/${name}`} height={320} />
        </Panel>
      ))}
    </>
  );
}

export const scenes = {
  choice: () => (
    <PressOnce name="Change the filter Status: Pays late, Blocked">
      <Filters start={[late]} />
    </PressOnce>
  ),
  text: () => (
    <PressOnce name="Change the filter Name: Duinzicht">
      <Filters start={[{ field: 'name', test: 'contains', values: ['Duinzicht'] }]} />
    </PressOnce>
  ),
  tests: () => (
    <PressOnce name="is any of">
      <Filters start={[late]} />
    </PressOnce>
  ),
  number: () => (
    <PressOnce name="Change the filter Balance: 500">
      <Filters start={[{ field: 'balance', test: 'more', values: ['500'] }]} />
    </PressOnce>
  ),
};
