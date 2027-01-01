import { Link, Prose, ShowMore, Text } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const note =
  'The early crossing leaves from berth four. Passengers should arrive half an hour before boarding. The lift beside the ticket hall is open. Cyclists can board from the lower ramp.';

export default function ShowMoreKit(): React.ReactElement {
  return (
    <Panel title="A little or the whole note">
      <Specimen width={240}>
        <ShowMore maxHeight={60}>{note}</ShowMore>
      </Specimen>
      <Specimen width={240}>
        <ShowMore lines={2} defaultOpen>
          {note}
        </ShowMore>
      </Specimen>
      <Specimen width={240}>
        <ShowMore lines={3}>
          <Prose>
            <p>
              <Link href="#boarding">Boarding information</Link>
            </p>
            <p>{note}</p>
            <p id="boarding">Ask the crew for help with the lift.</p>
          </Prose>
        </ShowMore>
      </Specimen>
      <Specimen width={240}>
        <ShowMore count={1}>
          <Text>Veldhaven</Text>
          <Text>Sundholm</Text>
          <Text>Tarnby</Text>
        </ShowMore>
      </Specimen>
    </Panel>
  );
}
