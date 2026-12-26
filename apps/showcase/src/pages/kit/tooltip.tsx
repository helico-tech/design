import { Button, Stack, Text, Tooltip } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

export default function TooltipKit(): React.ReactElement {
  return (
    <>
      <Panel title="On hover and focus">
        <Stack direction="row">
          <Tooltip content="Leaves at 23:10">
            <Button>Night boat</Button>
          </Tooltip>
          <Tooltip content="Only the harbour office can cancel a crossing">
            <Button disabled>Cancel crossing</Button>
          </Tooltip>
        </Stack>
      </Panel>
      <Panel title="Open">
        <Scene id="tooltip/sides" height={480} />
      </Panel>
    </>
  );
}

export const scenes = {
  sides: () => (
    <Specimen width={480}>
      {/* The lines of text make room, or a tooltip has to go to the other side. */}
      <Stack gap="2xl" align="center">
        <Text tone="secondary">On each side</Text>
        <Tooltip content="Above" side="top" open>
          <Button>top</Button>
        </Tooltip>
        <Stack direction="row" gap="2xl">
          <Tooltip content="Before" side="inline-start" open>
            <Button>inline-start</Button>
          </Tooltip>
          <Tooltip content="After" side="inline-end" open>
            <Button>inline-end</Button>
          </Tooltip>
        </Stack>
        <Tooltip content="Save the timetable" shortcut="⌘S" side="bottom" open>
          <Button>bottom, with keys</Button>
        </Tooltip>
        <Text tone="secondary">A long one</Text>
        <Tooltip
          content="Passengers with a car check in forty minutes ahead, everybody else can walk on until ten minutes before departure."
          side="bottom"
          open
        >
          <Button>long text</Button>
        </Tooltip>
      </Stack>
    </Specimen>
  ),
};
