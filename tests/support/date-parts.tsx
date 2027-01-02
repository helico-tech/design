import { Field } from '@helico-tech/ui';
import {
  Calendar,
  DateField,
  DatePicker,
  DateRangePicker,
  RecurrenceEditor,
  SlotPicker,
  TimeField,
  TimeRangePicker,
} from '@helico-tech/ui/date';

const now = '2026-03-29T09:41';

/** Dates and times. For the tests that look at all. */
export const dates = (
  <>
    <Calendar
      aria-label="Crossings"
      now={now}
      defaultValue="2026-03-31"
      disabled={['2026-03-25']}
      marks={[{ value: '2026-03-30', label: 'Few places' }]}
      weekNumbers
    />
    <Field label="Born" description="As in your passport." name="born">
      <DateField now={now} max="2026-03-29" defaultValue="2026-04-02" />
    </Field>
    <Field label="Leaves" required>
      <TimeField now={now} options min="06:00" max="22:00" />
    </Field>
    <DatePicker aria-label="Call" now={now} granularity="minute" defaultValue="2026-03-30T10:15" />
    <DateRangePicker aria-label="Stay" now={now} defaultValue={{ from: '2026-04-05', to: '2026-04-01' }} />
    <TimeRangePicker now={now} defaultLive />
    <Field label="Inspection">
      <SlotPicker
        now={now}
        duration={30}
        defaultValue="2026-03-30T10:00"
        slots={[{ start: '2026-03-30T10:00' }, { start: '2026-03-30T10:30', taken: true }]}
      />
    </Field>
    <RecurrenceEditor
      aria-label="Maintenance"
      start="2026-03-31"
      now={now}
      defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;UNTIL=20260529;WKST=MO;X-BY=1"
    />
  </>
);
