import { SavedViews, type SavedViewsProps } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const nothing = (): void => undefined;
const views = [
  { id: 'all', label: 'All', fixed: true },
  { id: 'late', label: 'Pay late', count: 412 },
  { id: 'freight', label: 'Freight', count: 1204 },
];

function Views(props: Partial<SavedViewsProps>): React.ReactElement {
  const [value, setValue] = React.useState('late');
  return (
    <SavedViews
      label="Views of the customers"
      views={views}
      value={value}
      onValueChange={setValue}
      onSave={nothing}
      onSaveNew={nothing}
      onReset={nothing}
      onRename={nothing}
      onDelete={nothing}
      onShare={nothing}
      onReorder={nothing}
      {...props}
    />
  );
}

export default function SavedViewsKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={720}>
          <Views />
        </Specimen>
      </Panel>
      <Panel title="With changes that are not saved">
        <Specimen width={720}>
          <Views changed />
        </Specimen>
      </Panel>
      <Panel title="On a phone">
        <Specimen width={320}>
          <Views changed />
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['chosen', 'other'] as const} columns={looks}>
        {(row, look) => (
          <ForceLook look={look} slot="saved-views-item" only={row === 'chosen' ? 1 : 2}>
            <Views />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Menu of a view">
        <Scene id="saved-views/menu" height={480} />
      </Panel>
    </>
  );
}

export const scenes = {
  menu: () => (
    <PressOnce name="Options for Pay late">
      <Views changed />
    </PressOnce>
  ),
};
