import {
  Button,
  type ChoiceOption,
  Field,
  FormSection,
  SegmentedControl,
  Select,
  Stack,
  TextField,
} from '@helico-tech/ui';
import { CalendarDays, List, Map } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const periods: ChoiceOption[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
const views: ChoiceOption[] = [
  { value: 'list', label: 'List', icon: <List /> },
  { value: 'calendar', label: 'Calendar', icon: <CalendarDays /> },
  { value: 'map', label: 'Map', icon: <Map /> },
];
const sizes = ['sm', 'md', 'lg'] as const;

export default function SegmentedControlKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Sizes" rows={sizes} columns={['words', 'icons', 'both']}>
        {(size, content) => (
          <SegmentedControl
            aria-label={`View, ${size} ${content}`}
            items={content === 'words' ? periods : views}
            showLabels={content === 'both'}
            defaultValue={content === 'words' ? 'week' : 'calendar'}
            size={size}
          />
        )}
      </Matrix>
      <Matrix title="Pointer and keyboard" rows={['chosen', 'another one']} columns={looks}>
        {(option, look) => (
          <ForceLook look={look} slot="segment" only={option === 'chosen' ? 0 : 1}>
            <SegmentedControl aria-label={`Period, ${option} ${look}`} items={periods} />
          </ForceLook>
        )}
      </Matrix>
      <Matrix
        title="States"
        rows={['one disabled', 'chosen one disabled', 'disabled', 'read-only', 'invalid']}
        columns={['words', 'icons']}
      >
        {(state, content) => {
          const items = content === 'words' ? periods : views;
          const off = state === 'one disabled' ? 2 : state === 'chosen one disabled' ? 0 : -1;
          return (
            <SegmentedControl
              aria-label={`${content}, ${state}`}
              items={items.map((item, index) => ({ ...item, disabled: index === off }))}
              defaultValue={items[0]?.value}
              disabled={state === 'disabled'}
              readOnly={state === 'read-only'}
              invalid={state === 'invalid'}
            />
          );
        }}
      </Matrix>
      <Panel title="As wide as its place" note="All segments get the same width. A long name is cut.">
        <Specimen width={320}>
          <SegmentedControl aria-label="Period" items={periods} fullWidth />
        </Specimen>
        <Specimen width={320}>
          <SegmentedControl
            aria-label="Terminal"
            items={[
              { value: 'south', label: 'South' },
              { value: 'north', label: 'Northern terminal, lower deck' },
              { value: 'arabic', label: 'المحطة الشمالية' },
            ]}
            fullWidth
          />
        </Specimen>
      </Panel>
      <Panel title="In a list" note="As wide as its segments, unless it is `fullWidth`.">
        <Specimen width={320}>
          <Stack>
            <SegmentedControl aria-label="View" items={views} />
            <SegmentedControl aria-label="Period" items={periods} defaultValue="week" />
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Beside other controls">
        {sizes.map((size) => (
          <Stack key={size} direction="row" align="center" gap="sm">
            <Button size={size}>Today</Button>
            <SegmentedControl aria-label={`Period, ${size}`} items={periods} size={size} />
            <SegmentedControl aria-label={`Place, ${size}`} items={views} size={size} />
            <Specimen width={160}>
              <Select
                aria-label={`Port, ${size}`}
                items={[{ value: 'sundholm', label: 'Sundholm' }]}
                defaultValue="sundholm"
                size={size}
              />
            </Specimen>
            <Specimen width={160}>
              <TextField aria-label={`Ship, ${size}`} defaultValue="Meridiaan" size={size} />
            </Specimen>
          </Stack>
        ))}
      </Panel>
      <Panel title="In a form">
        <Specimen width={480}>
          <FormSection title="Timetable">
            <Field label="Opens with" description="People can still change it for one visit.">
              <SegmentedControl items={periods} />
            </Field>
            <Field label="Harbour">
              <Select items={[{ value: 'sundholm', label: 'Sundholm' }]} defaultValue="sundholm" />
            </Field>
          </FormSection>
        </Specimen>
      </Panel>
    </>
  );
}
