import { FunnelChart } from '@helico-tech/ui/chart';
import { euros } from '../../data/formats';
import { Panel, Specimen } from '../../kit/matrix';

const steps = [
  { id: 'search', label: 'Search a crossing', value: 12_400, compare: 11_200 },
  { id: 'choose', label: 'Choose a time', value: 7300, compare: 7900 },
  { id: 'details', label: 'Fill in names', value: 4100, compare: 3600 },
  { id: 'pay', label: 'Pay', value: 3650, compare: 3300 },
];

export default function FunnelChartKit(): React.ReactElement {
  return (
    <Panel title="From a search to a ticket">
      <Specimen width={480}>
        <FunnelChart label="From a search to a ticket" title="Step" valueLabel="People" steps={steps} />
      </Specimen>
      <Specimen width={480}>
        <FunnelChart
          label="From a search to a ticket, against last month"
          title="Step"
          valueLabel="This month"
          compareLabel="Last month"
          steps={steps}
        />
      </Specimen>
      <Specimen width={320} lang="de">
        <FunnelChart
          label="Umsatz je Schritt"
          title="Schritt"
          valueLabel="Umsatz"
          format={euros}
          steps={[
            { id: 'search', label: 'Verbindungssuche', value: 1_240_000 },
            { id: 'choose', label: 'Platzreservierung', value: 730_000 },
            { id: 'pay', label: 'Bezahlung', value: 0 },
          ]}
        />
      </Specimen>
    </Panel>
  );
}
