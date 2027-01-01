import { Button, DescriptionList, IconButton, SidePanel, Text } from '@helico-tech/ui';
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
  children: (
    <DescriptionList
      items={[
        { label: 'Built', value: '2014' },
        { label: 'People', value: '640' },
        { label: 'Cars', value: '120' },
        { label: 'Captain', value: 'Ines Achterberg' },
      ]}
    />
  ),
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
      <Panel title="Only a title and words">
        <Specimen width={320}>
          <SidePanel open onClose={nothing} title="South quay" size="lg">
            <Text>Closed until Thursday: the crane is broken.</Text>
          </SidePanel>
        </Specimen>
      </Panel>
      <Panel title="German, in 320 pixels">
        <Specimen width={320} height={420} lang="de">
          <SidePanel
            {...shared}
            size="lg"
            title="Rettungswestenaufbewahrungsraum"
            description="Zuletzt überprüft von der Schifffahrtssicherheitsbehörde"
            actions={<IconButton label="Namen kopieren" icon={<Copy />} size="sm" />}
            footer={
              <>
                <Button>Zurücksetzen und verwerfen</Button>
                <Button variant="primary">Änderungen speichern</Button>
              </>
            }
          />
        </Specimen>
      </Panel>
      <Panel title="On a phone it is a drawer">
        <Scene id="side-panel/phone" height={640} width={390} />
      </Panel>
    </>
  );
}

export const scenes = { phone: () => <SidePanel {...shared} /> };
