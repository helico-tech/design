import { InlineEdit, Stack } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { KeysOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';
import { TypeOnce } from '../../kit/type';
import { useSpecimenWidth } from './specimen-width';

type Props = Omit<React.ComponentProps<typeof InlineEdit>, 'onCommit' | 'value'> & { start: string };

function Edit({ start, ...props }: Props): React.ReactElement {
  const [value, setValue] = React.useState(start);
  return <InlineEdit {...props} value={value} onCommit={setValue} />;
}

const beforeDot = (name: string): readonly [number, number] => [0, Math.max(0, name.lastIndexOf('.'))];
const notEmpty = (name: string): string | null => (name.trim() === '' ? 'Give it a name.' : null);
/** It never comes back, so that the picture always shows it on its way. */
const never = (): Promise<void> => new Promise(() => undefined);

export default function InlineEditKit(): React.ReactElement {
  const width = useSpecimenWidth(320);
  return (
    <>
      <Panel title="Real use" note="Press the words, or go to them with Tab and press Enter or F2.">
        <Specimen width={width}>
          <Stack>
            <Edit
              label="Name of the file"
              start="Cargo Veldhaven week 12.pdf"
              selectRange={beforeDot}
              validate={notEmpty}
            />
            <Edit label="Name of the quay" start="Quay 9, south side" trigger="button" />
            <Edit
              label="Note"
              multiline
              start={'Crane 2 is out of use until Monday.\nAsk the harbour office before you move containers.'}
            />
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['press', 'keys', 'button']} columns={[...looks, 'empty', 'disabled']}>
        {(trigger, state) => (
          <Specimen width={160}>
            <ForceLook slot="inline-edit-value icon-button" look={state}>
              <Edit
                label={`${trigger} ${state}`}
                placeholder="No name yet"
                start={state === 'empty' ? '' : 'Nordkai 12'}
                trigger={trigger}
                disabled={state === 'disabled'}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['press', 'button']}>
        {(size, trigger) => (
          <Specimen width={200}>
            <Edit label={`${size} ${trigger}`} start="Nordkai 12" size={size} trigger={trigger} />
          </Specimen>
        )}
      </Matrix>
      <Panel title="On the way">
        <Scene id="inline-edit/editing" height={240} />
        <Scene id="inline-edit/saving" height={240} />
        <Scene id="inline-edit/refused" height={240} />
        <Scene id="inline-edit/multiline" height={240} />
      </Panel>
    </>
  );
}

/** Held open: with several frames in a page only one has the focus, and the others would close. */
function Editing(props: Partial<React.ComponentProps<typeof InlineEdit>>): React.ReactElement {
  const width = useSpecimenWidth(320);
  return (
    <Specimen width={width}>
      <InlineEdit label="Name of the quay" value="Nordkai 12" onCommit={never} editing {...props} />
    </Specimen>
  );
}

/** With another text, and then Enter. */
function Sent(props: Partial<React.ComponentProps<typeof InlineEdit>>): React.ReactElement {
  return (
    <KeysOnce slot="text-field-input" keys="Enter">
      <TypeOnce slot="text-field-input" text="Nordkai 14">
        <Editing {...props} />
      </TypeOnce>
    </KeysOnce>
  );
}

export const scenes = {
  editing: () => (
    <ForceLook slot="field-frame text-field-input" look="focus">
      <Editing />
    </ForceLook>
  ),
  saving: () => <Sent />,
  refused: () => <Sent onCommit={() => 'There is a Nordkai 14 already.'} />,
  multiline: () => <Editing multiline value={'Crane 2 is out of use until Monday.\nAsk the harbour office.'} />,
};
