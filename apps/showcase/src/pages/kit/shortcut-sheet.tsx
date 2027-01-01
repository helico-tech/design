import { Button, ShortcutSheet, type ShortcutGroup } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const groups: readonly ShortcutGroup[] = [
  {
    id: 'page',
    label: 'Page',
    shortcuts: [
      { id: 'find', label: 'Find crossing', keys: 'Mod+F' },
      { id: 'save', label: 'Save draft', keys: 'Mod+S' },
    ],
  },
  {
    id: 'selection',
    label: 'Selection',
    shortcuts: [
      { id: 'all', label: 'Select all', keys: 'Mod+A' },
      { id: 'clear', label: 'Clear selection', keys: 'Escape' },
    ],
  },
];

export default function ShortcutSheetKit(): React.ReactElement {
  return (
    <Panel title="Keyboard shortcuts">
      <ShortcutSheet groups={groups} trigger={<Button>Keyboard shortcuts</Button>} />
      <Scene id="shortcut-sheet/groups" height={480} />
      <Scene id="shortcut-sheet/empty" height={320} width={390} />
    </Panel>
  );
}

export const scenes = {
  groups: () => <ShortcutSheet groups={groups} defaultOpen />,
  empty: () => <ShortcutSheet groups={[]} defaultOpen />,
};
