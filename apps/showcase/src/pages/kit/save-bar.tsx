import { Field, SaveBar, Stack, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, Panel, Specimen } from '../../kit/matrix';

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
  return (
    <Panel title="Keep or discard changes">
      <Stack>
        <Specimen width={320}>
          <Booking />
        </Specimen>
        <SaveBar dirty count={2} saving onSave={() => undefined} onReset={() => undefined} />
        <ForceLook slot="save-bar" look="complete">
          <SaveBar dirty onSave={() => undefined} />
        </ForceLook>
        <Refused />
      </Stack>
    </Panel>
  );
}
