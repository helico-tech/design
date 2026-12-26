import { Button, Dialog, DialogClose, Field, Select, Stack, Text, TextField } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

function Example({ size, open = false }: { size: 'lg' | 'md' | 'sm'; open?: boolean }): React.ReactElement {
  return (
    <Dialog
      title="Add crossing"
      description="It appears in the timetable at once."
      size={size}
      defaultOpen={open}
      trigger={<Button>Size {size}</Button>}
      footer={
        <>
          <DialogClose>Cancel</DialogClose>
          <DialogClose variant="primary">Add crossing</DialogClose>
        </>
      }
    >
      <Stack>
        <Field label="Ship">
          <TextField defaultValue="Meridiaan" />
        </Field>
        <Field label="Destination">
          <Select items={ports} defaultValue="sundholm" />
        </Field>
      </Stack>
    </Dialog>
  );
}

export default function DialogKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Stack direction="row">
          <Example size="sm" />
          <Example size="md" />
          <Example size="lg" />
        </Stack>
      </Panel>
      <Panel title="Open">
        <Scene id="dialog/sm" height={480} />
        <Scene id="dialog/md" height={480} />
        <Scene id="dialog/lg" height={480} />
        <Scene id="dialog/long" height={480} />
        <Scene id="dialog/md" height={480} width={390} />
      </Panel>
    </>
  );
}

const paragraphs = Array.from({ length: 12 }, (_, index) => index + 1);

export const scenes = {
  sm: () => <Example size="sm" open />,
  md: () => <Example size="md" open />,
  lg: () => <Example size="lg" open />,
  long: () => (
    <Dialog
      title="Conditions of carriage"
      defaultOpen
      trigger={<Button>Conditions</Button>}
      footer={<DialogClose variant="primary">Accept</DialogClose>}
    >
      <Stack>
        {paragraphs.map((number) => (
          <Text key={number}>
            {number}. Passengers with a car check in forty minutes ahead; everybody else can walk on until ten minutes
            before departure.
          </Text>
        ))}
      </Stack>
    </Dialog>
  ),
};
