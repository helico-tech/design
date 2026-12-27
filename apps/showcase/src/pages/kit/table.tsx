import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  FormattedNumber,
  MenuItem,
  Meter,
  StatusIcon,
  Table,
  type TableColumn,
} from '@helico-tech/ui';
import * as React from 'react';
import { type Crossing, crossings, ships } from '../../data/ferries';
import { ForceLook, looks, Panel, Specimen } from '../../kit/matrix';
import { PressOther } from '../../kit/press';
import { Scene } from '../../kit/scene';

const nothing = (): void => undefined;
const idOf = ({ id }: Crossing): string => id;
const seats = (crossing: Crossing): number => ships.find(({ name }) => name === crossing.ship)?.passengers ?? 0;
const status = ({ status: kind, delay }: Crossing): React.ReactElement => {
  if (kind === 'delayed') return <StatusIcon status="late">{delay} min late</StatusIcon>;
  if (kind === 'cancelled') return <StatusIcon status="cancelled">Cancelled</StatusIcon>;
  if (kind === 'boarding') return <StatusIcon status="active">Boarding</StatusIcon>;
  return <StatusIcon status="ok">On time</StatusIcon>;
};

const columns: readonly TableColumn<Crossing>[] = [
  { id: 'to', header: 'To', cell: ({ to }) => to, sortBy: ({ to }) => to, rowHeader: true },
  { id: 'time', header: 'Time', cell: ({ time }) => time, sortBy: ({ time }) => time, width: 'fit' },
  { id: 'ship', header: 'Ship', cell: ({ ship }) => ship, hideBelow: 'md' },
  { id: 'berth', header: 'Berth', cell: ({ berth }) => berth, align: 'end', hideBelow: 'lg' },
  {
    id: 'load',
    header: 'Load',
    cell: (crossing) => (
      <Meter aria-label="Load" value={crossing.passengers} max={seats(crossing)} showValue="total" size="sm" />
    ),
    width: 'fill',
  },
  {
    id: 'cars',
    header: 'Cars',
    cell: ({ cars }) => <FormattedNumber value={cars} />,
    sortBy: ({ cars }) => cars,
    align: 'end',
    footer: (rows) => <FormattedNumber value={rows.reduce((sum, { cars }) => sum + cars, 0)} />,
  },
  { id: 'status', header: 'Status', cell: status, aside: true, width: 'fit' },
];
/** Long words, a value of two parts, a control, and a column whose name only screen readers hear. */
const german: readonly TableColumn<Crossing>[] = [
  { id: 'to', header: 'Zielhafen', cell: ({ to }) => `Schnellfährverbindung ${to}`, sortBy: ({ to }) => to },
  {
    id: 'time',
    header: 'Planmäßige Abfahrtszeit',
    cell: ({ time, delay }) => (
      <>
        {time} {delay ? <Badge tone="warning">{`+${delay}`}</Badge> : null}
      </>
    ),
  },
  {
    id: 'cars',
    header: 'Fahrzeugstellplatzbelegung',
    cell: ({ cars }) => <FormattedNumber value={cars} total={120} />,
    align: 'end',
  },
  {
    id: 'follow',
    header: 'Benachrichtigen',
    headerHidden: true,
    cell: ({ to, time }) => <Checkbox aria-label={`Benachrichtigen: ${time} ${to}`} />,
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ status: kind }) =>
      kind === 'cancelled' ? <StatusIcon status="failed">Witterungsbedingt gestrichen</StatusIcon> : null,
    aside: true,
  },
];
const few = columns.filter(({ id }) => ['cars', 'time', 'to'].includes(id));

