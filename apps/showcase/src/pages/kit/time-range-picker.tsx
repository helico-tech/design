import { TimeRangePicker } from '@helico-tech/ui/date';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const now = '2026-03-29T09:41';
const night = { from: '2026-03-28T22:00', to: '2026-03-29T06:00' };

export default function TimeRangePickerKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Live goes off when people look at the past.">
        <TimeRangePicker label="Period of this page" now={now} defaultLive defaultValue={{ last: 'PT3H' }} />
      </Panel>
      <Panel title="Open">
        <Scene id="time-range-picker/open" height={1080} />
        <Scene id="time-range-picker/phone" height={1080} width={390} />
      </Panel>
      <Matrix title="Values" rows={['last', 'fixed']} columns={['md', 'sm', 'live', 'disabled']}>
        {(kind, column) => (
          <TimeRangePicker
            label={`${kind} ${column}`}
            now={now}
            size={column === 'sm' ? 'sm' : undefined}
            defaultLive={column === 'live'}
            disabled={column === 'disabled'}
            defaultValue={kind === 'last' ? { last: 'P7D' } : night}
          />
        )}
      </Matrix>
      <Matrix title="Looks" rows={['last']} columns={looks}>
        {(_, look) => (
          <ForceLook look={look} slot="button" only={0}>
            <TimeRangePicker label={look} now={now} />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="No room">
        <Specimen width={240}>
          <TimeRangePicker label="Narrow" now={now} defaultLive defaultValue={night} />
        </Specimen>
      </Panel>
    </>
  );
}

export const scenes = {
  open: () => <TimeRangePicker defaultOpen now={now} defaultLive defaultValue={{ last: 'P1D' }} limit="P7D" />,
  phone: () => <TimeRangePicker defaultOpen now={now} defaultValue={night} />,
};
