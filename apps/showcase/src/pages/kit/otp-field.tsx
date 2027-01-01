import { Field, OtpField, Stack } from '@helico-tech/ui';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const states = ['empty', 'half', 'complete', 'hover', 'focus', 'invalid', 'read-only', 'disabled'] as const;

export default function OtpFieldKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Code" description="We sent it to your phone.">
              <OtpField groups={[3, 3]} />
            </Field>
            <Field label="Code of your booking" error="There is no booking with this code.">
              <OtpField kind="letters" length={5} defaultValue="AB12C" />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['digits', 'letters']} columns={states}>
        {(kind, state) => (
          <OtpField
            aria-label={`${kind} ${state}`}
            kind={kind}
            length={4}
            defaultValue={
              state === 'empty' ? '' : (kind === 'digits' ? '1402' : 'K4T2').slice(0, state === 'half' ? 2 : 4)
            }
            data-look={lookOf(state)}
            invalid={state === 'invalid'}
            readOnly={state === 'read-only'}
            disabled={state === 'disabled'}
          />
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['together', 'in groups', 'dots']}>
        {(size, kind) => (
          <OtpField
            aria-label={`${size} ${kind}`}
            size={size}
            defaultValue="140214"
            groups={kind === 'in groups' ? [2, 2, 2] : undefined}
            mask={kind === 'dots'}
          />
        )}
      </Matrix>
      <Panel title="No room" note="The boxes give way.">
        <Specimen width={240}>
          <OtpField aria-label="Long code" length={8} groups={[4, 4]} defaultValue="14021402" />
        </Specimen>
      </Panel>
    </>
  );
}
