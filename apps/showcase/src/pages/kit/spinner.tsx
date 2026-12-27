import { Spinner } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

export default function SpinnerKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Sizes" rows={['sm', 'md', 'lg']} columns={['alone', 'with words']}>
        {(size, kind) => <Spinner size={size}>{kind === 'alone' ? undefined : 'Looking for ships'}</Spinner>}
      </Matrix>
      <Panel title="After a while" note="It keeps its place, and shows after two seconds.">
        <Spinner delay={2000}>Still busy</Spinner>
      </Panel>
      <Panel title="Long words">
        <Specimen width={160}>
          <Spinner>Fahrplanabweichungen werden gesucht</Spinner>
        </Specimen>
      </Panel>
    </>
  );
}
