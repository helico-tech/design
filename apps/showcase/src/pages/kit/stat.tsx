import { Sparkline, Stat, StatGroup } from '@helico-tech/ui';
import * as React from 'react';
import { euros } from '../../data/formats';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const trend = <Sparkline label={null} points={[12, 14, 13, 18, 22, 21, 27, 33, 31, 38]} type="area" />;

export default function StatKit(): React.ReactElement {
  const [shown, setShown] = React.useState('bookings');
  return (
    <>
      <Matrix title="Sizes" rows={['up', 'down', 'flat', 'neutral', 'nothing', 'loading']} columns={['sm', 'md', 'lg']}>
        {(row, size) => (
          <Specimen width={160}>
            <Stat
              label="Bookings"
              size={size}
              value={row === 'nothing' ? null : 12_840}
              change={{ up: 0.124, down: -0.08, flat: 0, neutral: 0.031, nothing: null, loading: 0.1 }[row]}
              better={row === 'neutral' ? 'neutral' : 'up'}
              period="last week"
              loading={row === 'loading'}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Tiles that choose what a chart shows">
        <Specimen width={720}>
          <StatGroup label="This week">
            {[
              { id: 'bookings', label: 'Bookings', value: 12_840, change: 0.124, better: 'up' as const },
              { id: 'late', label: 'Late crossings', value: 31, change: 0.4, better: 'down' as const },
              { id: 'wait', label: 'Waiting time', value: '4 min 12 s', change: -0.06, better: 'down' as const },
            ].map(({ id, ...stat }) => (
              <Stat
                key={id}
                {...stat}
                period="last week"
                trend={trend}
                info="Counted when the ship leaves."
                selected={shown === id}
                onClick={() => setShown(id)}
              />
            ))}
          </StatGroup>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['not chosen', 'chosen']} columns={looks}>
        {(row, look) => (
          <ForceLook look={look} slot="stat stat-press">
            <Stat label="Bookings" value={12_840} selected={row === 'chosen'} onClick={() => undefined} />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Only numbers, and one that somebody chose elsewhere">
        <Specimen width={480}>
          <StatGroup label="Today">
            <Stat label="Ships at sea" value={7} />
            <Stat selected label="Fares" value={48_210.5} format={euros} change={null} />
            <Stat label="Engines" value="38 of 40" />
          </StatGroup>
        </Specimen>
      </Panel>
      <Panel
        title="Long words and long numbers on a phone"
        note="A number without room for its digits is written shorter"
      >
        <Specimen width={160} lang="de">
          <Stat
            label="Fahrplanübertragungsfehler"
            value={1_234_567.89}
            change={12.4}
            period="Vorjahreszeitraum"
            size="lg"
          />
        </Specimen>
        <Specimen width={320} lang="de">
          <StatGroup label="Diese Woche">
            <Stat label="Umsatz" value={123_456_789.5} format={euros} change={0.12} better="up" period="Vorwoche" />
            <Stat
              label="Verspätete Verbindungen heute"
              value={31}
              change={0.4}
              better="down"
              period="Vorwoche"
              info="Gezählt, wenn das Schiff ablegt."
            />
          </StatGroup>
        </Specimen>
      </Panel>
    </>
  );
}
