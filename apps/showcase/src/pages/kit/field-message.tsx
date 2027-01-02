import { DateField } from '@helico-tech/ui/date';
import { Panel, Specimen } from '../../kit/matrix';

/** The message shared by date and time controls when a value is wrong. */
export default function FieldMessageKit(): React.ReactElement {
  return (
    <Panel title="A date outside the limit">
      <Specimen width={320}>
        <DateField aria-label="First crossing" now="2026-03-29T09:41" min="2026-03-29" defaultValue="2026-03-28" />
      </Specimen>
    </Panel>
  );
}
