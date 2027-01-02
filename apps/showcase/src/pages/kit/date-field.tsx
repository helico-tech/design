import { Field, Stack } from '@helico-tech/ui';
import { DateField } from '@helico-tech/ui/date';
import { ForceLook, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const now = '2026-03-29T09:41';
const states = ['empty', 'filled', 'hover', 'focus', 'wrong', 'invalid', 'read-only', 'disabled'] as const;

export default function DateFieldKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Date of birth" description="As in your passport.">
              <DateField now={now} max="2026-03-29" />
            </Field>
            <Field label="First crossing">
              <DateField now={now} granularity="minute" min="2026-03-29" defaultValue="2026-03-28T07:30" />
            </Field>
            <Field label="End of the season" error="The harbour is closed from November.">
              <DateField now={now} defaultValue="2026-11-14" />
            </Field>
            <Field label="Watch" description="The second 2:30 of the night that the clocks go back.">
              <DateField
                now={now}
                granularity="minute"
                timeZone="Europe/Amsterdam"
                defaultValue="2026-10-25T02:30+01:00"
              />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix
        title="States"
        note="Wrong is a limit that the field knows itself."
        rows={['form', 'cell', 'chip', 'plain']}
        columns={states}
      >
        {(appearance, state) => (
          <ForceLook look={state} slot="date-field-part" only={1}>
            <DateField
              aria-label={`${appearance} ${state}`}
              appearance={appearance}
              now={now}
              defaultValue={state === 'empty' ? null : '2026-03-29'}
              max={state === 'wrong' ? '2026-03-01' : undefined}
              data-look={lookOf(state)}
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </ForceLook>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['day', 'minute', 'month', 'quarter', 'year']}>
        {(size, granularity) => (
          <DateField
            aria-label={`${size} ${granularity}`}
            size={size}
            granularity={granularity}
            now={now}
            defaultValue={
              {
                day: '2026-03-29',
                minute: '2026-03-29T09:41',
                month: '2026-03',
                quarter: '2026-Q1',
                year: '2026',
              }[granularity]
            }
          />
        )}
      </Matrix>
      <Panel title="No room" note="The parts scroll, and the one with the focus comes in view.">
        <Specimen width={160}>
          <DateField aria-label="Narrow" granularity="minute" now={now} defaultValue="2026-03-29T09:41" />
        </Specimen>
      </Panel>
    </>
  );
}
