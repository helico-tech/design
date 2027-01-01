import { ErrorSummary } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';

export default function ErrorSummaryKit(): React.ReactElement {
  return (
    <Panel title="ErrorSummary">
      <ErrorSummary>Show every slot, variant and state here.</ErrorSummary>
    </Panel>
  );
}
