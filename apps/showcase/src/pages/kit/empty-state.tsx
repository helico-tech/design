import { Button, EmptyState } from '@helico-tech/ui';
import { Ship } from 'lucide-react';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;

export default function EmptyStateKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Kind and size" rows={['empty', 'no-results', 'error', 'no-access']} columns={['sm', 'md', 'lg']}>
        {(kind, size) => (
          <Specimen width={240}>
            <EmptyState kind={kind} size={size} title={`Nothing: ${kind}`}>
              Say why, and what people can do.
            </EmptyState>
          </Specimen>
        )}
      </Matrix>
      <Panel title="With actions">
        <Specimen width={480}>
          <EmptyState icon={<Ship />} title="No ships yet" actions={<Button variant="primary">Add a ship</Button>}>
            Add the first one to plan crossings.
          </EmptyState>
        </Specimen>
        <Specimen width={240}>
          <EmptyState
            kind="error"
            title="Fahrplanabweichungen konnten nicht geladen werden"
            onRetry={nothing}
            actions={<Button>Störungsübersicht öffnen</Button>}
          />
        </Specimen>
      </Panel>
    </>
  );
}
