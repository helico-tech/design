import { Field, Stack } from '@helico-tech/ui';
import { TimeField } from '@helico-tech/ui/date';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const now = '2026-03-29T09:41';
const states = ['empty', 'filled', 'hover', 'focus', 'wrong', 'invalid', 'read-only', 'disabled'] as const;

export default function TimeFieldKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Departure" description="The first crossing is at 6:00.">
              <TimeField now={now} options min="06:00" max="22:00" defaultValue="09:30" />
            </Field>
            <Field label="Night of the change" description="On 29 March the clocks go forward.">
              <TimeField now={now} date="2026-03-29" timeZone="Europe/Amsterdam" defaultValue="02:30" />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Open">
        <Scene id="time-field/open" height={320} />
      </Panel>
      <Matrix title="States" rows={['typed', 'with a list']} columns={states}>
        {(kind, state) => (
          <TimeField
            aria-label={`${kind} ${state}`}
            options={kind === 'with a list'}
            now={now}
            defaultValue={state === 'empty' ? null : '09:41'}
            max={state === 'wrong' ? '09:00' : undefined}
            data-look={lookOf(state)}
            invalid={state === 'invalid'}
            readOnly={state === 'read-only'}
            disabled={state === 'disabled'}
          />
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['form', 'cell', 'chip', 'plain']}>
        {(size, appearance) => (
          <TimeField
            aria-label={`${size} ${appearance}`}
            size={size}
            appearance={appearance}
            options
            now={now}
            defaultValue="09:41"
          />
        )}
      </Matrix>
    </>
  );
}

export const scenes = {
  open: () => (
    <PressOnce name="Choose a time">
      <Field label="Departure">
        <TimeField now={now} options step={60} defaultValue="09:00" />
      </Field>
    </PressOnce>
  ),
};
