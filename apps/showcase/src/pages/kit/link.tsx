import { Link, Text } from '@helico-tech/ui';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

export default function LinkKit(): React.ReactElement {
  return (
    <>
      <Matrix title="States" rows={['inline', 'quiet']} columns={looks}>
        {(appearance, look) => (
          <ForceLook look={look} slot="link">
            <Link href="#link" appearance={appearance}>
              All crossings
            </Link>
          </ForceLook>
        )}
      </Matrix>
      <Panel title="In a text">
        <Specimen width={320}>
          <Text>
            The northern terminal is closed. Read{' '}
            <Link href="#storm">what the harbour master says about the storm</Link> or look at the{' '}
            <Link href="#weather" external>
              weather map
            </Link>
            .
          </Text>
        </Specimen>
      </Panel>
    </>
  );
}
