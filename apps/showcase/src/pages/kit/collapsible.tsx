import { Collapsible, IconButton, Text } from '@helico-tech/ui';
import { Plus } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

export default function CollapsibleKit(): React.ReactElement {
  return (
    <>
      <Matrix title="States" rows={['closed', 'open']} columns={[...looks, 'disabled']}>
        {(kind, look) => (
          <Specimen width={200}>
            <ForceLook look={look} slot="collapsible-trigger">
              <Collapsible title="Load" meta="80%" defaultOpen={kind === 'open'} disabled={look === 'disabled'}>
                <Text>512 of 640 people.</Text>
              </Collapsible>
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="With an action, and with long words">
        <Specimen width={240}>
          <Collapsible
            title="Fahrplanabweichungsbenachrichtigungseinstellungen"
            meta="12"
            actions={<IconButton size="sm" label="Add" icon={<Plus />} />}
            defaultOpen
          >
            <Text>Drei Überfahrten sind betroffen.</Text>
          </Collapsible>
          <Collapsible title="Verspätungen" meta={0}>
            <Text>Alle Fähren sind pünktlich.</Text>
          </Collapsible>
          <Collapsible title="Liegeplatz" meta="Verkehrsleitzentrale Veldhaven">
            <Text>Liegeplatz 4, bis 18:15 Uhr.</Text>
          </Collapsible>
        </Specimen>
      </Panel>
    </>
  );
}
