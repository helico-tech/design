import { Text, VisuallyHidden } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';

export default function VisuallyHiddenKit(): React.ReactElement {
  return (
    <Panel title="Only heard" note="A screen reader says “plus 12 minutes late”.">
      <Text>
        <VisuallyHidden>plus </VisuallyHidden>12 min<VisuallyHidden>utes late</VisuallyHidden>
      </Text>
    </Panel>
  );
}
