import { SidePanel, Stack, StatusBar, StatusBarItem, Text } from '@helico-tech/ui';
import { SplitView, type SplitViewProps } from '@helico-tech/ui/split-view';
import type * as React from 'react';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const nothing = (): void => undefined;
const mail: SplitViewProps['panes'] = [
  {
    id: 'folders',
    label: 'Folders',
    size: 'sm',
    collapsible: true,
    header: <Text>Bram Dekker</Text>,
    children: (
      <Stack>
        <Text>Inbox</Text>
        <Text>Harbour office</Text>
        <Text>Archive</Text>
      </Stack>
    ),
  },
  {
    id: 'message',
    label: 'Message',
    children: <Text>The 08:30 to Sundholm leaves from the south quay.</Text>,
    footer: <StatusBar start={<StatusBarItem>214 messages</StatusBarItem>} />,
  },
];
const log: SplitViewProps['panes'] = [
  { id: 'route', label: 'Route', children: <Text>Veldhaven to Sundholm</Text> },
  { id: 'log', label: 'Log', size: 'md', min: 80, children: <Text>Left on time</Text> },
];

export default function SplitViewKit(): React.ReactElement {
  return (
    <>
      <Panel
        title="Beside each other"
        note="Drag the line, use the arrows on it, or press Enter on it to fold the pane."
      >
        <Specimen width={720} height={420}>
          <SplitView panes={mail} />
        </Specimen>
      </Panel>
      <Panel title="Three panes, with a panel in the last one">
        <Specimen width={720} height={420}>
          <SplitView
            defaultLayout={{ sizes: { folders: 160, facts: 240 } }}
            panes={[
              ...mail,
              {
                id: 'facts',
                label: 'Facts',
                size: 'sm',
                flush: true,
                children: (
                  <SidePanel open onClose={nothing} title="Meridiaan">
                    <Text>For 640 people</Text>
                  </SidePanel>
                ),
              },
            ]}
          />
        </Specimen>
      </Panel>
      <Panel title="Folded">
        <Specimen width={720} height={160}>
          <SplitView panes={mail} defaultLayout={{ folded: ['folders'] }} />
        </Specimen>
      </Panel>
      <Panel title="Below each other">
        <Specimen width={480} height={420}>
          <SplitView orientation="vertical" panes={log} />
        </Specimen>
      </Panel>
      <Matrix
        title="States of the line"
        rows={['horizontal', 'vertical'] as const}
        columns={['rest', 'hover', 'active', 'focus', 'dragging'] as const}
      >
        {(orientation, look) => (
          <Specimen width={160} height={160}>
            <ForceLook look={look} slot="split-view-divider">
              <SplitView orientation={orientation} panes={log} defaultLayout={{ sizes: { log: 80 } }} />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="On a phone one pane shows at a time">
        <Scene id="split-view/phone" height={320} width={390} />
      </Panel>
    </>
  );
}

export const scenes = { phone: () => <SplitView panes={mail} defaultShown="message" /> };
