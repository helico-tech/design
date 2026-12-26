import { Button, DescriptionList, type DescriptionListItem, StatusIcon } from '@helico-tech/ui';
import { Matrix, Specimen } from '../../kit/matrix';

const items: readonly DescriptionListItem[] = [
  { label: 'Ship', value: 'Noorderlicht' },
  { label: 'Berth', value: '4', action: <Button size="sm">Change</Button> },
  { label: 'Status', value: <StatusIcon status="late">35 min late</StatusIcon>, tone: 'warning' },
  { label: 'Doors', value: 'Do not close', tone: 'danger' },
  { label: 'Departure', value: '17:40', struck: 'No longer valid' },
  { label: 'Notice' },
  { label: 'Captain', value: 'Sofie Lindqvist-Børgesen' },
  { label: 'Fahrplanabweichungsbenachrichtigung', value: 'Fahrgastinformationsanlage' },
];

export default function DescriptionListKit(): React.ReactElement {
  return (
    <Matrix title="Layout and width" rows={['rows', 'stacked', 'columns']} columns={['240', '480']}>
      {(layout, width) => (
        <Specimen width={width === '240' ? 240 : 480}>
          <DescriptionList items={items} layout={layout} />
        </Specimen>
      )}
    </Matrix>
  );
}
