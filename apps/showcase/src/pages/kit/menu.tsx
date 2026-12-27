import {
  Button,
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  Stack,
} from '@helico-tech/ui';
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
      <MenuItem icon={<Printer />} shortcut="Mod+P">
        Print the manifest
      </MenuItem>
      <MenuItem icon={<Copy />} shortcut="Mod+D">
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
        <Arrange />
      </Panel>
      <Panel title="Open">
        <Scene id="menu/actions" height={320} />
        <Scene id="menu/more" height={320} />
        <Scene id="menu/danger" height={240} />
        <Scene id="menu/long" height={240} />
      </Panel>
    </>
  );
}

function Arrange({ open }: { open?: boolean }): React.ReactElement {
  const [order, setOrder] = React.useState('time');
  return (
    <Menu trigger={<Button>Arrange</Button>}>
      <MenuRadioGroup label="Order" value={order} onValueChange={setOrder}>
        <MenuRadioItem value="time">Time</MenuRadioItem>
        <MenuRadioItem value="port">Port</MenuRadioItem>
      </MenuRadioGroup>
      <MenuSeparator />
      <MenuSub label="Move to" icon={<Copy />} defaultOpen={open}>
        <MenuItem>Berth 1</MenuItem>
        <MenuItem>Berth 2</MenuItem>
      </MenuSub>
      <MenuLinkItem href="#berths">All berths</MenuLinkItem>
    </Menu>
  );
}

export const scenes = {
  more: () => (
    <PressOnce name="Arrange">
      <Arrange open />
    </PressOnce>
  ),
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
