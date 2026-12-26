import { Button, IconButton, Stack, Toggle } from '@helico-tech/ui';
import { Pin, Plus, Printer } from 'lucide-react';
import { lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const kinds = ['ghost', 'ghost, on', 'secondary', 'secondary, on'] as const;
const variantOf = (kind: string): 'ghost' | 'secondary' => (kind.startsWith('ghost') ? 'ghost' : 'secondary');
const sizes = ['xs', 'sm', 'md', 'lg'] as const;

export default function ToggleKit(): React.ReactElement {
  return (
    <>
      {(['words', 'icon'] as const).map((content) => (
        <Matrix
          key={content}
          title={content === 'words' ? 'Variants and states' : 'Only an icon'}
          note={content === 'words' ? undefined : 'As wide as it is high. The name is in a tooltip.'}
          rows={kinds}
          columns={[...looks, 'disabled']}
        >
          {(kind, state) => (
            <Toggle
              label="Keep on top"
              icon={<Pin />}
              showLabel={content === 'words'}
              variant={variantOf(kind)}
              defaultPressed={kind.endsWith('on')}
              data-look={lookOf(state)}
              disabled={state === 'disabled'}
            />
          )}
        </Matrix>
      ))}
      <Matrix title="Sizes" rows={sizes} columns={['words', 'icon and words', 'icon', 'secondary', 'secondary, on']}>
        {(size, kind) => (
          <Toggle
            label="Pin"
            size={size}
            icon={kind === 'words' ? undefined : <Pin />}
            showLabel={kind !== 'icon'}
            variant={kind.startsWith('secondary') ? 'secondary' : 'ghost'}
            defaultPressed={kind !== 'secondary'}
          />
        )}
      </Matrix>
      <Panel title="Beside buttons" note="The same height, and the words on one line.">
        {sizes.map((size) => (
          <Stack key={size} direction="row" align="center" gap="md">
            <Button size={size} icon={<Plus />}>
              Add crossing
            </Button>
            <Toggle size={size} label="Only late" variant="secondary" />
            <Toggle size={size} label="Keep on top" icon={<Pin />} showLabel variant="secondary" defaultPressed />
            <IconButton size={size} label="Print" icon={<Printer />} />
            <Toggle size={size} label="Pin" icon={<Pin />} />
            <Toggle size={size} label="Pin the other one" icon={<Pin />} defaultPressed />
          </Stack>
        ))}
      </Panel>
      <Panel title="Long and foreign text" note="One line, cut at the end when there is no room.">
        <Specimen width={160}>
          <Toggle label="Nur verspätete Überfahrten anzeigen" variant="secondary" defaultPressed />
        </Specimen>
        <Toggle label="المتأخرة فقط" icon={<Pin />} showLabel variant="secondary" />
      </Panel>
    </>
  );
}
