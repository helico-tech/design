import { type ColumnState, ColumnPicker } from '@helico-tech/ui/table';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';
import { customerColumns } from '../parts/customer-columns';

function Picker(props: { defaultOpen?: boolean }): React.ReactElement {
  const [value, setValue] = React.useState<ColumnState>({ hidden: ['score'] });
  return <ColumnPicker columns={customerColumns.slice(0, 7)} value={value} onValueChange={setValue} {...props} />;
}

export default function ColumnPickerKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Picker />
      </Panel>
      {Object.keys(scenes).map((name) => (
        <Panel key={name} title={name}>
          <Scene id={`column-picker/${name}`} height={480} />
        </Panel>
      ))}
    </>
  );
}

/** The list is in a layer, outside of what is around the button. */
function InLayer({ look }: { look: string }): React.ReactElement | null {
  const [layer, setLayer] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    const timer = setTimeout(() => setLayer(document.querySelector<HTMLElement>('[data-slot="column-picker"]')), 100);
    return () => clearTimeout(timer);
  }, []);
  React.useEffect(() => {
    const item = layer?.querySelectorAll('[data-slot="column-picker-item"]')[2];
    if (look === 'hover') item?.setAttribute('data-look', look);
    else if (look === 'dragging') item?.setAttribute('data-dragging', '');
    else {
      item?.setAttribute('data-target', '');
      item?.setAttribute('data-edge', look);
    }
  }, [layer, look]);
  return <Picker defaultOpen />;
}

export const scenes = {
  open: () => <Picker defaultOpen />,
  german: () => (
    <ColumnPicker
      defaultOpen
      columns={[
        { id: 'name', header: 'Rechnungsempfänger', cell: () => null },
        { id: 'tax', header: 'Umsatzsteueridentifikationsnummer der Gesellschaft', cell: () => null },
      ]}
      value={{}}
      onValueChange={() => undefined}
    />
  ),
  hover: () => <InLayer look="hover" />,
  dragging: () => <InLayer look="dragging" />,
  before: () => <InLayer look="before" />,
  after: () => <InLayer look="after" />,
};
