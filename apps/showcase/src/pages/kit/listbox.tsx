import { Listbox } from '@helico-tech/ui/list';
import { Panel } from '../../kit/matrix';

export default function ListboxKit(): React.ReactElement {
  return (
    <Panel title="Listbox">
      <Listbox>Show every slot, variant and state here.</Listbox>
    </Panel>
  );
}
