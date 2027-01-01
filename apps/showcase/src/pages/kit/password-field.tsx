import { Field, PasswordField, type PasswordRule, Stack } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, looks, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const rulesOf = (password: string): PasswordRule[] => [
  { label: 'At least 12 characters', met: password.length >= 12 },
  { label: 'A digit or another sign', met: /[^a-z]/i.test(password) },
  { label: 'Not the name of your ship', met: !password.toLowerCase().includes('meridiaan') },
];
const strengths = [
  { value: 1, label: 'Easy to guess', tone: 'danger' },
  { value: 2, label: 'Could be longer', tone: 'warning' },
  { value: 4, label: 'Hard to guess', tone: 'neutral' },
] as const;

function NewPassword(): React.ReactElement {
  const [password, setPassword] = React.useState('meridiaan 42');
  const strength = strengths[password.length < 8 ? 0 : password.length < 16 ? 1 : 2];
  return (
    <Field label="New password">
      <PasswordField
        value={password}
        onValueChange={(next) => setPassword(next)}
        rules={rulesOf(password)}
        strength={password === '' ? undefined : strength}
      />
    </Field>
  );
}

/** As if somebody types with Caps Lock on. */
function CapsLock({ children }: { children: React.ReactNode }): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const input = ref.current?.querySelector('input');
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'A', bubbles: true, modifierCapsLock: true }));
  }, []);
  return <div ref={ref}>{children}</div>;
}

const states = ['empty', 'filled', 'focus', 'invalid', 'read-only', 'disabled'] as const;

export default function PasswordFieldKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Password">
              <PasswordField defaultValue="not a real one" />
            </Field>
            <NewPassword />
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <Specimen width={200}>
            <PasswordField
              aria-label={`${appearance} ${state}`}
              appearance={appearance}
              placeholder="Password"
              defaultValue={state === 'empty' ? undefined : 'not a real one'}
              data-look={lookOf(state)}
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['one']}>
        {(size) => (
          <Specimen width={240}>
            <PasswordField aria-label={`Password ${size}`} size={size} defaultValue="not a real one" />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="The button" rows={['show']} columns={looks}>
        {(_, look) => (
          <ForceLook look={look} slot="password-field-toggle">
            <Specimen width={200}>
              <PasswordField aria-label={`Button ${look}`} defaultValue="not a real one" />
            </Specimen>
          </ForceLook>
        )}
      </Matrix>
      <Matrix title="Strength" rows={['easy', 'middle', 'hard']} columns={['one']}>
        {(strength) => (
          <Specimen width={320}>
            <PasswordField
              aria-label={`Password, ${strength}`}
              defaultValue="not a real one"
              strength={strengths[strength === 'easy' ? 0 : strength === 'middle' ? 1 : 2]}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="With Caps Lock on">
        <Scene id="password-field/caps-lock" height={240} />
      </Panel>
    </>
  );
}

export const scenes = {
  'caps-lock': () => (
    <CapsLock>
      <Specimen width={320}>
        <Field label="Password">
          <PasswordField defaultValue="NOT A REAL ONE" />
        </Field>
      </Specimen>
    </CapsLock>
  ),
};
