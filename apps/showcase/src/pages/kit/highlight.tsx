import { Highlight, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const name = 'Kråkvik, the harbour behind the northern lighthouse';

export default function HighlightKit(): React.ReactElement {
  return (
    <>
      <Matrix title="What people typed" rows={['krak', 'HARB light', 'nothing of it']} columns={['whole', 'cut off']}>
        {(query, column) => (
          <Specimen width={240}>
            <Text truncate={column === 'cut off'}>
              <Highlight text={name} query={query} />
            </Text>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Letters written in another way" note="People typed “strasse” and “skaerholm”.">
        <Text>
          <Highlight text="Lange Straße 4, Hamburg" query="strasse" />, <Highlight text="Skærholm" query="skaerholm" />
        </Text>
      </Panel>
      <Panel title="From a server">
        <Text>
          <Highlight text={name} ranges={[[13, 20]]} />
        </Text>
      </Panel>
    </>
  );
}
