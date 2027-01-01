import { SecretField } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';

export default function SecretFieldKit(): React.ReactElement {
  return (
    <Panel title="SecretField">
      <SecretField>Show every slot, variant and state here.</SecretField>
    </Panel>
  );
}