export default function TableKit(): React.ReactElement {
  const [selected, setSelected] = React.useState('2030-lisse');
  return (
    <>
      {([720, 480, 320] as const).map((width) => (
        <Panel key={width} title={`${width} wide`} note="Columns go when there is no room. Then rows become blocks.">
          <Specimen width={width}>
            <Table
              label={`Crossings, ${width} wide`}
              columns={columns}
              rows={crossings}
              getRowId={idOf}
              defaultSort={{ column: 'time', direction: 'ascending' }}
              onRowPress={({ id }) => setSelected(id)}
              selected={selected}
              stickyHeader={false}
              rowStatus={({ status: kind }) => {
                if (kind === 'cancelled') return { tone: 'danger', struck: 'Cancelled' };
                return kind === 'delayed' ? { tone: 'warning' } : undefined;
              }}
            />
          </Specimen>
        </Panel>
      ))}
      <Panel title="Looks of a row">
        {looks.map((look) => (
          <Specimen key={look} width={320}>
            <ForceLook look={look} slot={look === 'focus' ? 'table-link table-sort' : 'table-row table-sort'} only={1}>
              <Table
                label={`Row: ${look}`}
                columns={few}
                rows={crossings.slice(0, 3)}
                getRowId={idOf}
                onRowPress={nothing}
                narrow="table"
                stickyHeader={false}
              />
            </ForceLook>
          </Specimen>
        ))}
      </Panel>
      <Panel title="A menu of a row" note="Press a row with the other button, or hold it with a finger.">
        <Scene id="table/menu" height={320} width={390} />
      </Panel>
      <Panel title="Heights of a row">
        {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((height) => (
          <Specimen key={height} width={320}>
            <Table
              label={`Row height ${height}`}
              columns={few}
              rows={crossings.slice(0, 2)}
              getRowId={idOf}
              rowHeight={height}
              narrow="table"
              stickyHeader={false}
            />
          </Specimen>
        ))}
      </Panel>
      <Panel title="Long words, a value of two parts and a control">
        <Specimen width={320} lang="de">
          <Table
            label="Überfahrten"
            columns={german}
            rows={crossings}
            getRowId={idOf}
            rowHref={({ id }) => `#${id}`}
            stickyHeader={false}
          />
        </Specimen>
      </Panel>
      <Panel title="Columns that have no room" note="The table scrolls sideways, and not the page.">
        <Specimen width={320}>
          <Table
            label="Crossings, all columns"
            columns={columns}
            rows={crossings}
            getRowId={idOf}
            narrow="table"
            rowHeight="sm"
          />
        </Specimen>
      </Panel>
      <Panel title="It scrolls by itself" note="The names of the columns stay.">
        <Specimen width={320} height={160}>
          <Table label="Crossings in a box" columns={few} rows={crossings} getRowId={idOf} narrow="table" fill />
        </Specimen>
      </Panel>
      <Panel title="Loading and empty">
        <Specimen width={480}>
          <Table label="Loading" columns={columns} rows={[]} getRowId={idOf} loading />
        </Specimen>
        <Specimen width={480}>
          <Table label="Loading again" columns={columns} rows={crossings.slice(0, 2)} getRowId={idOf} loading />
        </Specimen>
        <Specimen width={480}>
          <Table label="Empty" columns={columns} rows={[]} getRowId={idOf} />
        </Specimen>
        <Specimen width={320}>
          <Table
            label="Nothing found"
            columns={columns}
            rows={[]}
            getRowId={idOf}
            empty={
              <EmptyState
                kind="no-results"
                size="sm"
                title="No crossings to Kråkvik"
                actions={<Button>Clear</Button>}
              />
            }
          />
        </Specimen>
      </Panel>
    </>
  );
}

export const scenes = {
  menu: () => (
    <PressOther slot="table-row">
      <Table
        label="Crossings with a menu"
        columns={few}
        rows={crossings.slice(0, 3)}
        getRowId={idOf}
        narrow="table"
        rowMenu={({ to }) => (
          <>
            <MenuItem>{`Open ${to}`}</MenuItem>
            <MenuItem tone="danger">Cancel crossing</MenuItem>
          </>
        )}
      />
    </PressOther>
  ),
};
