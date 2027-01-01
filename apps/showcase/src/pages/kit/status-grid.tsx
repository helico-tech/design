import { type StatusCell, StatusGrid } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { KeysOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const statusOf = (index: number): StatusCell['status'] => {
  if (index % 37 === 9) return 'failed';
  if (index % 23 === 4) return 'late';
  return index % 41 === 40 ? 'off' : 'ok';
};
const engines = (name: string, count: number, start = 0): StatusCell[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${name} ${index}`,
    label: `${name} ${index + 1}`,
    status: statusOf(index + start),
  }));
const few: StatusCell[] = (['ok', 'late', 'failed', 'off', 'active'] as const).map((status) => ({
  id: status,
  label: `Engine ${status}`,
  status,
  detail: status === 'failed' ? 'since 07:10' : undefined,
}));

export default function StatusGridKit(): React.ReactElement {
  const [selected, setSelected] = React.useState<string | null>('Halvard 4');
  return (
    <>
      <Matrix title="Sizes" rows={['all kinds']} columns={['sm', 'md', 'lg']}>
        {(_, size) => <StatusGrid label={`Engines, ${size}`} size={size} groups={[{ id: 'all', cells: few }]} />}
      </Matrix>
      <Panel title="In groups, one open">
        <Specimen width={480}>
          <StatusGrid
            label="Engines of the fleet"
            groups={[
              { id: 'halvard', title: 'Halvard', cells: engines('Halvard', 40) },
              { id: 'ines', title: 'Ines', cells: engines('Ines', 64, 11) },
            ]}
            selected={selected}
            onSelect={setSelected}
          />
        </Specimen>
      </Panel>
      <Panel title="Where the keys are">
        <Scene id="status-grid/keys" height={240} />
      </Panel>
      <Panel title="Long words on a phone">
        <Specimen width={160} lang="de">
          <StatusGrid
            label="Anlagen"
            groups={[
              {
                id: 'anlagen',
                title: 'Schiffsantriebsüberwachungsanlagen',
                cells: [
                  { id: 'bug', label: 'Bugstrahlruder', status: 'failed', detail: 'seit gestern Nachmittag gestört' },
                  { id: 'heck', label: 'Heckruder', status: 'ok' },
                ],
              },
            ]}
          />
        </Specimen>
      </Panel>
      <Panel title="90 days of a service">
        <Specimen width={480}>
          <StatusGrid label="The last 90 days" size="sm" groups={[{ id: 'days', cells: engines('Day', 90, 3) }]} />
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['a block']} columns={looks}>
        {(_, look) => (
          <ForceLook look={look} slot="status-grid-cell" only={1}>
            <StatusGrid label={`Engines, ${look}`} groups={[{ id: 'all', cells: few }]} onSelect={() => undefined} />
          </ForceLook>
        )}
      </Matrix>
    </>
  );
}

export const scenes = {
  keys: () => (
    <KeysOnce slot="status-grid-cell" keys="ArrowRight ArrowRight">
      <StatusGrid label="Engines" groups={[{ id: 'all', cells: few }]} />
    </KeysOnce>
  ),
};
