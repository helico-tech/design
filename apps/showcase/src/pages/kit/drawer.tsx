import { Button, Drawer, DrawerClose, Field, Stack, Text, TextField } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

function Ship(props: Partial<React.ComponentProps<typeof Drawer>>): React.ReactElement {
  return (
    <Drawer
      trigger={<Button>Meridiaan</Button>}
      title="Meridiaan"
      description="Built in 2014, home port Veldhaven"
      footer={
        <>
          <DrawerClose>Cancel</DrawerClose>
          <DrawerClose variant="primary">Save</DrawerClose>
        </>
      }
      {...props}
    >
      <Stack>
        <Field label="Captain">
          <TextField defaultValue="Ines Achterberg" />
        </Field>
        <Field label="Draught">
          <TextField defaultValue="5.4" suffix="m" />
        </Field>
        {Array.from({ length: 12 }, (_, index) => (
          <Text key={index}>Checked in dock number {index + 1}, nothing found.</Text>
        ))}
      </Stack>
    </Drawer>
  );
}

export default function DrawerKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Ship />
      </Panel>
      <Panel title="Open">
        <Scene id="drawer/end" height={480} />
        <Scene id="drawer/start" height={480} />
        <Scene id="drawer/large" height={480} />
        <Scene id="drawer/bottom" height={480} />
        <Scene id="drawer/end" height={640} width={390} />
        <Scene id="drawer/fixed" height={480} width={390} />
      </Panel>
    </>
  );
}

export const scenes = {
  end: () => <Ship defaultOpen />,
  start: () => <Ship defaultOpen side="start" size="sm" />,
  large: () => <Ship defaultOpen size="lg" />,
  /** Nobody loses what they typed by a press beside it, so it has no bar to pull. */
  fixed: () => (
    <Drawer
      defaultOpen
      dismissible={false}
      title="Überfahrtsgenehmigung"
      description="Gilt für alle Fahrten nach Sundholm."
      footer={
        <>
          <DrawerClose>Verwerfen</DrawerClose>
          <DrawerClose variant="primary">Genehmigung beantragen</DrawerClose>
        </>
      }
    >
      <Field label="Kapitän">
        <TextField defaultValue="Ines Achterberg" />
      </Field>
    </Drawer>
  ),
  bottom: () => <Ship defaultOpen side="bottom" footer={undefined} />,
};
