import { Separator, Stack, Text } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

export default function SeparatorKit(): React.ReactElement {
  return (
    <>
      <Panel title="Between things below each other">
        <Specimen width={240}>
          <Stack>
            <Text>Meridiaan</Text>
            <Separator />
            <Text>Noorderlicht</Text>
            <Separator label="or" />
            <Text>Tij</Text>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="With long words">
        <Specimen width={200} lang="de">
          <Separator label="oder mit der Fahrgastinformation" />
        </Specimen>
      </Panel>
      <Panel title="Between things beside each other">
        <Stack direction="row">
          <Text>Berth 2</Text>
          <Separator orientation="vertical" />
          <Text>Berth 4</Text>
        </Stack>
      </Panel>
    </>
  );
}
