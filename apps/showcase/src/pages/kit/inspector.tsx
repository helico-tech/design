import { Inspector, InspectorSection, PropertyRow, Text, TextField } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';
import { useSpecimenWidth } from './specimen-width';

export default function InspectorKit(): React.ReactElement {
  const width = useSpecimenWidth(480);
  const empty = useSpecimenWidth(320);
  return (
    <Panel title="Properties of the selected crossings">
      <Specimen width={width}>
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
      </Specimen>
      <Specimen width={empty}>
        <Inspector title="Crossings" density="regular" empty={<Text>Select a crossing first.</Text>} />
      </Specimen>
    </Panel>
  );
}
