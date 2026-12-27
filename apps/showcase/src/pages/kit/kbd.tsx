import { Kbd, Text } from '@helico-tech/ui';
import { Matrix, Panel } from '../../kit/matrix';

const keys = ['Mod+K', 'Mod+Shift+P', 'Alt+Enter', 'Escape', '?', 'G'] as const;

export default function KbdKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Keys"
        note="Mod is the Command key on a Mac and Ctrl elsewhere."
        rows={keys}
        columns={['md', 'sm']}
      >
        {(one, size) => <Kbd keys={one} size={size} />}
      </Matrix>
      <Panel title="In a sentence">
        <Text>
          Press <Kbd keys="Mod+K" /> to search, or <Kbd keys="?" /> for all keys.
        </Text>
      </Panel>
    </>
  );
}
