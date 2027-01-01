import { type ChoiceOption, Field, Stack, TagInput } from '@helico-tech/ui';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { KeysOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const labels: ChoiceOption[] = [
  { value: 'urgent', label: 'urgent' },
  { value: 'customs', label: 'customs' },
  { value: 'reefer', label: 'reefer', description: 'Cargo that stays cold' },
  { value: 'weather', label: 'weather' },
];
const mail = (tag: string): string | null => (/^\S+@\S+\.\S+$/.test(tag) ? null : 'not an address');
const states = ['rest', 'hover', 'focus', 'empty', 'invalid', 'read-only', 'disabled'] as const;

export default function TagInputKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Report goes to" description="Addresses with a comma between them, or a pasted list.">
              <TagInput
                validate={mail}
                defaultValue={['mette@sundholm.example', 'havnekontor', 'jonas@veldhaven.example']}
              />
            </Field>
            <Field label="Labels">
              <TagInput items={labels} maxTags={5} placeholder="Add a label" defaultValue={['urgent']} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <Specimen width={160}>
            <TagInput
              aria-label={`${appearance} ${state}`}
              appearance={appearance}
              placeholder="Labels"
              defaultValue={state === 'empty' ? undefined : ['urgent', 'customs']}
              data-look={lookOf(state)}
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['tags', 'wrong', 'empty']}>
        {(size, kind) => (
          <Specimen width={240}>
            <TagInput
              aria-label={`${size} ${kind}`}
              size={size}
              placeholder="Add a label"
              validate={kind === 'wrong' ? mail : undefined}
              defaultValue={kind === 'empty' ? undefined : ['urgent', 'customs', 'reefer', 'weather']}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel
        title="On the way"
        note="The first Backspace marks the last tag, the second one takes it away. A text that is there already does not come twice."
      >
        <Scene id="tag-input/open" height={320} />
        <Scene id="tag-input/marked" height={240} />
        <Scene id="tag-input/refused" height={240} />
      </Panel>
    </>
  );
}

function Labels(props: React.ComponentProps<typeof TagInput>): React.ReactElement {
  return (
    <Specimen width={320}>
      <TagInput aria-label="Labels" defaultValue={['urgent', 'customs']} {...props} />
    </Specimen>
  );
}

export const scenes = {
  open: () => <Labels items={labels} defaultOpen />,
  marked: () => (
    <KeysOnce slot="combobox-input" keys="Backspace">
      <Labels />
    </KeysOnce>
  ),
  refused: () => (
    <Labels
      maxTags={2}
      defaultValue={['urgent', 'urgently']}
      validate={(tag) => (tag === 'urgently' ? 'no such label' : null)}
    />
  ),
};
