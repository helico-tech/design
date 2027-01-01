import { Field, SecretField, Stack } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const token = 'not-a-real-token-4f9a1c';
// Outside the components: another function is another secret, and the field would hide what it shows.
const getToken = (): string => token;
const neverComes = (): Promise<string> => new Promise(() => undefined);
const refuses = (): Promise<string> => Promise.reject(new Error('No answer'));
const states = ['rest', 'hover', 'focus', 'disabled'] as const;

function Renewing(): React.ReactElement {
  const [count, setCount] = React.useState(1);
  return (
    <Field label="Token for the timetable" description="Apps that read your timetable need it.">
      <SecretField
        value={`${token}-${count}`}
        onRotate={async () => {
          await new Promise((resolve) => {
            setTimeout(resolve, 1200);
          });
          setCount(count + 1);
        }}
      />
    </Field>
  );
}

export default function SecretFieldKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Renewing />
            <Field label="Key of the harbour office">
              <SecretField value={getToken} copyable={false} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <Specimen width={240}>
            <SecretField
              aria-label={`${appearance} ${state}`}
              appearance={appearance}
              value={token}
              data-look={lookOf(state)}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['one']}>
        {(size) => (
          <Specimen width={320}>
            <SecretField aria-label={`Token ${size}`} size={size} value={token} onRotate={() => undefined} />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="The buttons" rows={['one']} columns={['hover', 'active', 'focus']}>
        {(_, look) => (
          <ForceLook look={look} slot="icon-button">
            <Specimen width={240}>
              <SecretField aria-label={`Token ${look}`} value={token} />
            </Specimen>
          </ForceLook>
        )}
      </Matrix>
      <Panel title="After a press">
        <Scene id="secret-field/shown" height={240} />
        <Scene id="secret-field/waiting" height={240} />
        <Scene id="secret-field/failed" height={240} />
      </Panel>
    </>
  );
}

function Pressed({ value }: Pick<React.ComponentProps<typeof SecretField>, 'value'>): React.ReactElement {
  return (
    <PressOnce name="Show Token">
      <Specimen width={320}>
        <Field label="Token">
          <SecretField value={value} onRotate={() => undefined} />
        </Field>
      </Specimen>
    </PressOnce>
  );
}

export const scenes = {
  shown: () => <Pressed value={token} />,
  waiting: () => <Pressed value={neverComes} />,
  failed: () => <Pressed value={refuses} />,
};
