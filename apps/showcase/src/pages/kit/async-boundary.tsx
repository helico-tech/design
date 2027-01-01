import { AsyncBoundary, type AsyncStatus, Text } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const statuses: readonly AsyncStatus[] = ['ready', 'loading', 'refreshing', 'empty', 'error', 'stale'];

export default function AsyncBoundaryKit(): React.ReactElement {
  return (
    <Panel title="Crossings arriving from the server">
      {statuses.map((status) => (
        <Specimen width={240} key={status}>
          <AsyncBoundary
            status={status}
            delay={0}
            updatedAt={new Date('2026-10-24T11:00:00Z')}
            onRetry={() => undefined}
          >
            <Text>Three crossings leave for Sundholm today.</Text>
          </AsyncBoundary>
        </Specimen>
      ))}
    </Panel>
  );
}
