import { Button, DisplayOptions, type DisplayOptionsProps, type DisplayValue } from '@helico-tech/ui';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

function Options(props: Partial<DisplayOptionsProps>): React.ReactElement {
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
      groupings={[
        { value: 'city', label: 'City' },
        { value: 'terminal', label: 'Terminal' },
      ]}
      orders={[
        { value: 'name', label: 'Name' },
        { value: 'balance', label: 'Balance' },
      ]}
      properties={[
        { value: 'status', label: 'Status' },
        { value: 'city', label: 'City' },
        { value: 'balance', label: 'Balance' },
        { value: 'contact', label: 'Contact' },
        { value: 'terminal', label: 'Terminal' },
      ]}
      {...props}
    />
  );
}

export default function DisplayOptionsKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Options />
      </Panel>
      <Panel title="With a button of the app">
        <Options trigger={<Button size="sm">Display</Button>} />
      </Panel>
      {Object.keys(scenes).map((name) => (
        <Panel key={name} title={name}>
          <Scene id={`display-options/${name}`} height={480} />
        </Panel>
      ))}
    </>
  );
}

export const scenes = {
  open: () => <Options defaultOpen />,
  order: () => <Options defaultOpen layouts={undefined} groupings={undefined} properties={undefined} />,
  german: () => (
    <Options
      defaultOpen
      layouts={[
        { value: 'list', label: 'Kundenliste' },
        { value: 'board', label: 'Zeitleiste' },
        { value: 'map', label: 'Hafenkarte' },
      ]}
      orders={[{ value: 'name', label: 'Rechnungsempfängername' }]}
      properties={[
        { value: 'tax', label: 'Umsatzsteueridentifikationsnummer' },
        { value: 'city', label: 'Ansprechpartner' },
      ]}
    />
  ),
};
