import { InlineEdit } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';

export default function InlineEditKit(): React.ReactElement {
  return (
    <Panel title="InlineEdit">
      <InlineEdit>Show every slot, variant and state here.</InlineEdit>
    </Panel>
  );
}
