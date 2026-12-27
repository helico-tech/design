import { Button, EmptyState } from '@helico-tech/ui';
import { Ship } from 'lucide-react';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const kinds = {
  empty: { title: 'No crossings yet', text: 'Add the first one, and passengers can book it.' },
  'no-results': { title: 'No ship called “Tijn”', text: 'Look for another name, or for a port.' },
  error: { title: 'The timetable did not load', text: 'Your changes are safe. Try again in a minute.' },
  'no-access': { title: 'Only for the harbour master', text: 'Ask her for a key to this page.' },
};

export default function EmptyStateKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Kind and size" rows={['empty', 'no-results', 'error', 'no-access']} columns={['sm', 'md', 'lg']}>
        {(kind, size) => (
          <Specimen width={240}>
            <EmptyState kind={kind} size={size} title={kinds[kind].title}>
              {kinds[kind].text}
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
          <EmptyState icon={null} size="sm" title="Nothing has happened yet" />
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
