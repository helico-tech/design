import { DisplayOptions, type DisplayOptionsProps, type DisplayValue } from '@helico-tech/ui';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

function Options(props: Pick<DisplayOptionsProps, 'defaultOpen'>): React.ReactElement {
  const [value, setValue] = React.useState<DisplayValue>({ properties: ['status'] });
  return (
    <DisplayOptions
      value={value}
      onValueChange={setValue}
      onReset={() => setValue({})}
      layouts={[
        { value: 'list', label: 'List' },
        { value: 'board', label: 'Board' },
      ]}
      groupings={[{ value: 'city', label: 'City' }]}
      orders={[
        { value: 'name', label: 'Name' },
        { value: 'balance', label: 'Balance' },
      ]}
      properties={[
        { value: 'status', label: 'Status' },
        { value: 'city', label: 'City' },
      ]}
      {...props}
    />
  );
}

/** Group A shows every slot, axis and state here. */
export default function DisplayOptionsKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Options />
      </Panel>
      <Panel title="Open">
        <Scene id="display-options/open" height={480} />
      </Panel>
    </>
  );
}

export const scenes = { open: () => <Options defaultOpen /> };
