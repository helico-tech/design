import { RelativeTime } from '@helico-tech/ui';
import { Matrix, Panel } from '../../kit/matrix';

const now = Date.parse('2026-12-26T16:40:00+01:00');
const minute = 60_000;
const times = { now: 0, 'minutes ago': -35, 'hours ahead': 150, yesterday: -1500, 'weeks ago': -30_000 } as const;
const names = ['now', 'minutes ago', 'hours ahead', 'yesterday', 'weeks ago'] as const;

export default function RelativeTimeKit(): React.ReactElement {
  return (
    <>
      <Matrix title="How long the words are" rows={names} columns={['long', 'short', 'narrow']}>
        {(name, length) => <RelativeTime date={now + times[name] * minute} now={now} length={length} />}
      </Matrix>
      <Panel title="The time itself, another language, no value">
        <RelativeTime
          date={now}
          now={now}
          mode="date"
          format={{ dateStyle: 'medium', timeStyle: 'short' }}
          timeZone="Europe/Amsterdam"
        />
        <RelativeTime date={now - 35 * minute} now={now} locale="de-DE" />
        <RelativeTime date={null} />
      </Panel>
    </>
  );
}
