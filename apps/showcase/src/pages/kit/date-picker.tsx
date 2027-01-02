import { Field, Stack } from '@helico-tech/ui';
import { DatePicker } from '@helico-tech/ui/date';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const now = '2026-03-29T09:41';
const states = ['empty', 'filled', 'hover', 'focus', 'wrong', 'invalid', 'read-only', 'disabled'] as const;
const presets = [
  { label: 'Today', value: (time: string) => time.slice(0, 10) },
  { label: 'First of April', value: '2026-04-01' },
  { label: 'Start of the season', value: '2026-05-01' },
];

export default function DatePickerKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Departure" description="From 30 March.">
              <DatePicker now={now} min="2026-03-30" presets={presets} />
            </Field>
            <Field label="Call the harbour">
              <DatePicker now={now} granularity="minute" defaultValue="2026-03-30T10:15" />
            </Field>
            <Field label="Report of">
              <DatePicker now={now} granularity="quarter" defaultValue="2026-Q1" />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Open">
        <Scene id="date-picker/day" height={480} />
        <Scene id="date-picker/presets" height={480} />
        <Scene id="date-picker/time" height={480} />
        <Scene id="date-picker/phone" height={720} width={390} />
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <DatePicker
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
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['day', 'minute']}>
        {(size, granularity) => (
          <DatePicker
            aria-label={`${size} ${granularity}`}
            size={size}
            granularity={granularity}
            now={now}
            defaultValue={granularity === 'day' ? '2026-03-29' : '2026-03-29T09:41'}
          />
        )}
      </Matrix>
    </>
  );
}

export const scenes = {
  day: () => (
    <Field label="Departure">
      <DatePicker defaultOpen now={now} defaultValue="2026-03-17" />
    </Field>
  ),
  presets: () => (
    <Field label="Departure">
      <DatePicker defaultOpen now={now} defaultValue="2026-03-29" presets={presets} />
    </Field>
  ),
  time: () => (
    <Field label="Call the harbour">
      <DatePicker defaultOpen now={now} granularity="minute" defaultValue="2026-03-30T10:15" />
    </Field>
  ),
  phone: () => (
    <Field label="Departure">
      <DatePicker defaultOpen now={now} defaultValue="2026-03-29" presets={presets} />
    </Field>
  ),
};
