import {
  Autocomplete,
  ErrorSummary,
  Field,
  InlineEdit,
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  OtpField,
  PasswordField,
  SecretField,
  Select,
  TagInput,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import { CollectionGrid, Listbox } from '@helico-tech/ui/list';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm', description: 'Closed on Monday' },
];
const berths = Array.from({ length: 200 }, (_, index) => ({ value: `b${index}`, label: `Berth ${index + 1}` }));

/** Fields that do more than take a text. For the tests that look at all. */
export const fields = (
  <>
    <ErrorSummary errors={[{ field: 'rate', label: 'Rate', message: 'Too low' }, { message: 'Closed on Monday' }]} />
    <Field label="Rate" name="rate">
      <InputGroup>
        <InputGroupAddon>
          <Select aria-label="Currency" items={[{ value: 'eur', label: 'EUR' }]} defaultValue="eur" />
        </InputGroupAddon>
        <TextField defaultValue="12" />
        <InputGroupText>per hour</InputGroupText>
      </InputGroup>
    </Field>
    <InputGroup>
      <TextArea aria-label="Message" defaultValue={'1\n2\n3\n4\n5'} minRows={2} />
      <InputGroupAddon placement="block">Seen by all</InputGroupAddon>
    </InputGroup>
    <PasswordField
      aria-label="Password"
      strength={{ value: 2, label: 'Fair' }}
      rules={[
        { label: '12 characters', met: true },
        { label: 'A number', met: false },
      ]}
    />
    <SecretField aria-label="Key" value="sk-1234" />
    <OtpField aria-label="Code" groups={[3, 3]} />
    <Autocomplete aria-label="Street" items={ports} defaultValue="Nordkai" />
    <TagInput
      aria-label="Tags"
      defaultValue={['one', 'two', 'wrong']}
      validate={(tag) => (tag === 'wrong' ? 'no tag' : null)}
    />
    <Listbox
      aria-label="Port"
      items={[
        { label: 'North', options: ports.slice(0, 1) },
        { label: 'South', options: ports.slice(1) },
      ]}
      defaultValue="sundholm"
      searchable
      footer="Two ports"
    />
    <Listbox aria-label="Berth" multiple items={berths} defaultValue={['b2']} />
    <CollectionGrid
      label="Berths as pictures"
      items={berths.slice(0, 9)}
      getKey={({ value }) => value}
      getName={({ label }) => label}
      renderItem={() => ({ media: '⚓', description: 'Free' })}
      groups={{ of: ({ value }) => (value < 'b4' ? 'North' : 'South') }}
      selectionMode="multiple"
      boxes
      itemSize={80}
      more="ready"
    />
    <InlineEdit label="Name" value="report.pdf" onCommit={() => undefined} />
    <InlineEdit label="Note" value={'One\nTwo'} multiline trigger="button" onCommit={() => undefined} />
  </>
);
