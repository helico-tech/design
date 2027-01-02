import { Autocomplete, type ChoiceOption, Field, Stack } from '@helico-tech/ui';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';
import { TypeOnce } from '../../kit/type';
import { useSpecimenWidth } from './specimen-width';

const streets: ChoiceOption[] = [
  { value: '1', label: 'Nordkai 12', description: 'Sundholm' },
  { value: '2', label: 'Nordkai 14', description: 'Sundholm' },
  { value: '3', label: 'Noorderhaven 3', description: 'Veldhaven' },
  { value: '4', label: 'Lotsenweg 8', description: 'Skarholm', disabled: true },
];
const states = ['rest', 'hover', 'focus', 'empty', 'invalid', 'read-only', 'disabled'] as const;

export default function AutocompleteKit(): React.ReactElement {
  const width = useSpecimenWidth(320);
  return (
    <>
      <Panel title="Real use">
        <Specimen width={width}>
          <Stack>
            <Field label="Street" description="One that is not in the list is fine too.">
              <Autocomplete items={streets} placeholder="Nordkai 12" />
            </Field>
            <Field label="Search">
              <Autocomplete type="search" mode="both" items={streets} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <Specimen width={160}>
            <Autocomplete
              aria-label={`${appearance} ${state}`}
              items={streets}
              appearance={appearance}
              placeholder="Street"
              defaultValue={state === 'empty' ? undefined : 'Nordkai 12'}
              data-look={lookOf(state)}
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['text', 'search']}>
        {(size, type) => (
          <Specimen width={240}>
            <Autocomplete
              aria-label={`${size} ${type}`}
              size={size}
              type={type}
              items={streets}
              defaultValue="Nordkai 12"
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Open" note="Without a suggestion there is no list: the words are fine as they are.">
        <Scene id="autocomplete/open" height={320} />
        <Scene id="autocomplete/searched" height={320} />
        <Scene id="autocomplete/loading" height={240} />
      </Panel>
    </>
  );
}

function Open(props: React.ComponentProps<typeof Autocomplete>): React.ReactElement {
  const width = useSpecimenWidth(320);
  return (
    <Specimen width={width}>
      <Autocomplete aria-label="Street" defaultOpen items={streets} {...props} />
    </Specimen>
  );
}

export const scenes = {
  open: () => <Open />,
  searched: () => (
    <TypeOnce text="nord">
      <Open />
    </TypeOnce>
  ),
  loading: () => <Open loadItems={() => new Promise(() => undefined)} defaultValue="Nor" />,
};
