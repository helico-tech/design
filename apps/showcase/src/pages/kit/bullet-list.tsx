import { BulletList, Link } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const items = [
  'Look at the wind, and at the wind an hour from now',
  'Ask the harbour whether the berth on the other side is free',
  <>
    Choose, and write it in <Link href="#log">the log</Link>
  </>,
];

export default function BulletListKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Markers" rows={['bullet', 'number', 'check']} columns={['240 pixels']}>
        {(marker) => (
          <Specimen width={240}>
            <BulletList marker={marker} items={items} />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Many numbers, and long words">
        <Specimen width={240}>
          <BulletList
            marker="number"
            start={98}
            items={['Close the bow door', 'Betriebsgenehmigungsverfahrensordnung lesen', 'Leave']}
          />
        </Specimen>
      </Panel>
      <Panel title="One in another">
        <Specimen width={320}>
          <BulletList
            marker="number"
            start={9}
            items={[
              'Before the ship leaves',
              <>
                On the way
                <BulletList items={['Count the cars', 'Close the bow door']} />
              </>,
            ]}
          />
        </Specimen>
      </Panel>
    </>
  );
}
