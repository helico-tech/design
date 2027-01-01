import {
  Button,
  Field,
  IconButton,
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  NumberField,
  Select,
  Stack,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import { Mail, Paperclip, Send } from 'lucide-react';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { useSpecimenWidth } from './specimen-width';

const periods = [
  { value: 'month', label: 'per month' },
  { value: 'year', label: 'per year' },
];
const states = ['rest', 'hover', 'focus', 'empty', 'invalid', 'read-only', 'disabled'] as const;
const kinds = ['words', 'icon', 'button', 'choice'] as const;

interface ExampleProps {
  label: string;
  kind: (typeof kinds)[number];
  state?: string;
  group?: Omit<React.ComponentProps<typeof InputGroup>, 'children'>;
}

function Example({ label, kind, state = 'rest', group }: ExampleProps): React.ReactElement {
  return (
    <InputGroup {...group} data-look={lookOf(state)} disabled={state === 'disabled'}>
      {kind === 'words' ? <InputGroupText>https://</InputGroupText> : null}
      {kind === 'icon' ? (
        <InputGroupAddon>
          <Mail />
        </InputGroupAddon>
      ) : null}
      <TextField
        aria-label={label}
        placeholder="sundholm"
        defaultValue={state === 'empty' ? undefined : 'sundholm'}
        invalid={state === 'invalid'}
        readOnly={state === 'read-only'}
      />
      {kind === 'words' ? <InputGroupText>.example</InputGroupText> : null}
      {kind === 'button' ? (
        <InputGroupAddon>
          <Button variant="ghost">Invite</Button>
        </InputGroupAddon>
      ) : null}
      {kind === 'choice' ? (
        <InputGroupAddon>
          <Select aria-label={`${label}, period`} items={periods} defaultValue="month" />
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}

export default function InputGroupKit(): React.ReactElement {
  const width = useSpecimenWidth(320);
  return (
    <>
      <Panel title="Real use">
        <Specimen width={width}>
          <Stack>
            <Field label="Address of the site" description="People find your timetable here.">
              <InputGroup>
                <InputGroupText>https://</InputGroupText>
                <TextField defaultValue="sundholm" />
                <InputGroupText>.example</InputGroupText>
              </InputGroup>
            </Field>
            <Field label="Price of a berth">
              <InputGroup>
                <InputGroupText>€</InputGroupText>
                <NumberField defaultValue={1240} />
                <InputGroupAddon>
                  <Select aria-label="Period" items={periods} defaultValue="month" />
                </InputGroupAddon>
              </InputGroup>
            </Field>
            <Field label="Message to the crew">
              <InputGroup>
                <TextArea defaultValue="The 09:40 to Sundholm leaves from berth 4." />
                <InputGroupAddon placement="block">
                  <IconButton label="Add a file" icon={<Paperclip />} />
                  <InputGroupText>Goes to 7 people</InputGroupText>
                  <Button variant="primary" icon={<Send />}>
                    Send
                  </Button>
                </InputGroupAddon>
              </InputGroup>
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={kinds} columns={states}>
        {(kind, state) => (
          <Specimen width={240}>
            <Example label={`${kind} ${state}`} kind={kind} state={state} />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Appearance" rows={['form', 'cell', 'chip', 'plain']} columns={kinds}>
        {(appearance, kind) => (
          <Specimen width={240}>
            <Example label={`${appearance} ${kind}`} kind={kind} group={{ appearance }} />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={kinds}>
        {(size, kind) => (
          <Specimen width={240}>
            <Example label={`${size} ${kind}`} kind={kind} group={{ size }} />
          </Specimen>
        )}
      </Matrix>
      <Panel title="A line of its own" note="Above or below the input, in the order in which people read.">
        <Specimen width={width}>
          <InputGroup>
            <InputGroupAddon placement="block">
              <InputGroupText>Only for the harbour office</InputGroupText>
            </InputGroupAddon>
            <TextField aria-label="Note" defaultValue="Ramp 2 is slippery" />
          </InputGroup>
          <InputGroup disabled>
            <TextField aria-label="Note of yesterday" defaultValue="Ramp 2 is slippery" />
            <InputGroupAddon placement="block">
              <Button variant="ghost">Change</Button>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
      </Panel>
      <Panel title="No room" note="The words beside the input give way first.">
        <Specimen width={160}>
          <InputGroup>
            <InputGroupText>Donaudampfschifffahrt</InputGroupText>
            <TextField aria-label="Company" defaultValue="Nordkai" />
          </InputGroup>
        </Specimen>
      </Panel>
    </>
  );
}
