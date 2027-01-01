import { Inspector, InspectorSection, PropertyRow, Text, TextField } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

export default function InspectorKit(): React.ReactElement {
  return (
    <Panel title="Properties of the selected crossings">
      <Inspector title="Crossings" columns="two">
        <InspectorSection title="Details" defaultOpen>
          <PropertyRow label="Berth" mixed>
            <TextField />
          </PropertyRow>
          <PropertyRow label="Destination">
            <TextField defaultValue="Sundholm" />
          </PropertyRow>
        </InspectorSection>
      </Inspector>
      <Specimen width={320}>
        <Inspector title="Crossings" density="regular" empty={<Text>Select a crossing first.</Text>} />
      </Specimen>
    </Panel>
  );
}
