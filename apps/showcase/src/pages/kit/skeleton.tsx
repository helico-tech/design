import { Avatar, Skeleton, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

export default function SkeletonKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Text" rows={['full', 'lg', 'md', 'sm']} columns={['one line', 'three lines']}>
        {(width, lines) => (
          <Specimen width={200}>
            <Skeleton width={width} lines={lines === 'one line' ? 1 : 3} />
          </Specimen>
        )}
      </Matrix>
      <Panel title="The size of what comes" note="Left what will come, right its place.">
        <Avatar name="Ines Achterberg" size="lg" />
        <Skeleton shape="circle">
          <Avatar name="Ines Achterberg" size="lg" />
        </Skeleton>
        <Specimen width={200}>
          <Text>Waiting for the train from the south. Coffee is free on deck 5.</Text>
        </Specimen>
        <Specimen width={200}>
          <Skeleton shape="block">
            <Text>Waiting for the train from the south. Coffee is free on deck 5.</Text>
          </Skeleton>
        </Specimen>
      </Panel>
    </>
  );
}
