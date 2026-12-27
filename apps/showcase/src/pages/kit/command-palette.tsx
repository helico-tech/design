import { Button, type CommandEntry, CommandPalette, Kbd, Stack, Text } from '@helico-tech/ui';
import { Anchor, Printer, Ship } from 'lucide-react';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { TypeOnce } from '../../kit/type';
import { Scene } from '../../kit/scene';

const nothing = (): void => undefined;
const commands: CommandEntry[] = [
  {
    label: 'This crossing',
    options: [
      { id: 'print', label: 'Print the manifest', icon: <Printer />, keys: 'Mod+P', onSelect: nothing },
      {
        id: 'move',
        label: 'Move to another berth',
        icon: <Anchor />,
        commands: ['Berth 1', 'Berth 2', 'Berth 3'].map((label) => ({ id: label, label, onSelect: nothing })),
      },
      { id: 'cancel', label: 'Cancel the crossing', disabled: true, description: 'It has left' },
    ],
  },
  {
    label: 'Go to',
    options: [
      { id: 'ships', label: 'Ships', icon: <Ship />, keywords: ['fleet', 'vessels'], onSelect: nothing },
      { id: 'settings', label: 'Settings', keys: 'Mod+,', onSelect: nothing },
    ],
  },
];
const slow: CommandEntry[] = [{ id: 'find', label: 'Find a ship', loadCommands: () => new Promise(() => undefined) }];
const keys = (
  <Text tone="secondary">
    <Kbd size="sm" keys="Enter" /> to run, <Kbd size="sm" keys="Escape" /> to close
  </Text>
);

function Palette(): React.ReactElement {
  const [open, setOpen] = React.useState(false);
  const [recent, setRecent] = React.useState<readonly string[]>([]);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Search</Button>
      <CommandPalette
        commands={commands}
        open={open}
        onOpenChange={setOpen}
        recent={recent}
        onRun={({ id }) => setRecent((before) => [id, ...before.filter((one) => one !== id)].slice(0, 3))}
        footer={keys}
      />
    </>
  );
}

export default function CommandPaletteKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Mod and K open it from everywhere on this page.">
        <Palette />
      </Panel>
      <Panel title="Open">
        <Scene id="command-palette/open" height={480} />
        <Scene id="command-palette/searched" height={320} />
        <Scene id="command-palette/nothing" height={240} />
        <Scene id="command-palette/nested" height={320} />
        <Scene id="command-palette/loading" height={320} />
        <Scene id="command-palette/open" height={640} width={390} />
      </Panel>
    </>
  );
}

export const scenes = {
  open: () => (
    <Stack>
      <Text>The page behind it.</Text>
      <CommandPalette defaultOpen commands={commands} recent={['settings']} footer={keys} />
    </Stack>
  ),
  searched: () => (
    <TypeOnce text="ma">
      <CommandPalette defaultOpen commands={commands} />
    </TypeOnce>
  ),
  nothing: () => (
    <TypeOnce text="submarine">
      <CommandPalette defaultOpen commands={commands} />
    </TypeOnce>
  ),
  nested: () => (
    <PressOnce name="Move to another berth">
      <CommandPalette defaultOpen commands={commands} />
    </PressOnce>
  ),
  loading: () => (
    <PressOnce name="Find a ship">
      <CommandPalette defaultOpen commands={slow} />
    </PressOnce>
  ),
};
