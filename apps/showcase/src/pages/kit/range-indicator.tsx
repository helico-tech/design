import { RangeIndicator } from '@helico-tech/ui';
import { celsius, percent } from '../../data/formats';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const values = { normal: 72, low: 48, high: 104, critical: 138, 'no value': null } as const;
const rows = ['normal', 'low', 'high', 'critical', 'no value'] as const;

export default function RangeIndicatorKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Heart rate" rows={rows} columns={['sm', 'md']}>
        {(row, size) => (
          <Specimen width={240}>
            <RangeIndicator
              aria-label="Heart rate"
              value={values[row]}
              min={30}
              max={150}
              low={60}
              high={90}
              flag={row === 'critical' ? 'critical' : undefined}
              size={size}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="With words, a target and one limit">
        <Specimen width={240}>
          <RangeIndicator label="Crossings on time" value={0.91} min={0.5} max={1} target={0.95} format={percent} />
        </Specimen>
        <Specimen width={240}>
          <RangeIndicator label="Oil temperature" value={81} min={0} max={120} high={95} format={celsius} />
        </Specimen>
        <Specimen width={240}>
          <RangeIndicator label="Fuel" value={18} min={0} max={100} low={25} target={60} />
        </Specimen>
        <Specimen width={160} lang="de">
          <RangeIndicator label="Fahrplanübertragungsfehler" value={104} min={0} max={150} high={90} />
        </Specimen>
        <Specimen width={160}>
          <RangeIndicator showValue={false} aria-label="Oil pressure" value={4} min={0} max={10} low={3} high={6} />
        </Specimen>
      </Panel>
    </>
  );
}
