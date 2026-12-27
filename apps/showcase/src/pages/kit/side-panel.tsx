import { Button, IconButton, SidePanel, Text } from '@helico-tech/ui';
import { Copy } from 'lucide-react';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const nothing = (): void => undefined;
const shared = {
  open: true,
  onClose: nothing,
  title: 'Meridiaan',
  description: 'In the harbour of Veldhaven',
  actions: <IconButton label="Copy the name" icon={<Copy />} size="sm" />,
  footer: <Button variant="primary">Save</Button>,
  children: <Text>Built in 2014, for 640 people and 120 cars.</Text>,
} as const;

export default function SidePanelKit(): React.ReactElement {
  return (
    <>
      {(['end', 'start'] as const).map((side) => (
        <Panel key={side} title={`At the ${side}`}>
          <Specimen width={480} height={420}>
            <SidePanel {...shared} side={side} />
          </Specimen>
        </Panel>
      ))}
      {(['sm', 'lg'] as const).map((size) => (
        <Panel key={size} title={`Size ${size}`}>
          <Specimen width={480} height={420}>
            <SidePanel {...shared} size={size} />
          </Specimen>
        </Panel>
      ))}
      <Panel title="On a phone it is a drawer">
        <Scene id="side-panel/phone" height={640} width={390} />
      </Panel>
    </>
  );
}

export const scenes = { phone: () => <SidePanel {...shared} /> };
