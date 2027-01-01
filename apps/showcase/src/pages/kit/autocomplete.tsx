import { Autocomplete } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';

export default function AutocompleteKit(): React.ReactElement {
  return (
    <Panel title="Autocomplete">
      <Autocomplete>Show every slot, variant and state here.</Autocomplete>
    </Panel>
  );
}
