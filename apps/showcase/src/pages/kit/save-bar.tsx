import { Field, SaveBar, Stack, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, Panel, Specimen } from '../../kit/matrix';
import { useSpecimenWidth } from './specimen-width';

function Booking(): React.ReactElement {
  const [name, setName] = React.useState('');
  return (
    <SaveBar
      dirty={name !== ''}
      count={1}
      onReset={() => setName('')}
      onSave={() => (name.length > 2 ? setName('') : false)}
    >
      <Field label="Name">
        <TextField value={name} onValueChange={setName} />
      </Field>
    </SaveBar>
  );
}

function Refused(): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('[data-slot="save-bar-actions"] button')?.click();
  }, []);
  return (
    <SaveBar
      ref={ref}
      placement="top"
      dirty
      onSave={() => {
        throw new Error('The crossing has already left.');
      }}
    />
  );
}

export default function SaveBarKit(): React.ReactElement {
  const width = useSpecimenWidth(320);
  return (
    <Panel title="Keep or discard changes">
      <Stack>
        <Specimen width={width}>
          <Booking />
        </Specimen>
        <SaveBar dirty count={2} saving onSave={() => undefined} onReset={() => undefined} />
        <ForceLook slot="save-bar" look="complete">
          <SaveBar dirty={false} onSave={() => undefined}>
            <div data-slot="save-bar-actions">
              <span data-slot="save-bar-message">Saved</span>
            </div>
          </SaveBar>
        </ForceLook>
        <Refused />
      </Stack>
    </Panel>
  );
}
