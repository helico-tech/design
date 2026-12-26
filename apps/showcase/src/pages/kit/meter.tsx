import { Meter } from '@helico-tech/ui';
import { liters } from '../../data/formats';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const tones = ['neutral', 'success', 'warning', 'danger'] as const;

export default function MeterKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Tone and size" rows={tones} columns={['md', 'sm']}>
        {(tone, size) => (
          <Specimen width={240}>
            <Meter label="Passengers" value={512} max={640} showValue="total" tone={tone} size={size} />
          </Specimen>
        )}
      </Matrix>
      <Panel title="In a row" note="Without a label the value stands after the line.">
        {[0, 1, 29, 80, 99.6, 100].map((value) => (
          <Specimen key={value} width={200}>
            <Meter aria-label="Load" value={value} />
          </Specimen>
        ))}
      </Panel>
      <Panel title="Limits" note="For cars much is bad, for fuel little is bad.">
        <Specimen width={240}>
          <Meter
            label="Cars"
            value={79}
            max={84}
            showValue="total"
            limits={{ warning: 70, danger: 84 }}
            message="Almost full"
          />
        </Specimen>
        <Specimen width={240}>
          <Meter
            label="Fuel"
            value={6}
            max={40}
            showValue="value"
            format={liters}
            limits={{ warning: 12, danger: 8 }}
            message="Take fuel before the next crossing"
          />
        </Specimen>
      </Panel>
      <Panel title="Long words" note="No word is cut: the value goes below the label.">
        <Specimen width={160}>
          <Meter label="Fahrzeugdeckauslastungsgrenze" value={1512} max={2640} showValue="total" />
        </Specimen>
        <Specimen width={240}>
          <Meter
            label="Fahrzeugdeckauslastungsgrenze"
            value={2502}
            max={2640}
            showValue="total"
            limits={{ warning: 2400 }}
            message="Fahrzeugdeck fast ausgelastet"
          />
        </Specimen>
      </Panel>
    </>
  );
}
