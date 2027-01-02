import { Field, Stack } from '@helico-tech/ui';
import { DateRangePicker } from '@helico-tech/ui/date';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const now = '2026-03-29T09:41';
const stay = { from: '2026-03-29', to: '2026-04-05' };
const states = ['empty', 'filled', 'hover', 'focus', 'wrong', 'invalid', 'read-only', 'disabled'] as const;
const presets = [
  { label: 'This week', value: { from: '2026-03-23', to: '2026-03-29' } },
  { label: 'Easter', value: { from: '2026-04-03', to: '2026-04-06' } },
  { label: 'This month', value: { from: '2026-03-01', to: '2026-03-31' } },
];

export default function DateRangePickerKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Stay on the island" description="The first and the last night.">
              <DateRangePicker now={now} presets={presets} defaultValue={stay} />
            </Field>
            <Field label="In dock">
              <DateRangePicker now={now} defaultValue={{ from: '2026-04-05', to: '2026-04-01' }} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Open">
        <Scene id="date-range-picker/two" height={480} />
        <Scene id="date-range-picker/one" height={480} />
        <Scene id="date-range-picker/phone" height={720} width={390} />
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <DateRangePicker
            aria-label={`${appearance} ${state}`}
            appearance={appearance}
            now={now}
            defaultValue={state === 'empty' ? null : stay}
            max={state === 'wrong' ? '2026-03-01' : undefined}
            data-look={lookOf(state)}
            invalid={state === 'invalid'}
            readOnly={state === 'read-only'}
            disabled={state === 'disabled'}
          />
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['range']}>
        {(size) => <DateRangePicker aria-label={size} size={size} now={now} defaultValue={stay} />}
      </Matrix>
    </>
  );
}

export const scenes = {
  two: () => (
    <Field label="Stay">
      <DateRangePicker defaultOpen now={now} defaultValue={stay} presets={presets} />
    </Field>
  ),
  one: () => (
    <Field label="Stay">
      <DateRangePicker defaultOpen months={1} now={now} defaultValue={stay} />
    </Field>
  ),
  phone: () => (
    <Field label="Stay">
      <DateRangePicker defaultOpen now={now} defaultValue={stay} presets={presets} />
    </Field>
  ),
};
