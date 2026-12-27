import { Card, ContextMenu, MenuItem, MenuSeparator, MenuSub, Stack, Text } from '@helico-tech/ui';
import * as React from 'react';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const items = (
  <>
    <MenuItem shortcut="Enter">Open</MenuItem>
    <MenuSub label="Move to">
      <MenuItem>Berth 1</MenuItem>
      <MenuItem>Berth 2</MenuItem>
    </MenuSub>
    <MenuSeparator />
    <MenuItem tone="danger">Cancel crossing</MenuItem>
  </>
);

export default function ContextMenuKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Press it with the other button, or hold it with a finger.">
        <Specimen width={320}>
          <ContextMenu items={items}>
            <Card>
              <Text>SK 112 to Sundholm</Text>
            </Card>
          </ContextMenu>
        </Specimen>
      </Panel>
      <Panel title="Open">
        <Scene id="context-menu/open" height={320} />
      </Panel>
    </>
  );
}

function Opened({ children }: { children: React.ReactNode }): React.ReactNode {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const part = document.querySelector('[data-slot="context-menu"]');
      const { left = 0, top = 0 } = part?.getBoundingClientRect() ?? {};
      const place = { bubbles: true, cancelable: true, clientX: left + 40, clientY: top + 20 };
      part?.dispatchEvent(new MouseEvent('contextmenu', place));
    }, 100);
    return () => clearTimeout(timer);
  }, []);
  return children;
}

export const scenes = {
  open: () => (
    <Opened>
      <Stack>
        <ContextMenu items={items}>
          <Card>
            <Text>SK 112 to Sundholm</Text>
          </Card>
        </ContextMenu>
      </Stack>
    </Opened>
  ),
};
