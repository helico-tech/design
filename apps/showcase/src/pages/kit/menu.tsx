import { Button, Menu, MenuCheckboxItem, MenuGroup, MenuItem, MenuSeparator, Stack } from '@helico-tech/ui';
import { CalendarX2, Copy, Printer } from 'lucide-react';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

function Actions(): React.ReactElement {
  const [watched, setWatched] = React.useState(true);
  const [quiet, setQuiet] = React.useState(false);
  return (
    <Menu trigger={<Button>Actions</Button>}>
      <MenuItem icon={<Printer />} shortcut="⌘P">
        Print the manifest
      </MenuItem>
      <MenuItem icon={<Copy />} shortcut="⌘D">
        Copy to tomorrow
      </MenuItem>
      <MenuItem disabled>Assign a berth</MenuItem>
      <MenuSeparator />
      <MenuGroup label="Messages">
        <MenuCheckboxItem checked={watched} onCheckedChange={setWatched}>
          Tell me about delays
        </MenuCheckboxItem>
        <MenuCheckboxItem checked={quiet} onCheckedChange={setQuiet}>
          Not at night
        </MenuCheckboxItem>
      </MenuGroup>
      <MenuSeparator />
      <MenuItem icon={<CalendarX2 />} tone="danger">
        Cancel crossing
      </MenuItem>
    </Menu>
  );
}

const berths = Array.from({ length: 30 }, (_, index) => `Berth ${index + 1}`);

export default function MenuKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Type a letter to go to an action.">
        <Actions />
      </Panel>
      <Panel title="Open">
        <Scene id="menu/actions" height={320} />
        <Scene id="menu/danger" height={240} />
        <Scene id="menu/long" height={240} />
      </Panel>
    </>
  );
}

export const scenes = {
  actions: () => (
    <PressOnce name="Actions">
      <Actions />
    </PressOnce>
  ),
  danger: () => (
    <PressOnce name="Remove">
      <Stack align="center">
        <Menu align="center" trigger={<Button>Remove</Button>}>
          <MenuItem tone="danger">Remove the ship</MenuItem>
          <MenuItem tone="danger">Fahrplanabweichungsbenachrichtigungen</MenuItem>
          <MenuItem tone="danger" disabled>
            Remove the harbour
          </MenuItem>
        </Menu>
      </Stack>
    </PressOnce>
  ),
  long: () => (
    <Menu defaultOpen trigger={<Button>Move to</Button>}>
      {berths.map((berth) => (
        <MenuItem key={berth}>{berth}</MenuItem>
      ))}
    </Menu>
  ),
};
